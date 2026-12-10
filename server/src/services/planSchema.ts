import { z } from 'zod';

export const planTypes = ['3month', '1month', '1week', '5day', '3day'] as const;
export const planGoals = ['fat_loss', 'muscle_gain', 'shaping', 'strength', 'endurance'] as const;
export const planLevels = ['beginner', 'intermediate'] as const;
export const equipmentAccessLevels = ['none', 'dumbbell', 'gym'] as const;
export const muscleGroups = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio'] as const;

export const planExerciseSchema = z.object({
  name: z.string().min(1),
  targetMuscles: z.array(z.string()),
  sets: z.number().int().min(0),
  reps: z.string().min(1),
  restSec: z.number().int().min(0),
  note: z.string().optional(),
  equipment: z.array(z.string()).optional(),
});

export const planDaySchema = z.object({
  dayIndex: z.number().int().min(1).max(7),
  label: z.string().min(1),
  type: z.enum(['train', 'rest', 'active_recovery']),
  durationMin: z.number().int().min(0),
  exercises: z.array(planExerciseSchema),
});

export const planWeekSchema = z.object({
  weekIndex: z.number().int().min(1),
  focus: z.string().min(1),
  days: z.array(planDaySchema).min(1),
});

export const planContentSchema = z.object({
  summary: z.string().min(1),
  cycleWeeks: z.number().int().min(1),
  frequencyPerWeek: z.number().int().min(1).max(7),
  sessionMinutes: z.number().int().min(10),
  goals: z.array(z.string()).min(1),
  focusMuscles: z.array(z.string()).optional(),
  weeks: z.array(planWeekSchema).min(1),
  progression: z.array(z.string()),
  cautions: z.array(z.string()),
});

export type PlanContent = z.infer<typeof planContentSchema>;
export type PlanWeek = z.infer<typeof planWeekSchema>;
export type PlanDay = z.infer<typeof planDaySchema>;
export type PlanExercise = z.infer<typeof planExerciseSchema>;

export type PlanType = (typeof planTypes)[number];
export type PlanGoal = (typeof planGoals)[number];
export type PlanLevel = (typeof planLevels)[number];
export type EquipmentAccess = (typeof equipmentAccessLevels)[number];
export type MuscleGroup = (typeof muscleGroups)[number];

export type PlanInput = {
  type: PlanType;
  goal: PlanGoal;
  level: PlanLevel;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: EquipmentAccess;
  injuries?: string;
  focusMuscles?: MuscleGroup[];
};

export type BuiltPlan = {
  type: PlanType;
  title: string;
  goal: PlanGoal;
  level: PlanLevel;
  source: 'builtin' | 'ai';
  content: PlanContent;
};
