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

export type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type FoodItem = {
  id: number;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  custom: boolean;
};

export type FoodEntry = {
  id: number;
  meal: MealKey;
  foodId: number | null;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: string;
};

export type DayLog = {
  date: string;
  entries: FoodEntry[];
  totals: { kcal: number; protein: number; carbs: number; fat: number };
  byMeal: Array<{ key: MealKey; label: string; kcal: number; entries: FoodEntry[] }>;
  target: number | null;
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

export function fetchNutritionPlan(goal?: DietGoal): Promise<{ plan: NutritionPlan }> {
  const suffix = goal ? `?goal=${goal}` : '';

  return request<{ plan: NutritionPlan }>(`/nutrition/plan${suffix}`);
}

export function fetchFoods(keyword = ''): Promise<{ foods: FoodItem[] }> {
  const suffix = keyword ? `?q=${encodeURIComponent(keyword)}` : '';

  return request<{ foods: FoodItem[] }>(`/nutrition/foods${suffix}`);
}

export function createCustomFood(input: {
  name: string;
  kcal: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}): Promise<{ food: FoodItem }> {
  return request<{ food: FoodItem }>('/nutrition/foods', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteCustomFood(id: number): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/nutrition/foods/${id}`, { method: 'DELETE' });
}

export function fetchDayLog(date: string, goal?: DietGoal): Promise<{ log: DayLog }> {
  const query = new URLSearchParams({ date });
  if (goal) query.set('goal', goal);

  return request<{ log: DayLog }>(`/nutrition/day?${query.toString()}`);
}

export function fetchRecommendations(
  date: string,
  goal?: DietGoal,
): Promise<{ recommendation: Recommendation }> {
  const query = new URLSearchParams({ date });
  if (goal) query.set('goal', goal);

  return request<{ recommendation: Recommendation }>(
    `/nutrition/recommendations?${query.toString()}`,
  );
}

export function addFoodEntry(input: {
  date: string;
  meal: MealKey;
  foodId: number;
  grams: number;
}): Promise<{ entry: FoodEntry }> {
  return request<{ entry: FoodEntry }>('/nutrition/entries', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateFoodEntry(
  id: number,
  input: { grams?: number; meal?: MealKey },
): Promise<{ entry: FoodEntry }> {
  return request<{ entry: FoodEntry }>(`/nutrition/entries/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteFoodEntry(id: number): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/nutrition/entries/${id}`, { method: 'DELETE' });
}
