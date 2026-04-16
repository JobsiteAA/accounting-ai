import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Session } from "@supabase/supabase-js";
import { supabase, USE_MOCK } from "@/lib/supabase";
import type { User, UserRole } from "@/types";

// ─── Mock users (used when Supabase not configured) ──────────────────────────
const MOCK_USERS: Record<string, { password: string; user: User }> = {
  "admin@jobsite.com": {
    password: "admin123",
    user: { id: "mock-usr-1", name: "Alex Rivera", email: "admin@jobsite.com", role: "Admin" },
  },
  "accountant@jobsite.com": {
    password: "acct123",
    user: { id: "mock-usr-2", name: "Jordan Chen", email: "accountant@jobsite.com", role: "Accountant" },
  },
  "manager@jobsite.com": {
    password: "mgr123",
    user: { id: "mock-usr-3", name: "Sam Williams", email: "manager@jobsite.com", role: "Manager" },
  },
};

interface AuthStore {
  user: User | null;
  token: string | null;
  session: Session | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  hasRole: (role: UserRole | UserRole[]) => boolean;
  refreshSession: () => Promise<void>;
  _setFromSession: (session: Session | null) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      session: null,
      isAuthenticated: false,
      isLoading: false,

      // ── Login ──────────────────────────────────────────────────────────────
      login: async (email: string, password: string) => {
        set({ isLoading: true });

        // Mock path
        if (USE_MOCK) {
          await new Promise((r) => setTimeout(r, 600));
          const record = MOCK_USERS[email.toLowerCase()];
          if (!record || record.password !== password) {
            set({ isLoading: false });
            return { ok: false, error: "Invalid email or password" };
          }
          set({ user: record.user, token: "mock-token", isAuthenticated: true, isLoading: false });
          return { ok: true };
        }

        // Supabase path
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.session) {
          set({ isLoading: false });
          return { ok: false, error: error?.message ?? "Login failed" };
        }
        return { ok: true };
        // Note: _setFromSession is called by the auth listener set up in App.tsx
      },

      // ── Logout ─────────────────────────────────────────────────────────────
      logout: async () => {
        if (!USE_MOCK) await supabase.auth.signOut();
        set({ user: null, token: null, session: null, isAuthenticated: false });
      },

      // ── Role check ─────────────────────────────────────────────────────────
      hasRole: (role: UserRole | UserRole[]) => {
        const { user } = get();
        if (!user) return false;
        return Array.isArray(role) ? role.includes(user.role) : user.role === role;
      },

      // ── Refresh ────────────────────────────────────────────────────────────
      refreshSession: async () => {
        if (USE_MOCK) return;
        const { data } = await supabase.auth.refreshSession();
        if (data.session) get()._setFromSession(data.session);
      },

      // ── Internal: set state from a Supabase session ─────────────────────────
      _setFromSession: async (session: Session | null) => {
        if (!session) {
          set({ user: null, token: null, session: null, isAuthenticated: false, isLoading: false });
          return;
        }

        // Fetch profile to get name + role
        const { data: profile } = await supabase
          .from("profiles")
          .select("name, email, role, avatar_url")
          .eq("id", session.user.id)
          .single();

        const user: User = {
          id: session.user.id,
          name: profile?.name ?? session.user.email?.split("@")[0] ?? "User",
          email: session.user.email ?? "",
          role: (profile?.role as UserRole) ?? "Manager",
          avatar: profile?.avatar_url ?? undefined,
        };

        set({
          user,
          token: session.access_token,
          session,
          isAuthenticated: true,
          isLoading: false,
        });
      },
    }),
    {
      name: "jobsite-auth",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
