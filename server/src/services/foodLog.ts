import { db } from '../db/index.js';
import { AppError } from '../lib/errors.js';
import { buildNutritionPlan, type DietGoal } from './nutrition.js';

export const mealKeys = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type MealKey = (typeof mealKeys)[number];

export const mealLabels: Record<MealKey, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
};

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

type FoodRow = {
  id: number;
  user_id: number | null;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

type EntryRow = {
  id: number;
  meal: string;
  food_id: number | null;
  food_name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  created_at: string;
};

const round1 = (value: number): number => Math.round(value * 10) / 10;

function toFoodItem(row: FoodRow): FoodItem {
  return {
    id: row.id,
    name: row.name,
    kcal: row.kcal,
    protein: row.protein,
    carbs: row.carbs,
    fat: row.fat,
    custom: row.user_id !== null,
  };
}

function toEntry(row: EntryRow): FoodEntry {
  return {
    id: row.id,
    meal: row.meal as MealKey,
    foodId: row.food_id,
    name: row.food_name,
    grams: row.grams,
    kcal: row.kcal,
    protein: row.protein,
    carbs: row.carbs,
    fat: row.fat,
    createdAt: row.created_at,
  };
}

export function listFoods(userId: number, keyword = ''): FoodItem[] {
  const like = `%${keyword}%`;
  const rows = db
    .prepare(
      `SELECT id, user_id, name, kcal, protein, carbs, fat
       FROM foods
       WHERE (user_id IS NULL OR user_id = ?) AND (? = '' OR name LIKE ?)
       ORDER BY (user_id IS NOT NULL), name
       LIMIT 60`,
    )
    .all(userId, keyword, like) as FoodRow[];

  return rows.map(toFoodItem);
}

export function createCustomFood(
  userId: number,
  input: { name: string; kcal: number; protein: number; carbs: number; fat: number },
): FoodItem {
  const exists = db
    .prepare('SELECT id FROM foods WHERE user_id = ? AND name = ?')
    .get(userId, input.name);

  if (exists) {
    throw new AppError(409, 'VALIDATION_ERROR', '你的食物库里已有同名食物');
  }

  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO foods (user_id, name, kcal, protein, carbs, fat, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(userId, input.name, input.kcal, input.protein, input.carbs, input.fat, now);

  return {
    id: Number(info.lastInsertRowid),
    name: input.name,
    kcal: input.kcal,
    protein: input.protein,
    carbs: input.carbs,
    fat: input.fat,
    custom: true,
  };
}

export function deleteCustomFood(userId: number, foodId: number): void {
  const info = db.prepare('DELETE FROM foods WHERE id = ? AND user_id = ?').run(foodId, userId);

  if (info.changes === 0) {
    throw new AppError(404, 'NOT_FOUND', '食物不存在或不可删除');
  }
}

function findFood(userId: number, foodId: number): FoodRow | undefined {
  return db
    .prepare(
      `SELECT id, user_id, name, kcal, protein, carbs, fat
       FROM foods WHERE id = ? AND (user_id IS NULL OR user_id = ?)`,
    )
    .get(foodId, userId) as FoodRow | undefined;
}

export function addEntry(
  userId: number,
  input: { date: string; meal: MealKey; foodId: number; grams: number },
): FoodEntry {
  const food = findFood(userId, input.foodId);

  if (!food) {
    throw new AppError(404, 'NOT_FOUND', '食物不存在，请重新选择');
  }

  const factor = input.grams / 100;
  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO food_entries
         (user_id, log_date, meal, food_id, food_name, grams, kcal, protein, carbs, fat, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      input.date,
      input.meal,
      food.id,
      food.name,
      round1(input.grams),
      round1(food.kcal * factor),
      round1(food.protein * factor),
      round1(food.carbs * factor),
      round1(food.fat * factor),
      now,
    );

  const row = db
    .prepare('SELECT * FROM food_entries WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as EntryRow;

  return toEntry(row);
}

export function updateEntry(
  userId: number,
  entryId: number,
  input: { grams?: number; meal?: MealKey },
): FoodEntry {
  const row = db
    .prepare('SELECT * FROM food_entries WHERE id = ? AND user_id = ?')
    .get(entryId, userId) as EntryRow | undefined;

  if (!row) {
    throw new AppError(404, 'NOT_FOUND', '记录不存在或已删除');
  }

  const grams = input.grams ?? row.grams;
  const ratio = row.grams > 0 ? grams / row.grams : 0;

  db.prepare(
    `UPDATE food_entries
     SET meal = ?, grams = ?, kcal = ?, protein = ?, carbs = ?, fat = ?
     WHERE id = ? AND user_id = ?`,
  ).run(
    input.meal ?? row.meal,
    round1(grams),
    round1(row.kcal * ratio),
    round1(row.protein * ratio),
    round1(row.carbs * ratio),
    round1(row.fat * ratio),
    entryId,
    userId,
  );

  const updated = db.prepare('SELECT * FROM food_entries WHERE id = ?').get(entryId) as EntryRow;

  return toEntry(updated);
}

export function deleteEntry(userId: number, entryId: number): void {
  const info = db
    .prepare('DELETE FROM food_entries WHERE id = ? AND user_id = ?')
    .run(entryId, userId);

  if (info.changes === 0) {
    throw new AppError(404, 'NOT_FOUND', '记录不存在或已删除');
  }
}

function resolveTarget(userId: number, goal?: DietGoal): number | null {
  try {
    return buildNutritionPlan(userId, goal).targetCalories;
  } catch {
    return null;
  }
}

export function getDayLog(userId: number, date: string, goal?: DietGoal): DayLog {
  const rows = db
    .prepare(
      `SELECT * FROM food_entries
       WHERE user_id = ? AND log_date = ?
       ORDER BY id ASC`,
    )
    .all(userId, date) as EntryRow[];

  const entries = rows.map(toEntry);
  const totals = entries.reduce(
    (sum, entry) => ({
      kcal: sum.kcal + entry.kcal,
      protein: sum.protein + entry.protein,
      carbs: sum.carbs + entry.carbs,
      fat: sum.fat + entry.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );

  return {
    date,
    entries,
    totals: {
      kcal: round1(totals.kcal),
      protein: round1(totals.protein),
      carbs: round1(totals.carbs),
      fat: round1(totals.fat),
    },
    byMeal: mealKeys.map((key) => {
      const mealEntries = entries.filter((entry) => entry.meal === key);

      return {
        key,
        label: mealLabels[key],
        kcal: round1(mealEntries.reduce((sum, entry) => sum + entry.kcal, 0)),
        entries: mealEntries,
      };
    }),
    target: resolveTarget(userId, goal),
  };
}
