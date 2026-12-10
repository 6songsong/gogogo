import type {
  BuiltPlan,
  EquipmentAccess,
  PlanContent,
  PlanDay,
  PlanExercise,
  PlanGoal,
  PlanInput,
  PlanLevel,
  PlanType,
  PlanWeek,
} from './planSchema.js';

const goalLabels: Record<PlanGoal, string> = {
  fat_loss: '减脂',
  muscle_gain: '增肌',
  shaping: '塑形',
  strength: '力量',
  endurance: '体能',
};

const typeLabels: Record<PlanType, string> = {
  '3month': '三月计划',
  '1month': '一月计划',
  '1week': '一周计划',
  '5day': '一周五练',
  '3day': '一周三练',
};

type Group = 'push' | 'pull' | 'legs' | 'core' | 'cardio';

type ExerciseDef = {
  name: string;
  muscles: string[];
  group: Group;
  gear: EquipmentAccess;
  level: PlanLevel;
};

const POOL: ExerciseDef[] = [
  { name: '俯卧撑', muscles: ['胸大肌', '肱三头肌'], group: 'push', gear: 'none', level: 'beginner' },
  { name: '上斜俯卧撑', muscles: ['胸大肌', '肱三头肌'], group: 'push', gear: 'none', level: 'beginner' },
  { name: '哑铃卧推', muscles: ['胸大肌', '三角肌前束'], group: 'push', gear: 'dumbbell', level: 'beginner' },
  { name: '哑铃肩推', muscles: ['三角肌', '肱三头肌'], group: 'push', gear: 'dumbbell', level: 'beginner' },
  { name: '杠铃卧推', muscles: ['胸大肌', '三角肌前束'], group: 'push', gear: 'gym', level: 'beginner' },
  { name: '坐姿推胸机', muscles: ['胸大肌', '肱三头肌'], group: 'push', gear: 'gym', level: 'beginner' },
  { name: '绳索下压', muscles: ['肱三头肌'], group: 'push', gear: 'gym', level: 'beginner' },
  { name: '双杠臂屈伸', muscles: ['胸大肌下部', '肱三头肌'], group: 'push', gear: 'gym', level: 'intermediate' },

  { name: '弹力带划船', muscles: ['背阔肌', '菱形肌'], group: 'pull', gear: 'none', level: 'beginner' },
  { name: '俯卧 Y 字伸展', muscles: ['斜方肌下部', '肩袖'], group: 'pull', gear: 'none', level: 'beginner' },
  { name: '哑铃单臂划船', muscles: ['背阔肌', '肱二头肌'], group: 'pull', gear: 'dumbbell', level: 'beginner' },
  { name: '高位下拉', muscles: ['背阔肌', '肱二头肌'], group: 'pull', gear: 'gym', level: 'beginner' },
  { name: '坐姿绳索划船', muscles: ['背阔肌', '菱形肌'], group: 'pull', gear: 'gym', level: 'beginner' },
  { name: '绳索面拉', muscles: ['三角肌后束', '肩袖'], group: 'pull', gear: 'gym', level: 'beginner' },
  { name: '引体向上', muscles: ['背阔肌', '肱二头肌'], group: 'pull', gear: 'gym', level: 'intermediate' },
  { name: '杠铃划船', muscles: ['背阔肌', '竖脊肌'], group: 'pull', gear: 'gym', level: 'intermediate' },

  { name: '徒手深蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'none', level: 'beginner' },
  { name: '臀桥', muscles: ['臀大肌', '腘绳肌'], group: 'legs', gear: 'none', level: 'beginner' },
  { name: '箭步蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'none', level: 'beginner' },
  { name: '高脚杯深蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'dumbbell', level: 'beginner' },
  { name: '哑铃罗马尼亚硬拉', muscles: ['腘绳肌', '臀大肌'], group: 'legs', gear: 'dumbbell', level: 'beginner' },
  { name: '杠铃深蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'gym', level: 'beginner' },
  { name: '腿举机', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'gym', level: 'beginner' },
  { name: '罗马尼亚硬拉', muscles: ['腘绳肌', '臀大肌'], group: 'legs', gear: 'gym', level: 'intermediate' },

  { name: '平板支撑', muscles: ['腹横肌', '核心'], group: 'core', gear: 'none', level: 'beginner' },
  { name: '死虫式', muscles: ['核心', '腹横肌'], group: 'core', gear: 'none', level: 'beginner' },
  { name: '侧平板支撑', muscles: ['腹斜肌', '核心'], group: 'core', gear: 'none', level: 'beginner' },
  { name: '悬垂举腿', muscles: ['下腹部', '核心'], group: 'core', gear: 'gym', level: 'intermediate' },

  { name: '开合跳', muscles: ['心肺', '全身'], group: 'cardio', gear: 'none', level: 'beginner' },
  { name: '跳绳', muscles: ['心肺', '小腿'], group: 'cardio', gear: 'none', level: 'beginner' },
  { name: '快走', muscles: ['心肺', '下肢'], group: 'cardio', gear: 'none', level: 'beginner' },
  { name: '跑步机慢跑', muscles: ['心肺', '下肢'], group: 'cardio', gear: 'gym', level: 'beginner' },
  { name: '划船机', muscles: ['全身', '心肺'], group: 'cardio', gear: 'gym', level: 'beginner' },
];

const gearRank: Record<EquipmentAccess, number> = { none: 0, dumbbell: 1, gym: 2 };

type DaySpec = { label: string; groups: Group[] };

const splits: Record<3 | 5, DaySpec[]> = {
  3: [
    { label: '全身 A · 蹲推拉', groups: ['legs', 'push', 'pull', 'legs', 'core'] },
    { label: '全身 B · 拉蹲推', groups: ['pull', 'legs', 'push', 'pull', 'core'] },
    { label: '全身 C · 腿肩背', groups: ['legs', 'push', 'pull', 'push', 'core'] },
  ],
  5: [
    { label: '推 · 胸肩三头', groups: ['push', 'push', 'push', 'core'] },
    { label: '拉 · 背二头', groups: ['pull', 'pull', 'pull', 'core'] },
    { label: '腿 · 股四臀', groups: ['legs', 'legs', 'legs', 'core'] },
    { label: '上肢综合', groups: ['push', 'pull', 'push', 'pull'] },
    { label: '下肢 + 核心', groups: ['legs', 'legs', 'core', 'core'] },
  ],
};

const trainDaysByFrequency: Record<3 | 5, number[]> = {
  3: [1, 3, 5],
  5: [1, 2, 3, 4, 5],
};

const activeDaysByFrequency: Record<3 | 5, number[]> = {
  3: [4],
  5: [6],
};

type Scheme = { sets: number; reps: string; restSec: number };

function schemeFor(goal: PlanGoal, level: PlanLevel): Scheme {
  const base: Record<PlanGoal, Scheme> = {
    fat_loss: { sets: 3, reps: '12-15', restSec: 60 },
    muscle_gain: { sets: 4, reps: '8-12', restSec: 90 },
    shaping: { sets: 3, reps: '12-15', restSec: 60 },
    strength: { sets: 4, reps: '4-6', restSec: 150 },
    endurance: { sets: 3, reps: '15-20', restSec: 45 },
  };

  const scheme = { ...base[goal] };

  if (level === 'beginner' && scheme.sets > 3) {
    scheme.sets = 3;
  }

  if (goal === 'strength' && level === 'intermediate') {
    scheme.sets = 5;
  }

  return scheme;
}

function frequencyFor(type: PlanType, daysPerWeek: number): 3 | 5 {
  if (type === '3day') return 3;
  if (type === '5day') return 5;
  return daysPerWeek <= 3 ? 3 : 5;
}

function weekCountFor(type: PlanType): number {
  if (type === '3month') return 12;
  if (type === '1month') return 4;
  return 1;
}

function weekFocusFor(type: PlanType, index: number): string {
  if (type === '1month') {
    return ['动作适应与基础建立', '容量积累', '强度强化', '减量巩固'][index - 1] ?? `第 ${index} 周`;
  }

  if (type === '3month') {
    if (index <= 4) return `基础期 · 第 ${index} 周`;
    if (index <= 8) return `强化期 · 第 ${index - 4} 周`;
    if (index <= 11) return `冲刺期 · 第 ${index - 8} 周`;
    return '减量周 · 恢复与巩固';
  }

  return type === '1week' ? '本周重点 · 完成全部训练日' : '单周循环 · 稳定执行';
}

function blockedByInjury(def: ExerciseDef, injuries?: string): boolean {
  if (!injuries) return false;

  if (injuries.includes('膝')) {
    if (def.name.includes('深蹲') || def.name.includes('箭步') || def.name.includes('腿举')) return true;
  }

  if (injuries.includes('腰') || injuries.includes('背')) {
    if (def.name.includes('硬拉') || def.name.includes('杠铃划船') || def.name.includes('深蹲')) return true;
  }

  if (injuries.includes('肩')) {
    if (def.name.includes('肩推') || def.name.includes('卧推') || def.name.includes('引体') || def.name.includes('双杠')) {
      return true;
    }
  }

  return false;
}

function candidatesFor(
  group: Group,
  input: PlanInput,
): ExerciseDef[] {
  const all = POOL.filter(
    (item) =>
      item.group === group &&
      gearRank[item.gear] <= gearRank[input.equipment] &&
      (input.level === 'intermediate' || item.level === 'beginner'),
  );

  const safe = all.filter((item) => !blockedByInjury(item, input.injuries));

  return safe.length > 0 ? safe : all;
}

function pickExercise(
  group: Group,
  input: PlanInput,
  used: Set<string>,
): ExerciseDef | null {
  const list = candidatesFor(group, input);
  const fresh = list.find((item) => !used.has(item.name));
  const chosen = fresh ?? list[0] ?? null;

  if (chosen) {
    used.add(chosen.name);
  }

  return chosen;
}

function targetExerciseCount(minutes: number): number {
  if (minutes <= 30) return 4;
  if (minutes <= 50) return 5;
  return 6;
}

function toPlanExercise(def: ExerciseDef, scheme: Scheme): PlanExercise {
  if (def.group === 'cardio') {
    return {
      name: def.name,
      targetMuscles: def.muscles,
      sets: 1,
      reps: '15-20 分钟',
      restSec: 0,
      equipment: [def.gear === 'gym' ? '健身房' : def.gear === 'dumbbell' ? '哑铃' : '徒手'],
    };
  }

  if (def.group === 'core' && (def.name.includes('平板') || def.name.includes('支撑'))) {
    return {
      name: def.name,
      targetMuscles: def.muscles,
      sets: 3,
      reps: '30-45 秒',
      restSec: 45,
      equipment: [def.gear === 'gym' ? '健身房' : def.gear === 'dumbbell' ? '哑铃' : '徒手'],
    };
  }

  return {
    name: def.name,
    targetMuscles: def.muscles,
    sets: def.group === 'core' ? 3 : scheme.sets,
    reps: def.group === 'core' ? '12-15' : scheme.reps,
    restSec: def.group === 'core' ? 45 : scheme.restSec,
    note: scheme.restSec >= 120 ? '最后一组在动作标准的前提下尝试加重' : undefined,
    equipment: [def.gear === 'gym' ? '健身房' : def.gear === 'dumbbell' ? '哑铃' : '徒手'],
  };
}

function buildTrainingDay(
  spec: DaySpec,
  dayIndex: number,
  input: PlanInput,
  scheme: Scheme,
): PlanDay {
  const target = targetExerciseCount(input.sessionMinutes);
  const used = new Set<string>();
  const chosen: ExerciseDef[] = [];

  for (let i = 0; chosen.length < target && i < 30; i += 1) {
    const group = spec.groups[i % spec.groups.length];
    const def = pickExercise(group, input, used);

    if (def) {
      chosen.push(def);
    }
  }

  if ((input.goal === 'fat_loss' || input.goal === 'endurance') && !chosen.some((item) => item.group === 'cardio')) {
    const cardio = pickExercise('cardio', input, used);

    if (cardio) {
      chosen.push(cardio);
    }
  }

  return {
    dayIndex,
    label: spec.label,
    type: 'train',
    durationMin: input.sessionMinutes,
    exercises: chosen.map((item) => toPlanExercise(item, scheme)),
  };
}

function restDay(dayIndex: number): PlanDay {
  return { dayIndex, label: '休息', type: 'rest', durationMin: 0, exercises: [] };
}

function recoveryDay(dayIndex: number): PlanDay {
  return {
    dayIndex,
    label: '主动恢复',
    type: 'active_recovery',
    durationMin: 20,
    exercises: [
      {
        name: '快走或低强度有氧',
        targetMuscles: ['心肺'],
        sets: 1,
        reps: '20 分钟',
        restSec: 0,
      },
    ],
  };
}

function buildWeek(
  weekIndex: number,
  focus: string,
  input: PlanInput,
  split: DaySpec[],
  frequency: 3 | 5,
  scheme: Scheme,
): PlanWeek {
  const trainDays = trainDaysByFrequency[frequency];
  const activeDays = activeDaysByFrequency[frequency];
  const days: PlanDay[] = [];

  for (let dayIndex = 1; dayIndex <= 7; dayIndex += 1) {
    const trainPos = trainDays.indexOf(dayIndex);

    if (trainPos >= 0) {
      days.push(buildTrainingDay(split[trainPos % split.length], dayIndex, input, scheme));
    } else if (activeDays.includes(dayIndex)) {
      days.push(recoveryDay(dayIndex));
    } else {
      days.push(restDay(dayIndex));
    }
  }

  return { weekIndex, focus, days };
}

const goalFocus: Record<PlanGoal, string[]> = {
  fat_loss: ['降低体脂并保留肌肉', '提升心肺耐力', '建立稳定的训练与饮食节奏'],
  muscle_gain: ['提升肌肉围度与力量', '保证训练容量与渐进超负荷', '吃够蛋白质并保证睡眠'],
  shaping: ['改善体态与肌肉线条', '强化臀腿与核心', '兼顾力量与有氧'],
  strength: ['提升三大项与复合动作力量', '强化核心稳定与动作质量', '合理安排大重量与恢复'],
  endurance: ['提升心肺与肌肉耐力', '提高训练密度', '增强日常体能储备'],
};

function progressionFor(goal: PlanGoal): string[] {
  const common = ['每 2 周记录一次训练重量与次数，逐步增加负荷', '动作标准优先于重量，必要时降低重量'];

  const byGoal: Record<PlanGoal, string[]> = {
    fat_loss: ['每周安排 2-3 次有氧，保持热量缺口 300-500 kcal', '每周固定时间测量体重与腰围'],
    muscle_gain: ['蛋白质摄入建议每公斤体重 1.6-2.0g', '每个动作保留 1-2 次余力，避免力竭'],
    shaping: ['臀腿与核心训练不要缺席', '配合拉伸改善体态'],
    strength: ['主项组间充分休息 2-3 分钟', '每 4 周安排 1 周减量，避免过度疲劳'],
    endurance: ['组间休息控制在 45 秒内', '循序渐进提高训练密度'],
  };

  return [...common, ...byGoal[goal]];
}

export function buildPlan(input: PlanInput): BuiltPlan {
  const frequency = frequencyFor(input.type, input.daysPerWeek);
  const cycleWeeks = weekCountFor(input.type);
  const scheme = schemeFor(input.goal, input.level);
  const split = splits[frequency];
  const weeks: PlanWeek[] = [];

  for (let week = 1; week <= cycleWeeks; week += 1) {
    weeks.push(buildWeek(week, weekFocusFor(input.type, week), input, split, frequency, scheme));
  }

  const content: PlanContent = {
    summary: `${typeLabels[input.type]}：每周 ${frequency} 练，每次约 ${input.sessionMinutes} 分钟，目标为${goalLabels[input.goal]}。`,
    cycleWeeks,
    frequencyPerWeek: frequency,
    sessionMinutes: input.sessionMinutes,
    goals: goalFocus[input.goal],
    weeks,
    progression: progressionFor(input.goal),
    cautions: [
      '训练前热身 5-10 分钟，训练后拉伸放松',
      '动作过程中出现关节疼痛立即停止',
      '每周至少安排 1 天完全休息',
      '保证睡眠与蛋白质摄入，恢复和训练同样重要',
      ...(input.injuries ? [`已针对伤病「${input.injuries}」调整动作选择，如有不适请咨询医生`] : []),
    ],
  };

  return {
    type: input.type,
    title: `${goalLabels[input.goal]} · ${typeLabels[input.type]}`,
    goal: input.goal,
    level: input.level,
    source: 'builtin',
    content,
  };
}
