import { create } from "zustand";
import { supabase } from "~/lib/supabase";
import type { AppRole, UserRow } from "~/types/db";

interface AuthState {
  userId: string | null;
  profile: UserRow | null;
  roles: AppRole[];
  activeRole: AppRole;
  loading: boolean;
  hydrate: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setActiveRole: (r: AppRole) => void;
  signOut: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  userId: null,
  profile: null,
  roles: [],
  activeRole: "renter",
  loading: true,

  hydrate: async () => {
    set({ loading: true });
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user?.id ?? null;
    if (!userId) {
      set({ userId: null, profile: null, roles: [], loading: false });
      return;
    }
    await get().refreshProfile();
    set({ userId, loading: false });
  },

  refreshProfile: async () => {
    const { data: sess } = await supabase.auth.getSession();
    const userId = sess.session?.user?.id ?? null;
    if (!userId) {
      set({ userId: null, profile: null, roles: [] });
      return;
    }
    const [{ data: profile }, { data: roleRows }] = await Promise.all([
      supabase.from("users").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    const roles = (roleRows ?? []).map((r: { role: AppRole }) => r.role);
    if (profile?.is_admin && !roles.includes("admin")) roles.push("admin");
    const activeRole: AppRole =
      (profile?.primary_role as AppRole | undefined) ?? roles[0] ?? "renter";
    set({
      userId,
      profile: profile ?? null,
      roles,
      activeRole,
    });
  },

  setActiveRole: (r) => set({ activeRole: r }),

  signOut: async () => {
    await supabase.auth.signOut();
    set({ userId: null, profile: null, roles: [], activeRole: "renter" });
  },
}));

supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user?.id) {
    useAuth.getState().refreshProfile();
  } else {
    useAuth.setState({ userId: null, profile: null, roles: [] });
  }
});
