import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, UserRole } from '../types';
import { supabase } from '../lib/supabase';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (partial: Partial<User>) => void;
  initSupabaseAuth: () => () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoggedIn: false,

      login: (user, token) => set({ user, token, isLoggedIn: true }),

      logout: () => {
        supabase.auth.signOut();
        set({ user: null, token: null, isLoggedIn: false });
      },

      updateUser: (partial) => {
        const current = get().user;
        if (current) set({ user: { ...current, ...partial } });
      },

      initSupabaseAuth: () => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (session?.user) {
            const { data: profile } = await supabase
              .from('users')
              .select('first_name, last_name, phone, avatar_url, is_verified')
              .eq('id', session.user.id)
              .single();

            const rawPhone = profile?.phone ?? session.user.phone ?? '';
            const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ')
              || (session.user.user_metadata?.full_name as string | undefined)
              || '';
            const user: User = {
              id: session.user.id,
              name: fullName || session.user.phone || 'User',
              phone: rawPhone.replace(/^\+91/, ''),
              role: 'consumer' as UserRole,
              avatar: profile?.avatar_url ?? undefined,
              verificationBadge: profile?.is_verified ?? false,
            };
            set({ user, token: session.access_token, isLoggedIn: true });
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
    },
  ),
);
