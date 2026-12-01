import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY
) as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    })
  : null;

export async function signInWithPassword(email: string, password: string) {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithPassword(name: string, email: string, password: string) {
  if (!supabase) return { data: null, error: new Error('Supabase is not connected yet.') };
  return supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: window.location.origin,
    },
  });
}

export async function sendPasswordResetEmail(email: string) {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
}

export async function updateUserPassword(newPassword: string) {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  return supabase.auth.updateUser({ password: newPassword });
}

export async function signInWithGoogle() {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  });
}

export async function signInWithMagicLink(email: string) {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  return supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  });
}

export async function signOutUser() {
  if (!supabase) return;
  await supabase.auth.signOut();
}
