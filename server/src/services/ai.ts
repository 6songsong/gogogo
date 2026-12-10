import { env } from '../env.js';
import { AppError } from '../lib/errors.js';
import type { AiCredential } from './aiKeys.js';
import {
  planContentSchema,
  type MuscleGroup,
  type PlanContent,
  type PlanDay,
  type PlanGoal,
  type PlanInput,
  type PlanType,
  type PlanWeek,
} from './planSchema.js';

const muscleLabels: Record<MuscleGroup, string> = {
  chest: '胸',
  back: '背',
  shoulders: '肩',
  arms: '手臂',
  legs: '腿',
  core: '核心',
  cardio: '有氧',
};

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export type AiPlanInput = PlanInput & {
  gender?: string | null;
  age?: number | null;
  heightCm?: number | null;
};

const goalLabels: Record<PlanGoal, string> = {
  fat_loss: '减脂',
  muscle_gain: '增肌',
  shaping: '塑形',
  strength: '力量',
  endurance: '体能',
};

const typeLabels: Record<PlanType, string> = {
  '3month': '三月计划（12 周）',
  '1month': '一月计划（4 周）',
  '1week': '一周计划',
  '5day': '一周五练',
  '3day': '一周三练',
};

const SYSTEM_PROMPT = `你是一名严谨、专业的健身教练，擅长为普通训练者制定安全可执行的训练计划。
你的输出必须是合法的 JSON 对象，且严格符合用户给出的结构，不要输出 markdown 代码块、注释或任何解释文字。
训练动作优先选择自由重量与自重动作，避免高风险动作；如果用户有伤病，必须避开相关动作并给出替代方案。
所有文字使用简体中文。`;

function weekCountFor(type: PlanType): number {
  if (type === '3month') return 12;
  if (type === '1month') return 4;
  return 1;
}

function frequencyFor(type: PlanType, daysPerWeek: number): number {
  if (type === '3day') return 3;
  if (type === '5day') return 5;
  if (daysPerWeek <= 3) return 3;
  if (daysPerWeek === 4) return 4;
  return 5;
}

const splitHint: Record<number, string> = {
  3: '胸 / 背 / 腿 三天分化',
  4: '胸 / 背 / 肩 / 腿 四天分化',
  5: '胸 / 背 / 肩 / 手臂 / 腿 五天分化',
};

