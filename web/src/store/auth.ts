import { create } from 'zustand';
import { fetchMe, loginRequest, logoutRequest, registerRequest, type PublicUser } from '../api/auth';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

type AuthState = {
  user: PublicUser | null;
  status: AuthStatus;
  bootstrap: () => Promise<void>;
  login: (nickname: string, password: string) => Promise<void>;
  register: (nickname: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: 'loading',

  bootstrap: async () => {
    try {
      const { user } = await fetchMe();
      set({ user, status: 'authenticated' });
    } catch {
      set({ user: null, status: 'anonymous' });
    }
  },

  login: async (nickname, password) => {
    const { user } = await loginRequest(nickname, password);
    set({ user, status: 'authenticated' });
  },

  register: async (nickname, password) => {
    const { user } = await registerRequest(nickname, password);
    set({ user, status: 'authenticated' });
  },

  logout: async () => {
    try {
      await logoutRequest();
    } finally {
      set({ user: null, status: 'anonymous' });
    }
  },
}));
