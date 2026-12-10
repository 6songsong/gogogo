export type PublicUser = {
  id: number;
  nickname: string;
  avatar: string | null;
  role: string;
  memberLevel: string;
  createdAt: string;
};

export type PublicUserRow = {
  id: number;
  nickname: string;
  avatar: string | null;
  role: string;
  member_level: string;
  created_at: string;
};

export type Profile = {
  gender: string | null;
  age: number | null;
  heightCm: number | null;
  goal: string | null;
  level: string | null;
  daysPerWeek: number | null;
  equipment: string | null;
  sessionMinutes: number | null;
  injuries: string | null;
  updatedAt: string | null;
};

export type ProfileRow = {
  user_id: number;
  gender: string | null;
  age: number | null;
  height_cm: number | null;
  goal: string | null;
  level: string | null;
  days_per_week: number | null;
  equipment: string | null;
  session_min: number | null;
  injuries: string | null;
  updated_at: string;
};

export function toPublicUser(row: PublicUserRow): PublicUser {
  return {
    id: row.id,
    nickname: row.nickname,
    avatar: row.avatar,
    role: row.role,
    memberLevel: row.member_level ?? 'free',
    createdAt: row.created_at,
  };
}
