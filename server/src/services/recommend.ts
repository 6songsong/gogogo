import { db } from '../db/index.js';
import { buildNutritionPlan, type DietGoal } from './nutrition.js';
import { getDayLog } from './foodLog.js';

type FoodRow = {
  id: number;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type RecommendItem = {
  foodId: number;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type Recommendation = {
  remaining: { kcal: number; protein: number; carbs: number; fat: number } | null;
  items: RecommendItem[];
  note: string;
};

const goalLabels: Record<DietGoal, string> = {
  fat_loss: '减脂',
  muscle_gain: '增肌',
  maintain: '维持',
};

const round10 = (value: number): number => Math.round(value / 10) * 10;
const round1 = (value: number): number => Math.round(value * 10) / 10;

const PROTEIN_PREFERENCE = ['鸡胸肉', '鸡蛋', '瘦牛肉', '三文鱼', '虾', '豆腐', '牛奶', '无糖酸奶'];
const CARB_PREFERENCE = ['米饭', '糙米饭', '燕麦片', '红薯', '玉米', '土豆', '全麦面包', '馒头'];
const FAT_PREFERENCE = ['杏仁', '花生'];

function pickPreferred(list: FoodRow[], order: string[]): FoodRow | undefined {
  for (const name of order) {
    const hit = list.find((food) => food.name === name);

    if (hit) return hit;
  }

  return list[0];
}

function loadBuiltinFoods(): FoodRow[] {
  return db
    .prepare('SELECT id, name, kcal, protein, carbs, fat FROM foods WHERE user_id IS NULL')
    .all() as FoodRow[];
}

export function buildRecommendation(
  userId: number,
  date: string,
  goal?: DietGoal,
): Recommendation {
  let plan;

  try {
    plan = buildNutritionPlan(userId, goal);
  } catch {
    return {
      remaining: null,
      items: [],
      note: '完善性别、年龄、身高并记录一次体重后，就能得到针对你今天的饮食推荐',
    };
  }

  const log = getDayLog(userId, date, plan.goal);
  const remaining = {
    kcal: Math.round(plan.targetCalories - log.totals.kcal),
    protein: Math.round(plan.macros.protein - log.totals.protein),
    carbs: Math.round(plan.macros.carbs - log.totals.carbs),
    fat: Math.round(plan.macros.fat - log.totals.fat),
  };

  if (remaining.kcal <= 80) {
    return {
      remaining,
      items: [],
      note:
        remaining.kcal >= -80
          ? '今天热量已基本达标，保持现状就好，别再额外加餐'
          : `今天已超出目标 ${Math.abs(remaining.kcal)} 千卡，晚些时候可以清淡一点，多蔬菜少油`,
    };
  }

  const foods = loadBuiltinFoods();
  const proteinFoods = foods
    .filter((food) => food.protein >= 10 && food.kcal <= 400)
    .sort((a, b) => b.protein / b.kcal - a.protein / a.kcal);
  const carbFoods = foods
    .filter((food) => food.carbs >= 15 && food.protein < 12 && food.kcal <= 400)
    .sort((a, b) => b.carbs / b.kcal - a.carbs / a.kcal);
  const vegFoods = foods.filter((food) => food.kcal <= 40).sort((a, b) => a.kcal - b.kcal);
  const fatFoods = foods
    .filter((food) => food.fat >= 30 && food.protein >= 10)
    .sort((a, b) => b.fat / b.kcal - a.fat / a.kcal);

  // 一次只推荐一顿的量，避免剩下很多热量时给出不现实的巨大份量
  const mealBudget = Math.min(remaining.kcal, 750);
  const items: RecommendItem[] = [];
  let budget = mealBudget;

  const push = (food: FoodRow, grams: number): void => {
    const safeGrams = Math.max(10, round10(grams));
    const factor = safeGrams / 100;

    items.push({
      foodId: food.id,
      name: food.name,
      grams: safeGrams,
      kcal: round1(food.kcal * factor),
      protein: round1(food.protein * factor),
      carbs: round1(food.carbs * factor),
      fat: round1(food.fat * factor),
    });
    budget -= food.kcal * factor;
  };

  if (remaining.protein > 8 && proteinFoods.length > 0) {
    const food = pickPreferred(proteinFoods, PROTEIN_PREFERENCE)!;
    const byGap = round10((remaining.protein * 100) / food.protein);
    const byBudget = Math.floor((budget * 0.38 * 10) / food.kcal) * 10;
    const grams = Math.min(250, Math.max(50, Math.min(byGap, byBudget)));

    push(food, grams);
  }

  if (remaining.carbs > 10 && carbFoods.length > 0 && budget > 60) {
    const food = pickPreferred(carbFoods, CARB_PREFERENCE)!;
    const share = goal === 'fat_loss' ? 0.4 : 0.45;
    const byGap = round10((remaining.carbs * 100) / food.carbs);
    const byBudget = Math.floor((budget * share * 10) / food.kcal) * 10;
    const grams = Math.min(300, Math.max(50, Math.min(byGap, byBudget)));

    push(food, grams);
  }

  if (budget > 40 && vegFoods.length > 0) {
    push(vegFoods[0], 200);
  }

  if (remaining.fat > 10 && fatFoods.length > 0 && budget > 120) {
    const food = pickPreferred(fatFoods, FAT_PREFERENCE)!;
    const grams = Math.max(10, Math.min(30, Math.floor((budget * 0.5 * 10) / food.kcal) * 10));

    push(food, grams);
  }

  const mealKcal = Math.round(items.reduce((sum, item) => sum + item.kcal, 0));
  const note =
    items.length > 0
      ? remaining.kcal > mealBudget + 100
        ? `距${goalLabels[plan.goal]}目标还差约 ${remaining.kcal} 千卡、蛋白质 ${Math.max(0, remaining.protein)} 克，先按这顿约 ${mealKcal} 千卡吃，剩下的可以留给加餐`
        : `把今天剩下的约 ${remaining.kcal} 千卡这样安排（合计约 ${mealKcal} 千卡）`
      : '今天剩余热量不多，少量加餐或直接结束进食都可以';

  return { remaining, items, note };
}
