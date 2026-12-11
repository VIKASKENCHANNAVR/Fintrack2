import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '../config/env';
import { supabase } from '../lib/supabase';
import { UserProfile } from '../types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    organization?: string;
    phone?: string;
  }) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function buildFallbackProfile(user: User): UserProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    fullName:
      (typeof meta.full_name === 'string' && meta.full_name) ||
      user.email?.split('@')[0] ||
      'FinTrack Administrator',
    email: user.email ?? '',
    phone: typeof meta.phone === 'string' ? meta.phone : '',
    role: typeof meta.role === 'string' ? meta.role : 'Administrator',
    organization:
      typeof meta.organization === 'string' && meta.organization
        ? meta.organization
        : 'FinTrack Financial Desk',
    location: typeof meta.location === 'string' ? meta.location : '',
    avatarUrl:
      typeof meta.avatar_url === 'string' && meta.avatar_url
        ? meta.avatar_url
        : '/src/assets/images/indian_director_avatar_1797005551221.jpg',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const fetchProfileForUser = useCallback(async (authUser: User | null) => {
    if (!authUser || !supabase) {
      setProfile(null);
      return;
    }
    const fallback = buildFallbackProfile(authUser);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error || !data) {
        setProfile(fallback);
        return;
      }

      const row = data as Record<string, unknown>;
      setProfile({
        fullName:
          (typeof row.full_name === 'string' && row.full_name) ||
          (typeof row.name === 'string' && row.name) ||
          fallback.fullName,
        email: (typeof row.email === 'string' && row.email) || fallback.email,
        phone: (typeof row.phone === 'string' && row.phone) || fallback.phone,
        role: (typeof row.role === 'string' && row.role) || fallback.role,
        organization:
          (typeof row.organization === 'string' && row.organization) ||
          (typeof row.business_name === 'string' && row.business_name) ||
          fallback.organization,
        location: (typeof row.location === 'string' && row.location) || fallback.location,
        avatarUrl: (typeof row.avatar_url === 'string' && row.avatar_url) || fallback.avatarUrl,
      });
    } catch {
      setProfile(fallback);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        await fetchProfileForUser(currentSession?.user ?? null);
        if (mounted) setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      void fetchProfileForUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfileForUser]);

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are not configured.',
      };
    }
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        console.error('[Supabase Auth signIn error]', {
          message: error.message,
          status: error.status,
          name: error.name,
          error,
        });
        return { ok: false, error: error.message };
      }
      setSession(data.session);
      setUser(data.user);
      await fetchProfileForUser(data.user);
      return { ok: true };
    } catch (err) {
      const authErr = err as { message?: string; status?: number; name?: string };
      console.error('[Supabase Auth signIn exception]', {
        message: authErr?.message ?? String(err),
        status: authErr?.status,
        name: authErr?.name,
        error: err,
      });
      return {
        ok: false,
        error: authErr?.message ?? 'Unexpected error while signing in.',
      };
    }
  };

  const signUp = async (params: {
    email: string;
    password: string;
    fullName: string;
    organization?: string;
    phone?: string;
  }) => {
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are not configured.',
      };
    }
    try {
      const { data, error } = await supabase.auth.signUp({
        email: params.email.trim(),
        password: params.password,
        options: {
          data: {
            full_name: params.fullName.trim(),
            organization: params.organization?.trim() || 'FinTrack Financial Desk',
            phone: params.phone?.trim() || '',
            role: 'Administrator',
          },
        },
      });
      if (error) {
        console.error('[Supabase Auth signUp error]', {
          message: error.message,
          status: error.status,
          name: error.name,
          error,
        });
        return { ok: false, error: error.message };
      }
      if (data.session && data.user) {
        setSession(data.session);
        setUser(data.user);
        // Upsert profile row if allowed by RLS; ignore safely if a DB trigger already handles it
        await supabase
          .from('profiles')
          .upsert(
            {
              id: data.user.id,
              full_name: params.fullName.trim(),
              email: params.email.trim(),
              phone: params.phone?.trim() || null,
              organization: params.organization?.trim() || 'FinTrack Financial Desk',
            },
            { onConflict: 'id' }
          )
          .then(() => undefined, () => undefined);
        await fetchProfileForUser(data.user);
        return { ok: true, needsEmailConfirmation: false };
      }
      return { ok: true, needsEmailConfirmation: true };
    } catch (err) {
      const authErr = err as { message?: string; status?: number; name?: string };
      console.error('[Supabase Auth signUp exception]', {
        message: authErr?.message ?? String(err),
        status: authErr?.status,
        name: authErr?.name,
        error: err,
      });
      return {
        ok: false,
        error: authErr?.message ?? 'Unexpected error while creating account.',
      };
    }
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    await fetchProfileForUser(user);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        isConfigured: isSupabaseConfigured,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
