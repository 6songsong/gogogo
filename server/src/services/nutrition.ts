import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';
import { getProfile } from './profile.js';

export const dietGoals = ['fat_loss', 'muscle_gain', 'maintain'] as const;
export type DietGoal = (typeof dietGoals)[number];

export type NutritionPlan = {
  goal: DietGoal;
  bmr: number;
  tdee: number;
  targetCalories: number;
  macros: { protein: number; carbs: number; fat: number };
  body: {
    gender: string;
    age: number;
    heightCm: number;
    weightKg: number;
    bmi: number;
  };
  activityFactor: number;
  mealSplit: Array<{
    key: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    label: string;
    ratio: number;
    calories: number;
  }>;
  note: string;
};

const activityByDays = (days: number | null): number => {
  if (!days || days <= 2) return 1.375;
  if (days <= 4) return 1.55;
  if (days <= 6) return 1.725;
  return 1.9;
};

const goalFromProfile: Record<string, DietGoal> = {
  fat_loss: 'fat_loss',
  muscle_gain: 'muscle_gain',
  shaping: 'fat_loss',
  strength: 'muscle_gain',
  endurance: 'maintain',
};

const mealSplitBase: Array<{ key: 'breakfast' | 'lunch' | 'dinner' | 'snack'; label: string; ratio: number }> = [
  { key: 'breakfast', label: '早餐', ratio: 0.25 },
  { key: 'lunch', label: '午餐', ratio: 0.35 },
  { key: 'dinner', label: '晚餐', ratio: 0.3 },
  { key: 'snack', label: '加餐', ratio: 0.1 },
];

/** Mifflin-St Jeor 公式，other 取男女系数中值 */
export function calcBmr(
  gender: string,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;

  if (gender === 'female') return base - 161;
  if (gender === 'male') return base + 5;

  return base - 78;
}

export function latestWeight(userId: number): number | null {
  const row = db
    .prepare(
      `SELECT weight_kg FROM body_records
       WHERE user_id = ? AND weight_kg IS NOT NULL
       ORDER BY recorded_at DESC, id DESC LIMIT 1`,
    )
    .get(userId) as { weight_kg: number } | undefined;

  return row?.weight_kg ?? null;
}

export function buildNutritionPlan(userId: number, goalOverride?: DietGoal): NutritionPlan {
  const profile = getProfile(userId);

  if (!profile?.gender || !profile.age || !profile.heightCm) {
    throw new AppError(400, 'VALIDATION_ERROR', '请先在「我的」完善性别、年龄和身高，再查看饮食方案');
  }

  const weightKg = latestWeight(userId);

  if (!weightKg) {
    throw new AppError(400, 'VALIDATION_ERROR', '请先在「我的」记录一次体重，再查看饮食方案');
  }

  const goal = goalOverride ?? goalFromProfile[profile.goal ?? ''] ?? 'maintain';
  const activityFactor = activityByDays(profile.daysPerWeek);
  const bmr = calcBmr(profile.gender, weightKg, profile.heightCm, profile.age);
  const tdee = bmr * activityFactor;

  const targetCalories =
    goal === 'fat_loss'
      ? Math.max(1200, tdee - 400)
      : goal === 'muscle_gain'
        ? tdee + 250
        : tdee;

  const proteinPerKg = goal === 'fat_loss' ? 2.0 : goal === 'muscle_gain' ? 1.8 : 1.6;
  const protein = Math.round(weightKg * proteinPerKg);
  const fat = Math.round((targetCalories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((targetCalories - protein * 4 - fat * 9) / 4));

  const roundedTarget = Math.round(targetCalories);
  const bmi = Math.round((weightKg / (profile.heightCm / 100) ** 2) * 10) / 10;

  const note =
    goal === 'fat_loss'
      ? '目标为温和热量缺口（约 400 kcal），优先保证蛋白质与力量训练，减脂不减肌。'
      : goal === 'muscle_gain'
        ? '目标为小幅热量盈余（约 250 kcal），配合渐进超负荷，尽量把多余热量吃在训练日。'
        : '目标为热量维持，适合先稳定体重与训练表现，再决定增肌或减脂。';

  return {
    goal,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: roundedTarget,
    macros: { protein, carbs, fat },
    body: {
      gender: profile.gender,
      age: profile.age,
      heightCm: profile.heightCm,
      weightKg,
      bmi,
    },
    activityFactor,
    mealSplit: mealSplitBase.map((meal) => ({
      ...meal,
      calories: Math.round(roundedTarget * meal.ratio),
    })),
    note,
  };
}
