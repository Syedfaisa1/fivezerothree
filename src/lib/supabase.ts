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

// --- Built-in TOTP Authenticator App (Google Authenticator / Authy) MFA ---

export interface TotpFactorSummary {
  id: string;
  friendlyName?: string;
  status: 'verified' | 'unverified';
}

export async function getMfaStatus(): Promise<{
  currentLevel: string | null;
  nextLevel: string | null;
  verifiedFactors: TotpFactorSummary[];
}> {
  if (!supabase) {
    return { currentLevel: null, nextLevel: null, verifiedFactors: [] };
  }
  const [aalRes, factorsRes] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);
  const totp = (factorsRes.data?.totp || []) as TotpFactorSummary[];
  return {
    currentLevel: aalRes.data?.currentLevel || null,
    nextLevel: aalRes.data?.nextLevel || null,
    verifiedFactors: totp.filter((f) => f.status === 'verified'),
  };
}

export async function enrollTotpFactor(friendlyName = 'RoomSplit Authenticator') {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName,
  });
  if (error || !data) return { error: error || new Error('Could not start MFA enrollment') };
  return {
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

export async function verifyTotpCode(factorId: string, code: string) {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  const challenge = await supabase.auth.mfa.challenge({ factorId });
  if (challenge.error || !challenge.data) {
    return { error: challenge.error || new Error('Could not create MFA challenge') };
  }
  return supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.data.id,
    code: code.trim(),
  });
}

export async function unenrollTotpFactor(factorId: string) {
  if (!supabase) return { error: new Error('Supabase is not connected yet.') };
  return supabase.auth.mfa.unenroll({ factorId });
}
