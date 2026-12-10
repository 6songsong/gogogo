import { request } from './client';

export type PlanType = '3month' | '1month' | '1week' | '5day' | '3day';
export type PlanGoal = 'fat_loss' | 'muscle_gain' | 'shaping' | 'strength' | 'endurance';
export type PlanLevel = 'beginner' | 'intermediate';
export type EquipmentAccess = 'none' | 'dumbbell' | 'gym';
export type PlanSource = 'builtin' | 'ai';

export type PlanExercise = {
  name: string;
  targetMuscles: string[];
  sets: number;
  reps: string;
  restSec: number;
  note?: string;
  equipment?: string[];
};

export type PlanDay = {
  dayIndex: number;
  label: string;
  type: 'train' | 'rest' | 'active_recovery';
  durationMin: number;
  exercises: PlanExercise[];
};

export type PlanWeek = {
  weekIndex: number;
  focus: string;
  days: PlanDay[];
};

export type PlanContent = {
  summary: string;
  cycleWeeks: number;
  frequencyPerWeek: number;
  sessionMinutes: number;
  goals: string[];
  focusMuscles?: string[];
  weeks: PlanWeek[];
  progression: string[];
  cautions: string[];
};

export type BuiltPlan = {
  type: PlanType;
  title: string;
  goal: PlanGoal;
  level: PlanLevel;
  source: PlanSource;
  content: PlanContent;
};

export type PlanSummary = {
  id: number;
  type: PlanType;
  title: string;
  goal: string;
  level: string;
  source: PlanSource;
  summary: string;
  cycleWeeks: number;
  frequencyPerWeek: number;
  shareToken: string | null;
  createdAt: string;
};

export type StoredPlan = PlanSummary & { content: PlanContent };

export type ActivePlan = {
  plan: PlanSummary;
  weekIndex: number;
  weekFocus: string;
  day: PlanDay | null;
};

export type PlanInput = {
  type: PlanType;
  goal: PlanGoal;
  level: PlanLevel;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: EquipmentAccess;
  injuries?: string;
  focusMuscles?: string[];
};

export function fetchPlans(): Promise<{ plans: PlanSummary[] }> {
  return request<{ plans: PlanSummary[] }>('/plans');
}

export function fetchPlan(id: number): Promise<{ plan: StoredPlan }> {
  return request<{ plan: StoredPlan }>(`/plans/${id}`);
}

export function fetchActivePlan(): Promise<{ active: ActivePlan | null }> {
  return request<{ active: ActivePlan | null }>('/plans/active');
}

export function matchPlan(input: PlanInput): Promise<{ plan: BuiltPlan }> {
  return request<{ plan: BuiltPlan }>('/plans/match', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export type GeneratedPlan = {
  plan: BuiltPlan;
  billing?: { usedPlatform: boolean; cost: number };
};

export function generatePlan(input: PlanInput): Promise<GeneratedPlan> {
  return request<GeneratedPlan>('/plans/generate', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function savePlan(plan: BuiltPlan): Promise<{ plan: StoredPlan }> {
  return request<{ plan: StoredPlan }>('/plans', {
    method: 'POST',
    body: JSON.stringify(plan),
  });
}

export function deletePlan(id: number): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/plans/${id}`, { method: 'DELETE' });
}

export function sharePlan(id: number): Promise<{ shareToken: string }> {
  return request<{ shareToken: string }>(`/plans/${id}/share`, { method: 'POST' });
}

export function unsharePlan(id: number): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/plans/${id}/share`, { method: 'DELETE' });
}

export function fetchSharedPlan(token: string): Promise<{ plan: StoredPlan; authorNickname: string }> {
  return request<{ plan: StoredPlan; authorNickname: string }>(`/share/plans/${encodeURIComponent(token)}`);
}
