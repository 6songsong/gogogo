import { request } from './client';

export type DietGoal = 'fat_loss' | 'muscle_gain' | 'maintain';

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

export function fetchNutritionPlan(goal?: DietGoal): Promise<{ plan: NutritionPlan }> {
  const suffix = goal ? `?goal=${goal}` : '';

  return request<{ plan: NutritionPlan }>(`/nutrition/plan${suffix}`);
}
