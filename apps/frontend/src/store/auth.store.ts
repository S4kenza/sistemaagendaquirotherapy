// Auth store
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserMe, UserRole } from "../types/api.types";

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserMe | null;

  isHydrating: boolean;

  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: UserMe | null) => void;
  logout: () => void;

  getRole: () => UserRole | null;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isHydrating: false,

      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setUser: (user) => set({ user }),

      logout: () => set({ accessToken: null, refreshToken: null, user: null }),

      getRole: () => get().user?.role ?? null,
    }),
    {
      name: "agenda-auth",
      partialize: (s) => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
        user: s.user,
      }),
    }
  )
);