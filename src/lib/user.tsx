import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { supabase } from './supabase';
import type { House, Profile } from './types';

interface UserContextValue {
  profile: Profile | null;
  houses: House[];
  loading: boolean;
  // true when a signed-in auth session exists but no student profile is linked yet
  needsProfile: boolean;
  createProfile: (username: string) => Promise<{ error?: string }>;
  leave: () => void;
  refresh: () => Promise<void>;
}

const UserContext = createContext<UserContextValue | null>(null);

async function loadProfile(authUserId: string): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('*, houses(*)')
    .eq('auth_user_id', authUserId)
    .maybeSingle();
  return (data as Profile) ?? null;
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [houses, setHouses] = useState<House[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);

  const loadHouses = useCallback(async () => {
    const { data } = await supabase.from('houses').select('*').order('name');
    if (data) setHouses(data);
  }, []);

  useEffect(() => {
    loadHouses();

    supabase.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (session?.user) {
          setSessionUserId(session.user.id);
          const p = await loadProfile(session.user.id);
          setProfile(p);
        }
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      (async () => {
        if (session?.user) {
          setSessionUserId(session.user.id);
          const p = await loadProfile(session.user.id);
          setProfile(p);
        } else if (event === 'SIGNED_OUT') {
          setSessionUserId(null);
          setProfile(null);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, [loadHouses]);

  // Creates the student profile linked to the signed-in auth account.
  const createProfile = async (username: string): Promise<{ error?: string }> => {
    if (!sessionUserId) return { error: 'You must be signed in first.' };
    const name = username.trim();
    if (name.length < 2 || name.length > 20) {
      return { error: 'Username must be 2-20 characters.' };
    }
    const { data: created, error: createError } = await supabase
      .from('profiles')
      .insert({ username: name, auth_user_id: sessionUserId })
      .select('*, houses(*)')
      .single();
    if (createError) {
      if (createError.code === '23505') return { error: 'That name is already taken.' };
      return { error: 'Could not create your profile. Try again.' };
    }
    setProfile(created as Profile);
    return {};
  };

  const leave = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSessionUserId(null);
  };

  const refresh = useCallback(async () => {
    if (!sessionUserId) return;
    const p = await loadProfile(sessionUserId);
    if (p) setProfile(p);
  }, [sessionUserId]);

  return (
    <UserContext.Provider
      value={{ profile, houses, loading, needsProfile: !!sessionUserId && !profile, createProfile, leave, refresh }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (ctx) return ctx;
  throw new Error('useUser must be used within UserProvider');
}
