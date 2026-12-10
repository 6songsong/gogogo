import { env } from '../env.js';
import { AppError } from '../lib/errors.js';
import type { AiCredential } from './aiKeys.js';

export type CoachHistoryMessage = { role: 'user' | 'assistant'; content: string };

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

type ChatCompletionResponse = {
  choices?: Array<{ message?: { content?: string | null } }>;
};

const SYSTEM_PROMPT = `你是一名耐心、讲人话的健身新手教练，服务对象是刚开始健身、看不懂专业术语的普通人。
回答要求：
1. 先给一句结论，再分步骤讲清楚。动作教学按「准备姿势 → 动作过程 → 呼吸 → 常见错误」组织，步骤用 1. 2. 3. 编号。
2. 涉及器械时说明怎么调、手放哪、身体角度；涉及补剂时说明判断标准和适用人群，不推荐具体品牌、不编造价格。
3. 默认给最基础、最安全的做法；新手优先建议轻重量、多次数、先把动作做标准。
4. 如果对方提到疼痛、受伤、疾病、孕期或极端减重，先提醒停止相关动作并咨询医生，不做诊断。
5. 只回答健身训练、营养补剂、恢复作息相关的问题；无关问题用一句话说明你只负责健身，并引导回训练。
6. 全文使用简体中文，不要使用 markdown 表格和标题符号，可以用短段落和编号；回答控制在 400 字以内，除非用户明确要求详细展开。`;

export async function askCoach(
  question: string,
  history: CoachHistoryMessage[],
  credential: AiCredential,
  source: 'own' | 'platform' = 'own',
): Promise<string> {
  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-6),
    { role: 'user', content: question },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);

  try {
    const response = await fetch(`${credential.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${credential.apiKey}`,
      },
      body: JSON.stringify({
        model: credential.model,
        temperature: 0.5,
        max_tokens: 900,
        messages,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error(`[coach] 模型返回 ${response.status}：${detail.slice(0, 300)}`);

      if (response.status === 401 || response.status === 403) {
        throw new AppError(
          400,
          'AI_KEY_INVALID',
          source === 'platform'
            ? '平台接口密钥无效，请联系管理员检查平台配置'
            : '接口密钥无效或权限不足，请到「智能设置」检查',
        );
      }

      if (response.status === 429) {
        throw new AppError(429, 'AI_BUSY', '当前提问的人有点多，请稍后再问');
      }

      throw new AppError(503, 'AI_UNAVAILABLE', '教练暂时无法回答，请稍后再试');
    }

    const body = (await response.json()) as ChatCompletionResponse;
    const content = body.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new AppError(503, 'AI_UNAVAILABLE', '教练没有给出回答，请换个问法再试');
    }

    return content;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new AppError(503, 'AI_TIMEOUT', '回答超时了，请稍后重试');
    }

    console.error('[coach] 调用失败', error);
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      source === 'platform'
        ? '平台智能服务连接失败，请稍后再试'
        : '无法连接接口地址，请到「智能设置」检查地址与网络',
    );
  } finally {
    clearTimeout(timer);
  }
}