function buildUserPrompt(input: AiPlanInput): string {
  const frequency = frequencyFor(input.type, input.daysPerWeek);
  const cycleWeeks = weekCountFor(input.type);
  const weeksToOutput = input.type === '3month' ? 4 : cycleWeeks;
  const focusLabels = (input.focusMuscles ?? []).map((muscle) => muscleLabels[muscle]);
  const focusLine = focusLabels.length
    ? `- 重点肌群（用户自选）：${focusLabels.join('、')}；训练日必须围绕这些肌群安排，其余肌群只做少量辅助`
    : `- 训练分化：${splitHint[frequency] ?? `${frequency} 天分化`}`;

  const profileLines = [
    input.gender ? `性别：${input.gender}` : null,
    input.age ? `年龄：${input.age}` : null,
    input.heightCm ? `身高：${input.heightCm} 厘米` : null,
  ]
    .filter((line): line is string => Boolean(line))
    .join('；');

  const schemaExample = `{
  "summary": "一句话说明这套计划的思路",
  "cycleWeeks": ${cycleWeeks},
  "frequencyPerWeek": ${frequency},
  "sessionMinutes": ${input.sessionMinutes},
  "goals": ["阶段目标 1", "阶段目标 2", "阶段目标 3"],
  "weeks": [
    {
      "weekIndex": 1,
      "focus": "本周重点",
      "days": [
        {
          "dayIndex": 1,
          "label": "训练日名称，如 上肢推",
          "type": "train",
          "durationMin": ${input.sessionMinutes},
          "exercises": [
            {
              "name": "动作名称",
              "targetMuscles": ["目标肌群"],
              "sets": 4,
              "reps": "8-12",
              "restSec": 90,
              "note": "动作要点（可选）",
              "equipment": ["哑铃"]
            }
          ]
        }
      ]
    }
  ],
  "progression": ["进阶策略 1", "进阶策略 2"],
  "cautions": ["安全提示 1", "安全提示 2"]
}`;

  return `请为以下用户制定训练计划：
- 计划类型：${typeLabels[input.type]}（周期 ${cycleWeeks} 周）
- 训练目标：${goalLabels[input.goal]}
- 训练水平：${input.level === 'beginner' ? '新手（0-1 年）' : '进阶（1-3 年）'}
- 每周训练频率：${frequency} 练
- 单次训练时长：约 ${input.sessionMinutes} 分钟
- 器械条件：${input.equipment === 'none' ? '徒手 / 弹力带（不要用器械动作）' : input.equipment === 'dumbbell' ? '家用哑铃（优先哑铃动作）' : '健身房（器械齐全，必须使用杠铃 / 固定器械 / 绳索）'}
${focusLine}
- 伤病限制：${input.injuries?.trim() || '无'}${profileLines ? `\n- 身体数据：${profileLines}` : ''}

硬性要求：
1. 每周必须包含 7 天，dayIndex 从 1 到 7 连续排列；非训练日 type 用 "rest"（休息）或 "active_recovery"（主动恢复），exercises 为空数组。
2. 每周训练日数量必须等于 ${frequency}；每个训练日安排 4-6 个动作，整体控制在 ${input.sessionMinutes} 分钟左右。
3. 器械条件为健身房时，训练动作必须以杠铃、固定器械、绳索为主，不要用自重动作凑数；家用哑铃时优先哑铃动作；徒手时只用自重。每个动作的 equipment 字段必须写明所用器械（如「杠铃 + 卧推凳」「高位下拉机」「哑铃」「徒手」）。新手避免高阶动作。
4. 每个动作必须有 name、targetMuscles、sets、reps、restSec；reps 用字符串（如 "8-12"、"30-45 秒"、"15-20 分钟"）。
5. weeks 数组请输出 ${weeksToOutput} 个周：${input.type === '3month' ? '分别代表基础期、强化期、冲刺期、减量期的代表周，服务端会自动展开为 12 周' : input.type === '1month' ? '依次代表适应、积累、强化、减量 4 周' : '只需输出 1 周'}。
6. progression 与 cautions 各 2-4 条，cautions 必须包含安全提示。

严格按以下结构输出 JSON（字段名不可改动，不要额外字段）：
${schemaExample}`;
}

function stripCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);

  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  return trimmed;
}

function extractJson(raw: string): unknown {
  const text = stripCodeFence(raw);
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');

  if (start < 0 || end <= start) {
    return null;
  }

  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

type ChatCompletionResponse = {
  choices?: Array<{ message?: { content?: string | null } }>;
};

async function callModel(
  messages: ChatMessage[],
  jsonMode: boolean,
  credential: AiCredential | null,
): Promise<string> {
  const baseUrl = credential?.baseUrl ?? env.AI_BASE_URL;
  const apiKey = credential?.apiKey ?? env.AI_API_KEY;
  const model = credential?.model ?? env.AI_MODEL;

  if (!baseUrl || !apiKey) {
    throw new AppError(
      400,
      'AI_KEY_REQUIRED',
      '智能生成需要先填写自己的接口密钥，或充值后使用平台额度',
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error(`[ai] 模型返回 ${response.status}：${detail.slice(0, 300)}`);

      if (response.status === 400 && jsonMode) {
        return callModel(messages, false, credential);
      }

      if (response.status === 401 || response.status === 403) {
        throw new AppError(400, 'AI_KEY_INVALID', '接口密钥无效或权限不足，请检查后重试');
      }

      throw new AppError(503, 'AI_UNAVAILABLE', '智能服务暂时不可用，已为你匹配标准计划');
    }

    const body = (await response.json()) as ChatCompletionResponse;
    const content = body.choices?.[0]?.message?.content;

    if (!content) {
      throw new AppError(503, 'AI_UNAVAILABLE', '智能服务没有返回内容，已为你匹配标准计划');
    }

    return content;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new AppError(503, 'AI_UNAVAILABLE', '智能生成超时，已为你匹配标准计划');
    }

    console.error('[ai] 调用失败', error);
    throw new AppError(503, 'AI_UNAVAILABLE', '智能服务暂时不可用，已为你匹配标准计划');
  } finally {
    clearTimeout(timer);
  }
}

