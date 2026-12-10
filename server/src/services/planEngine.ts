import { muscleGroups } from './planSchema.js';
import type {
  BuiltPlan,
  EquipmentAccess,
  MuscleGroup,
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

export const muscleLabels: Record<MuscleGroup, string> = {
  chest: '胸',
  back: '背',
  shoulders: '肩',
  arms: '手臂',
  legs: '腿',
  core: '核心',
  cardio: '有氧',
};

type ExerciseDef = {
  name: string;
  muscles: string[];
  group: MuscleGroup;
  gear: EquipmentAccess;
  level: PlanLevel;
  equipment: string;
};

const POOL: ExerciseDef[] = [
  // 胸
  { name: '俯卧撑', muscles: ['胸大肌', '肱三头肌'], group: 'chest', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '上斜俯卧撑', muscles: ['胸大肌上部', '肱三头肌'], group: 'chest', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '窄距俯卧撑', muscles: ['胸大肌', '肱三头肌'], group: 'chest', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '哑铃卧推', muscles: ['胸大肌', '三角肌前束'], group: 'chest', gear: 'dumbbell', level: 'beginner', equipment: '哑铃 + 卧凳' },
  { name: '哑铃飞鸟', muscles: ['胸大肌'], group: 'chest', gear: 'dumbbell', level: 'beginner', equipment: '哑铃 + 卧凳' },
  { name: '杠铃卧推', muscles: ['胸大肌', '三角肌前束'], group: 'chest', gear: 'gym', level: 'beginner', equipment: '杠铃 + 卧推凳' },
  { name: '坐姿推胸机', muscles: ['胸大肌', '肱三头肌'], group: 'chest', gear: 'gym', level: 'beginner', equipment: '坐姿推胸机' },
  { name: '上斜哑铃卧推', muscles: ['胸大肌上部', '三角肌前束'], group: 'chest', gear: 'dumbbell', level: 'intermediate', equipment: '哑铃 + 上斜凳' },
  { name: '双杠臂屈伸', muscles: ['胸大肌下部', '肱三头肌'], group: 'chest', gear: 'gym', level: 'intermediate', equipment: '双杠' },
  { name: '龙门架夹胸', muscles: ['胸大肌'], group: 'chest', gear: 'gym', level: 'intermediate', equipment: '龙门架' },

  // 背
  { name: '俯卧 Y 字伸展', muscles: ['斜方肌下部', '肩袖'], group: 'back', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '弹力带划船', muscles: ['背阔肌', '菱形肌'], group: 'back', gear: 'none', level: 'beginner', equipment: '弹力带' },
  { name: '哑铃单臂划船', muscles: ['背阔肌', '肱二头肌'], group: 'back', gear: 'dumbbell', level: 'beginner', equipment: '哑铃 + 卧凳' },
  { name: '哑铃俯身划船', muscles: ['背阔肌', '菱形肌'], group: 'back', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '高位下拉', muscles: ['背阔肌', '肱二头肌'], group: 'back', gear: 'gym', level: 'beginner', equipment: '高位下拉机' },
  { name: '坐姿绳索划船', muscles: ['背阔肌', '菱形肌'], group: 'back', gear: 'gym', level: 'beginner', equipment: '坐姿划船机' },
  { name: '直臂下压', muscles: ['背阔肌'], group: 'back', gear: 'gym', level: 'beginner', equipment: '龙门架' },
  { name: '引体向上', muscles: ['背阔肌', '肱二头肌'], group: 'back', gear: 'gym', level: 'intermediate', equipment: '单杠' },
  { name: '杠铃划船', muscles: ['背阔肌', '竖脊肌'], group: 'back', gear: 'gym', level: 'intermediate', equipment: '杠铃' },

  // 肩
  { name: '派克俯卧撑', muscles: ['三角肌前束', '肱三头肌'], group: 'shoulders', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '哑铃肩推', muscles: ['三角肌', '肱三头肌'], group: 'shoulders', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '哑铃侧平举', muscles: ['三角肌中束'], group: 'shoulders', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '哑铃反向飞鸟', muscles: ['三角肌后束'], group: 'shoulders', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '哑铃前平举', muscles: ['三角肌前束'], group: 'shoulders', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '杠铃肩推', muscles: ['三角肌', '肱三头肌'], group: 'shoulders', gear: 'gym', level: 'beginner', equipment: '杠铃' },
  { name: '器械肩推', muscles: ['三角肌', '肱三头肌'], group: 'shoulders', gear: 'gym', level: 'beginner', equipment: '坐姿肩推机' },
  { name: '绳索面拉', muscles: ['三角肌后束', '肩袖'], group: 'shoulders', gear: 'gym', level: 'beginner', equipment: '龙门架' },

  // 手臂
  { name: '椅上臂屈伸', muscles: ['肱三头肌'], group: 'arms', gear: 'none', level: 'beginner', equipment: '椅子' },
  { name: '哑铃弯举', muscles: ['肱二头肌'], group: 'arms', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '哑铃锤式弯举', muscles: ['肱二头肌', '前臂'], group: 'arms', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '哑铃颈后臂屈伸', muscles: ['肱三头肌'], group: 'arms', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '杠铃弯举', muscles: ['肱二头肌'], group: 'arms', gear: 'gym', level: 'beginner', equipment: '杠铃' },
  { name: '绳索下压', muscles: ['肱三头肌'], group: 'arms', gear: 'gym', level: 'beginner', equipment: '龙门架' },
  { name: '牧师凳弯举', muscles: ['肱二头肌'], group: 'arms', gear: 'gym', level: 'beginner', equipment: '牧师凳 + 杠铃' },
  { name: '仰卧杠铃臂屈伸', muscles: ['肱三头肌'], group: 'arms', gear: 'gym', level: 'intermediate', equipment: '杠铃 + 卧凳' },

  // 腿
  { name: '徒手深蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '臀桥', muscles: ['臀大肌', '腘绳肌'], group: 'legs', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '箭步蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '保加利亚分腿蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'none', level: 'intermediate', equipment: '徒手 + 椅子' },
  { name: '高脚杯深蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '哑铃罗马尼亚硬拉', muscles: ['腘绳肌', '臀大肌'], group: 'legs', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '哑铃箭步蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'dumbbell', level: 'beginner', equipment: '哑铃' },
  { name: '杠铃深蹲', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'gym', level: 'beginner', equipment: '深蹲架 + 杠铃' },
  { name: '腿举机', muscles: ['股四头肌', '臀大肌'], group: 'legs', gear: 'gym', level: 'beginner', equipment: '腿举机' },
  { name: '腿弯举', muscles: ['腘绳肌'], group: 'legs', gear: 'gym', level: 'beginner', equipment: '腿弯举机' },
  { name: '提踵', muscles: ['小腿'], group: 'legs', gear: 'gym', level: 'beginner', equipment: '提踵机' },
  { name: '罗马尼亚硬拉', muscles: ['腘绳肌', '臀大肌'], group: 'legs', gear: 'gym', level: 'intermediate', equipment: '杠铃' },

  // 核心
  { name: '平板支撑', muscles: ['腹横肌', '核心'], group: 'core', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '死虫式', muscles: ['核心', '腹横肌'], group: 'core', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '侧平板支撑', muscles: ['腹斜肌', '核心'], group: 'core', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '卷腹', muscles: ['上腹部'], group: 'core', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '悬垂举腿', muscles: ['下腹部', '核心'], group: 'core', gear: 'gym', level: 'intermediate', equipment: '单杠' },
  { name: '绳索卷腹', muscles: ['腹部', '核心'], group: 'core', gear: 'gym', level: 'beginner', equipment: '龙门架' },

  // 有氧
  { name: '开合跳', muscles: ['心肺', '全身'], group: 'cardio', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '跳绳', muscles: ['心肺', '小腿'], group: 'cardio', gear: 'none', level: 'beginner', equipment: '跳绳' },
  { name: '快走', muscles: ['心肺', '下肢'], group: 'cardio', gear: 'none', level: 'beginner', equipment: '徒手' },
  { name: '跑步机慢跑', muscles: ['心肺', '下肢'], group: 'cardio', gear: 'gym', level: 'beginner', equipment: '跑步机' },
  { name: '划船机', muscles: ['全身', '心肺'], group: 'cardio', gear: 'gym', level: 'beginner', equipment: '划船机' },
  { name: '椭圆机', muscles: ['心肺', '下肢'], group: 'cardio', gear: 'gym', level: 'beginner', equipment: '椭圆机' },
];

const gearRank: Record<EquipmentAccess, number> = { none: 0, dumbbell: 1, gym: 2 };

type DaySpec = { label: string; primary: MuscleGroup };

const DEFAULT_SPLITS: Record<3 | 4 | 5, DaySpec[]> = {
  3: [
    { label: '胸日 · 推', primary: 'chest' },
    { label: '背日 · 拉', primary: 'back' },
    { label: '腿日', primary: 'legs' },
  ],
  4: [
    { label: '胸日 · 推', primary: 'chest' },
    { label: '背日 · 拉', primary: 'back' },
    { label: '肩日', primary: 'shoulders' },
    { label: '腿日', primary: 'legs' },
  ],
  5: [
    { label: '胸日 · 推', primary: 'chest' },
    { label: '背日 · 拉', primary: 'back' },
    { label: '肩日', primary: 'shoulders' },
    { label: '手臂日', primary: 'arms' },
    { label: '腿日', primary: 'legs' },
  ],
};

const trainDaysByFrequency: Record<3 | 4 | 5, number[]> = {
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6],
};

const activeDaysByFrequency: Record<3 | 4 | 5, number[]> = {
  3: [7],
  4: [7],
  5: [7],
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

function frequencyFor(type: PlanType, daysPerWeek: number): 3 | 4 | 5 {
  if (type === '3day') return 3;
  if (type === '5day') return 5;
  if (daysPerWeek <= 3) return 3;
  if (daysPerWeek === 4) return 4;
  return 5;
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
    if (def.name.includes('深蹲') || def.name.includes('箭步') || def.name.includes('腿举') || def.name.includes('分腿蹲')) {
      return true;
    }
  }

  if (injuries.includes('腰') || injuries.includes('背')) {
    if (def.name.includes('硬拉') || def.name.includes('杠铃划船') || def.name.includes('深蹲')) return true;
  }

  if (injuries.includes('肩')) {
    if (def.name.includes('肩推') || def.name.includes('卧推') || def.name.includes('引体') || def.name.includes('双杠') || def.name.includes('飞鸟')) {
      return true;
    }
  }

  return false;
}

function candidatesFor(group: MuscleGroup, input: PlanInput): ExerciseDef[] {
  const allowed = POOL.filter(
    (item) =>
      item.group === group &&
      gearRank[item.gear] <= gearRank[input.equipment] &&
      (input.level === 'intermediate' || item.level === 'beginner'),
  );

  const safe = allowed.filter((item) => !blockedByInjury(item, input.injuries));
  const pool = safe.length > 0 ? safe : allowed;

  // 器械优先：健身房优先用杠铃/固定器械/绳索，家用优先用哑铃，最后才是徒手
  return [...pool].sort((a, b) => gearRank[b.gear] - gearRank[a.gear]);
}

function pickExercise(group: MuscleGroup, input: PlanInput, used: Set<string>): ExerciseDef | null {
  const list = candidatesFor(group, input);
  const fresh = list.find((item) => !used.has(item.name));

  if (fresh) {
    used.add(fresh.name);
    return fresh;
  }

  return null;
}

function targetExerciseCount(minutes: number): number {
  if (minutes <= 30) return 4;
  if (minutes <= 50) return 5;
  return 6;
}

function isHoldExercise(def: ExerciseDef): boolean {
  return def.name.includes('平板') || def.name.includes('支撑');
}

function toPlanExercise(def: ExerciseDef, scheme: Scheme): PlanExercise {
  if (def.group === 'cardio') {
    return {
      name: def.name,
      targetMuscles: def.muscles,
      sets: 1,
      reps: '15-20 分钟',
      restSec: 0,
      equipment: [def.equipment],
    };
  }

  if (def.group === 'core' && isHoldExercise(def)) {
    return {
      name: def.name,
      targetMuscles: def.muscles,
      sets: 3,
      reps: '30-45 秒',
      restSec: 45,
      equipment: [def.equipment],
    };
  }

  return {
    name: def.name,
    targetMuscles: def.muscles,
    sets: def.group === 'core' ? 3 : scheme.sets,
    reps: def.group === 'core' ? '12-15' : scheme.reps,
    restSec: def.group === 'core' ? 45 : scheme.restSec,
    note: scheme.restSec >= 120 ? '最后一组在动作标准的前提下尝试加重' : undefined,
    equipment: [def.equipment],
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
  const primaryLimit = target >= 5 ? target - 1 : target;

  while (chosen.length < primaryLimit) {
    const def = pickExercise(spec.primary, input, used);
    if (!def) break;
    chosen.push(def);
  }

  while (chosen.length < target) {
    const def = pickExercise('core', input, used);
    if (!def) break;
    chosen.push(def);
  }

  if (chosen.length < target && (input.goal === 'fat_loss' || input.goal === 'endurance')) {
    const cardio = pickExercise('cardio', input, used);
    if (cardio) chosen.push(cardio);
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
  frequency: 3 | 4 | 5,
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

function splitFor(input: PlanInput, frequency: 3 | 4 | 5): DaySpec[] {
  const focus = (input.focusMuscles ?? []).filter((muscle): muscle is MuscleGroup =>
    (muscleGroups as readonly string[]).includes(muscle),
  );

  if (focus.length > 0) {
    return Array.from({ length: frequency }, (_, index) => {
      const primary = focus[index % focus.length];
      return { label: `${muscleLabels[primary]}日`, primary };
    });
  }

  return DEFAULT_SPLITS[frequency];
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
    fat_loss: ['每周安排 2-3 次有氧，保持热量缺口 300-500 千卡', '每周固定时间测量体重与腰围'],
    muscle_gain: ['蛋白质摄入建议每公斤体重 1.6-2.0 克', '每个动作保留 1-2 次余力，避免力竭'],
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
  const split = splitFor(input, frequency);
  const focus = (input.focusMuscles ?? []).filter((muscle): muscle is MuscleGroup =>
    (muscleGroups as readonly string[]).includes(muscle),
  );
  const focusLabels = focus.map((muscle) => muscleLabels[muscle]);
  const weeks: PlanWeek[] = [];

  for (let week = 1; week <= cycleWeeks; week += 1) {
    weeks.push(buildWeek(week, weekFocusFor(input.type, week), input, split, frequency, scheme));
  }

  const summary = focusLabels.length
    ? `${typeLabels[input.type]}：每周 ${frequency} 练，重点 ${focusLabels.join('、')}，每次约 ${input.sessionMinutes} 分钟，目标为${goalLabels[input.goal]}。`
    : `${typeLabels[input.type]}：每周 ${frequency} 练，每次约 ${input.sessionMinutes} 分钟，目标为${goalLabels[input.goal]}。`;

  const content: PlanContent = {
    summary,
    cycleWeeks,
    frequencyPerWeek: frequency,
    sessionMinutes: input.sessionMinutes,
    goals: focusLabels.length ? [`重点强化：${focusLabels.join('、')}`, ...goalFocus[input.goal]] : goalFocus[input.goal],
    focusMuscles: focus.length > 0 ? focus : undefined,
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
    title: focusLabels.length
      ? `${focusLabels.join('·')}专项 · ${goalLabels[input.goal]}`
      : `${goalLabels[input.goal]} · ${typeLabels[input.type]}`,
    goal: input.goal,
    level: input.level,
    source: 'builtin',
    content,
  };
}
