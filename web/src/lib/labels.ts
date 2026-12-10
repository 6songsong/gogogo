export const goalLabels: Record<string, string> = {
  fat_loss: '减脂',
  muscle_gain: '增肌',
  shaping: '塑形',
  strength: '力量',
  endurance: '体能',
};

export const levelLabels: Record<string, string> = {
  beginner: '新手',
  intermediate: '进阶',
};

export const muscleGroupLabels: Record<string, string> = {
  chest: '胸',
  back: '背',
  shoulders: '肩',
  arms: '手臂',
  legs: '腿',
  core: '核心',
  cardio: '有氧',
};

export const muscleGroupOptions = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'] as const;

export const equipmentLabels: Record<string, string> = {
  none: '徒手',
  dumbbell: '家用哑铃',
  gym: '健身房',
};

export const genderLabels: Record<string, string> = {
  male: '男',
  female: '女',
  other: '其他',
};

export const difficultyLabels: Record<string, string> = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '高级',
};

export const equipmentCategoryLabels: Record<string, string> = {
  free_weight: '自由重量',
  machine: '固定器械',
  cable: '绳索训练',
  bodyweight: '自重',
  cardio: '有氧',
};

export const gearCategoryLabels: Record<string, string> = {
  shoes: '训练鞋',
  gloves: '手套 / 助力',
  protection: '护具',
  apparel: '服装',
  supplement: '补剂',
  accessory: '配件',
};

export const rugbyCategoryLabels: Record<string, string> = {
  intro: '入门',
  rules: '规则',
  positions: '位置',
  glossary: '术语',
  watching: '观赛',
};

export const planTypeLabels: Record<string, string> = {
  '3month': '三月计划',
  '1month': '一月计划',
  '1week': '一周计划',
  '5day': '一周五练',
  '3day': '一周三练',
};

export const planTypeMeta: Record<string, { weeks: string; desc: string; tag: string }> = {
  '3month': { weeks: '12 周周期', desc: '基础 / 强化 / 冲刺三阶段推进', tag: '长期进阶' },
  '1month': { weeks: '4 周周期', desc: '适应 → 积累 → 强化 → 减量', tag: '月度冲刺' },
  '1week': { weeks: '7 天安排', desc: '一周完整排期，含恢复日', tag: '即开即练' },
  '5day': { weeks: '每周 5 练', desc: '推拉腿分化，适合有基础者', tag: '高频增肌' },
  '3day': { weeks: '每周 3 练', desc: '全身训练，新手与忙碌党友好', tag: '新手首选' },
};

export const planSourceLabels: Record<string, string> = {
  builtin: '标准匹配',
  ai: '智能定制',
};

export const dayTypeLabels: Record<string, string> = {
  train: '训练日',
  rest: '休息日',
  active_recovery: '主动恢复',
};

export const weekdayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export const memberLevelLabels: Record<string, string> = {
  free: '普通会员',
  pro: '进阶会员',
  vip: '尊享会员',
};

export const homeSectionLabels: Record<string, string> = {
  account: '账号问候',
  stats: '打卡数据',
  today: '今日训练',
  hero: '主视觉文案',
  health: '服务状态',
  modules: '核心模块',
};

