import { request } from './client';

export type PublicUser = {
  id: number;
  nickname: string;
  avatar: string | null;
  role: string;
  memberLevel: string;
  createdAt: string;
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

export type MemberRoom = { id: number; slug: string; name: string };

export type MeResponse = {
  user: PublicUser;
  profile: Profile | null;
  memberRooms: MemberRoom[];
};

export function fetchMe(): Promise<MeResponse> {
  return request<MeResponse>('/auth/me');
}

export function loginRequest(nickname: string, password: string): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nickname, password }),
  });
}

export function registerRequest(nickname: string, password: string): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ nickname, password }),
  });
}

export function logoutRequest(): Promise<{ success: boolean }> {
  return request<{ success: boolean }>('/auth/logout', { method: 'POST' });
}

export function changePasswordRequest(
  currentPassword: string,
  newPassword: string,
): Promise<{ success: boolean }> {
  return request<{ success: boolean }>('/auth/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function fetchProfile(): Promise<{ profile: Profile | null }> {
  return request<{ profile: Profile | null }>('/profile');
}

export type ProfileUpdate = {
  gender?: 'male' | 'female' | 'other' | null;
  age?: number | null;
  heightCm?: number | null;
  goal?: 'fat_loss' | 'muscle_gain' | 'shaping' | 'strength' | 'endurance' | null;
  level?: 'beginner' | 'intermediate' | null;
  daysPerWeek?: number | null;
  equipment?: 'none' | 'dumbbell' | 'gym' | null;
  sessionMinutes?: number | null;
  injuries?: string | null;
};

export function updateProfile(input: ProfileUpdate): Promise<{ profile: Profile }> {
  return request<{ profile: Profile }>('/profile', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
