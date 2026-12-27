import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, UserRole } from '../types';
import { stopPush } from '../lib/push';
import { supabase } from '../lib/supabase';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (partial: Partial<User>) => void;
  /** roles picked on the signup screen, applied once the account signs in */
  pendingRoles: UserRole[] | null;
  setPendingRoles: (roles: UserRole[] | null) => void;
  /** people can be several things at once (farmer + buyer…); saved to their account */
  setRoles: (roles: UserRole[]) => Promise<void>;
  initSupabaseAuth: () => () => void;
}

export const ALL_ROLES: UserRole[] = ['farmer', 'consumer', 'volunteer', 'explorer'];
const valid = (list: unknown): UserRole[] =>
  Array.isArray(list) ? ALL_ROLES.filter(r => list.includes(r)) : [];

/** Roles saved on the account (`roles`, or the older single `role`), else what was picked at signup. */
const rolesFrom = (meta: Record<string, unknown> | undefined, pending: UserRole[] | null): UserRole[] => {
  const saved = valid(meta?.roles);
  if (saved.length) return saved;
  const single = valid([meta?.role]);
  if (single.length) return single;
  return pending?.length ? pending : ['consumer'];
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoggedIn: false,

      login: (user, token) => set({ user, token, isLoggedIn: true }),

      logout: () => {
        // Stop push to this phone first: removing the token needs the session.
        stopPush().finally(() => supabase.auth.signOut());
        set({ user: null, token: null, isLoggedIn: false });
      },

      updateUser: (partial) => {
        const current = get().user;
        if (current) set({ user: { ...current, ...partial } });
      },

      pendingRoles: null,
      setPendingRoles: (roles) => set({ pendingRoles: roles }),

      setRoles: async (roles) => {
        const clean = valid(roles);
        if (!clean.length) return;
        const current = get().user;
        if (current) set({ user: { ...current, role: clean[0], roles: clean } });
        const { error } = await supabase.auth.updateUser({ data: { roles: clean, role: clean[0] } });
        if (error) throw error;
      },

      initSupabaseAuth: () => {
        // The callback must stay synchronous: awaiting another Supabase call inside it
        // deadlocks the client's auth lock, so every later query hangs. Defer the profile fetch.
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
          if (session?.user) {
            const authUser = session.user;
            const current = get().user;
            const pending = get().pendingRoles;
            const savedRoles = valid(authUser.user_metadata?.roles);
            const roles = pending?.length && !savedRoles.length ? pending : rolesFrom(authUser.user_metadata, pending);
            const role = roles[0];
            if (pending?.length && !savedRoles.length) {
              // Remember the roles chosen at signup on the account itself.
              setTimeout(() => { supabase.auth.updateUser({ data: { roles: pending, role: pending[0] } }).catch(() => {}); }, 0);
            }
            if (pending) set({ pendingRoles: null });
            set({
              token: session.access_token,
              isLoggedIn: true,
              user: current?.id === authUser.id ? { ...current, role, roles } : {
                id: authUser.id,
                name: (authUser.user_metadata?.full_name as string) || authUser.email || authUser.phone || 'User',
                phone: (authUser.phone ?? '').replace(/^\+91/, ''),
                email: authUser.email,
                role,
                roles,
              },
            });

            setTimeout(async () => {
              // The cached session can hold stale metadata (e.g. roles changed on another
              // device), so read the account fresh from the server.
              const [{ data: fresh }, { data: profile }] = await Promise.all([
                supabase.auth.getUser(),
                supabase.from('users').select('first_name, last_name, phone, avatar_url, is_verified').eq('id', authUser.id).single(),
              ]);
              if (get().user?.id !== authUser.id) return;
              const freshRoles = fresh.user && !get().pendingRoles ? rolesFrom(fresh.user.user_metadata, null) : get().user?.roles ?? roles;
              if (!profile) {
                const cur = get().user;
                if (cur) set({ user: { ...cur, role: freshRoles[0], roles: freshRoles } });
                return;
              }
              const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ');
              const user: User = {
                id: authUser.id,
                name: fullName || authUser.email || authUser.phone || 'User',
                phone: (profile.phone ?? authUser.phone ?? '').replace(/^\+91/, ''),
                email: authUser.email,
                role: freshRoles[0],
                roles: freshRoles,
                avatar: profile.avatar_url ?? undefined,
                verificationBadge: profile.is_verified ?? false,
              };
              set({ user });
            }, 0);
          } else if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
            if (!session) set({ user: null, token: null, isLoggedIn: false });
          }
        });
        return () => subscription.unsubscribe();
      },
    }),
    {
      name: 'bhumata-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ user: s.user, token: s.token, isLoggedIn: s.isLoggedIn, pendingRoles: s.pendingRoles }),
    },
  ),
);
