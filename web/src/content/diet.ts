export type DietGoalKey = 'fat_loss' | 'muscle_gain' | 'maintain';

export type DietMeal = {
  key: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  label: string;
  ratio: number;
  example: string[];
  tip: string;
};

export type DietTemplate = {
  goal: DietGoalKey;
  title: string;
  tagline: string;
  principles: string[];
  meals: DietMeal[];
  swaps: string[];
  eatingOut: string[];
};

export const dietGoalLabels: Record<DietGoalKey, string> = {
  fat_loss: '减脂',
  muscle_gain: '增肌',
  maintain: '维持',
};

export const dietGoalMeta: Record<DietGoalKey, string> = {
  fat_loss: '热量缺口 300-500 千卡，蛋白质优先',
  muscle_gain: '热量盈余 200-300 千卡，碳水充足',
  maintain: '热量维持，饮食结构均衡',
};

export const dietTemplates: Record<DietGoalKey, DietTemplate> = {
  fat_loss: {
    goal: 'fat_loss',
    title: '减脂饮食模板',
    tagline: '吃得饱、掉得稳，优先保住肌肉',
    principles: [
      '每日热量缺口控制在 300-500 千卡，不追求极端节食',
      '蛋白质每公斤体重 1.8-2.0 克，分散到每一餐',
      '主食选粗粮，蔬菜占每餐盘子的一半',
      '每周 2-3 次力量训练，减脂同时保留肌肉',
    ],
    meals: [
      {
        key: 'breakfast',
        label: '早餐',
        ratio: 0.25,
        example: ['燕麦片 40 克 + 脱脂牛奶 250 毫升', '水煮蛋 2 个', '蓝莓或半个苹果'],
        tip: '先吃蛋白质再吃主食，上午更抗饿',
      },
      {
        key: 'lunch',
        label: '午餐',
        ratio: 0.35,
        example: ['糙米饭 100 克（熟重）', '鸡胸肉或瘦牛肉 150 克', '清炒时蔬 300 克'],
        tip: '外食优先白灼、清蒸、烤，酱汁单独放',
      },
      {
        key: 'dinner',
        label: '晚餐',
        ratio: 0.3,
        example: ['红薯或玉米 150 克', '鱼虾 / 豆腐 150 克', '绿叶菜 300 克'],
        tip: '晚餐少油，睡前 3 小时吃完',
      },
      {
        key: 'snack',
        label: '加餐',
        ratio: 0.1,
        example: ['无糖酸奶 150 克', '或蛋白粉 1 勺', '或原味坚果 15 克'],
        tip: '加餐控制在 150 千卡内，别用零食填空虚',
      },
    ],
    swaps: [
      '鸡胸肉 → 虾仁 / 龙利鱼 / 瘦牛肉 / 鸡蛋',
      '糙米饭 → 藜麦 / 燕麦 / 红薯 / 玉米',
      '牛奶 → 无糖豆浆 / 无糖酸奶',
      '花生油 → 橄榄油，每天烹调油不超过 25 克',
    ],
    eatingOut: [
      '火锅选清汤锅底，多涮瘦肉、豆腐和蔬菜，少蘸麻酱',
      '快餐选烤鸡腿饭，去掉鸡皮，米饭减半',
      '奶茶换无糖茶或美式，避免液体热量',
      '聚餐前先吃一份蛋白质，避免暴食',
    ],
  },
  muscle_gain: {
    goal: 'muscle_gain',
    title: '增肌饮食模板',
    tagline: '热量小幅盈余，训练后及时补充',
    principles: [
      '每日热量盈余 200-300 千卡，涨秤速度控制在每周 0.2-0.5 千克',
      '蛋白质每公斤体重 1.6-1.8 克，训练后 1-2 小时内补充',
      '碳水占总热量 45-55%，训练日可适当增加',
      '保证睡眠，恢复和训练同样重要',
    ],
    meals: [
      {
        key: 'breakfast',
        label: '早餐',
        ratio: 0.25,
        example: ['全麦面包 2 片 + 花生酱 10 克', '鸡蛋 2-3 个', '牛奶 300 毫升 + 香蕉 1 根'],
        tip: '早餐吃够蛋白质和碳水，训练更有劲',
      },
      {
        key: 'lunch',
        label: '午餐',
        ratio: 0.35,
        example: ['米饭 200 克（熟重）或意面', '牛肉 / 鸡腿肉 180 克', '蔬菜 250 克 + 少量橄榄油'],
        tip: '主食别怕吃，增肌需要足够碳水',
      },
      {
        key: 'dinner',
        label: '晚餐',
        ratio: 0.3,
        example: ['土豆 200 克', '三文鱼 / 鸡胸 150 克', '西兰花或混合蔬菜 300 克'],
        tip: '晚餐补足全天蛋白质缺口',
      },
      {
        key: 'snack',
        label: '加餐',
        ratio: 0.1,
        example: ['蛋白粉 1 勺 + 燕麦棒', '或酸奶 200 克 + 坚果 20 克'],
        tip: '训练后 30-60 分钟是补充窗口',
      },
    ],
    swaps: [
      '牛肉 → 鸡腿肉 / 三文鱼 / 鸡蛋 / 希腊酸奶',
      '米饭 → 意面 / 土豆 / 全麦面包',
      '蛋白粉 → 牛奶 + 鸡蛋 / 希腊酸奶',
      '坚果选原味，每天一小把即可',
    ],
    eatingOut: [
      '优先选择有肉有饭的套餐，加一份鸡蛋或豆腐',
      '烧烤选瘦肉和海鲜，少油少酱',
      '面食加一份牛肉或鸡胸，弥补蛋白质不足',
      '避免用炸物和甜饮料凑热量',
    ],
  },
  maintain: {
    goal: 'maintain',
    title: '维持饮食模板',
    tagline: '稳定体重与训练表现，吃得均衡',
    principles: [
      '热量维持在每日总消耗附近，体重波动控制在 ±1 千克',
      '蛋白质每公斤体重 1.4-1.6 克',
      '主食、蛋白质、蔬菜每餐都有，比例约 1:1:2',
      '根据体重和训练状态每周微调一次',
    ],
    meals: [
      {
        key: 'breakfast',
        label: '早餐',
        ratio: 0.25,
        example: ['杂粮粥或全麦面包', '鸡蛋 1-2 个 + 牛奶 250 毫升', '一份水果'],
        tip: '规律吃早餐，稳定全天食欲',
      },
      {
        key: 'lunch',
        label: '午餐',
        ratio: 0.35,
        example: ['米饭 150 克', '鱼 / 肉 / 豆制品 150 克', '两种以上蔬菜'],
        tip: '食堂打饭先选蛋白质和蔬菜，再补主食',
      },
      {
        key: 'dinner',
        label: '晚餐',
        ratio: 0.3,
        example: ['杂粮饭 100 克', '鸡胸 / 虾 / 豆腐 150 克', '清炒蔬菜 300 克'],
        tip: '晚餐清淡，避免影响睡眠',
      },
      {
        key: 'snack',
        label: '加餐',
        ratio: 0.1,
        example: ['水果一份', '或酸奶 / 坚果少量'],
        tip: '饿了再加，不必强迫自己吃',
      },
    ],
    swaps: [
      '米饭 → 杂粮饭 / 红薯 / 玉米',
      '猪肉 → 鸡肉 / 鱼虾 / 豆制品',
      '零食 → 水果 / 酸奶 / 坚果',
      '含糖饮料 → 水 / 无糖茶 / 气泡水',
    ],
    eatingOut: [
      '按“蛋白质 + 蔬菜 + 主食”的顺序点餐',
      '少选油炸和重酱汁，主食按饥饿程度增减',
      '聚餐当天其余两餐清淡一些即可，不必补偿性节食',
      '每周固定时间称重，用趋势而不是单日数字判断',
    ],
  },
};