function restDay(dayIndex: number): PlanDay {
  return { dayIndex, label: '休息', type: 'rest', durationMin: 0, exercises: [] };
}

function normalizeWeek(week: PlanWeek, weekIndex: number): PlanWeek {
  const byDay = new Map<number, PlanDay>();

  for (const day of week.days) {
    if (!byDay.has(day.dayIndex)) {
      byDay.set(day.dayIndex, day);
    }
  }

  const days: PlanDay[] = [];

  for (let dayIndex = 1; dayIndex <= 7; dayIndex += 1) {
    days.push(byDay.get(dayIndex) ?? restDay(dayIndex));
  }

  return { ...week, weekIndex, days };
}

function expandWeeks(type: PlanType, weeks: PlanWeek[]): PlanWeek[] {
  const target = weekCountFor(type);
  const normalized = weeks.slice(0, target).map((week, index) => normalizeWeek(week, index + 1));

  if (normalized.length === 0) {
    throw new AppError(503, 'AI_UNAVAILABLE', '智能服务返回的计划为空，已为你匹配标准计划');
  }

  if (normalized.length >= target) {
    return normalized;
  }

  const expanded: PlanWeek[] = [];

  for (let index = 0; index < target; index += 1) {
    const source = normalized[Math.floor((index * normalized.length) / target)] ?? normalized[0];
    expanded.push(normalizeWeek(source, index + 1));
  }

  return expanded;
}

function normalizeContent(content: PlanContent, input: AiPlanInput): PlanContent {
  const weeks = expandWeeks(input.type, content.weeks);
  const trainDays = weeks[0]?.days.filter((day) => day.type === 'train').length ?? 0;

  return {
    ...content,
    cycleWeeks: weeks.length,
    frequencyPerWeek: trainDays > 0 ? trainDays : content.frequencyPerWeek,
    sessionMinutes: input.sessionMinutes,
    goals: content.goals.length > 0 ? content.goals : [goalLabels[input.goal]],
    weeks,
  };
}

function validationFeedback(error: { issues: Array<{ path: Array<string | number>; message: string }> }): string {
  return error.issues
    .slice(0, 6)
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('；');
}

export async function generatePlanWithAi(
  input: AiPlanInput,
  credential: AiCredential | null = null,
): Promise<PlanContent> {
  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildUserPrompt(input) },
  ];

  let raw = await callModel(messages, true, credential);
  let parsed = planContentSchema.safeParse(extractJson(raw));

  if (parsed.success) {
    return normalizeContent(parsed.data, input);
  }

  messages.push({ role: 'assistant', content: raw.slice(0, 4000) });
  messages.push({
    role: 'user',
    content: `上面的输出未通过结构校验：${validationFeedback(parsed.error)}。请只输出修正后的完整 JSON，不要任何解释或代码块标记。`,
  });

  raw = await callModel(messages, false, credential);
  parsed = planContentSchema.safeParse(extractJson(raw));

  if (parsed.success) {
    return normalizeContent(parsed.data, input);
  }

  console.error('[ai] 两次校验均失败', validationFeedback(parsed.error));
  throw new AppError(503, 'AI_UNAVAILABLE', '智能服务返回格式不正确，已为你匹配标准计划');
}

/** 用一次轻量的 /models 请求验证密钥是否可用。 */
export async function testAiCredential(credential: AiCredential): Promise<{ models: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${credential.baseUrl.replace(/\/+$/, '')}/models`, {
      headers: { Authorization: `Bearer ${credential.apiKey}` },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new AppError(
        400,
        'AI_KEY_INVALID',
        response.status === 401 || response.status === 403
          ? '密钥校验失败：密钥无效或无权限'
          : `密钥校验失败：服务返回 ${response.status}`,
      );
    }

    const body = (await response.json().catch(() => null)) as {
      data?: unknown[];
    } | null;

    return { models: Array.isArray(body?.data) ? body.data.length : 0 };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new AppError(400, 'AI_KEY_INVALID', '密钥校验超时，请检查接口地址是否可访问');
    }

    throw new AppError(400, 'AI_KEY_INVALID', '无法连接该接口地址，请检查地址与网络');
  } finally {
    clearTimeout(timer);
  }
}
