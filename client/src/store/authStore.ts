import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setClientAccessToken } from '../api/client';
import { logout as apiLogout } from '../api/auth';
import type { User } from '../types';

interface AuthState {
  // user được persist (localStorage) để hiển thị UI ngay khi mở lại tab
  // accessToken KHÔNG persist — lấy lại qua /auth/refresh khi load app
  user: User | null;
  accessToken: string | null;

  setAuth: (user: User, accessToken: string) => void;
  setAccessToken: (token: string) => void;
  logout: () => Promise<void>;
  isLoggedIn: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,

      setAuth: (user, accessToken) => {
        setClientAccessToken(accessToken);
        set({ user, accessToken });
      },

      setAccessToken: (token) => {
        setClientAccessToken(token);
        set({ accessToken: token });
      },

      logout: async () => {
        await apiLogout().catch(() => {});
        setClientAccessToken(null);
        set({ user: null, accessToken: null });
      },

      isLoggedIn: () => !!get().user,
    }),
    {
      name: 'vr-auth',
      // Chỉ persist user, không persist accessToken
      partialize: (state) => ({ user: state.user }),
    }
  )
);

// Lắng nghe event khi refresh token hết hạn hoàn toàn
if (typeof window !== 'undefined') {
  window.addEventListener('auth:expired', () => {
    setClientAccessToken(null);
    useAuthStore.setState({ user: null, accessToken: null });
  });
}
