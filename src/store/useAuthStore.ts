import { create } from "zustand";
import { useCartStore } from "@/store/useCartStore";

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role?: "admin" | "customer";
}

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (
    fullName: string,
    email: string,
    phone: string,
    password: string,
    confirmPassword?: string
  ) => Promise<{ requiresLogin?: boolean; email?: string }>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to log in");
      }

      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      await useCartStore.getState().mergeGuestCart();
    } catch (err: any) {
      set({ isLoading: false });
      throw err;
    }
  },

  signup: async (
    fullName: string,
    email: string,
    phone: string,
    password: string,
    confirmPassword?: string
  ) => {
    set({ isLoading: true });
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          confirmPassword: confirmPassword ?? password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to sign up");
      }

      if (data.requiresLogin) {
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
        return { requiresLogin: true, email: data.email || email };
      }

      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      await useCartStore.getState().mergeGuestCart();
      return {};
    } catch (err: any) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } catch {
      // Ignore network errors on logout
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      useCartStore.getState().resetToGuestCart();
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.user) {
          set({
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
          });
          await useCartStore.getState().mergeGuestCart();
          return;
        }
      }

      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      useCartStore.getState().resetToGuestCart();
    } catch {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      useCartStore.getState().resetToGuestCart();
    }
  },
}));
