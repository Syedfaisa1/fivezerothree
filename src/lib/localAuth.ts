export interface LocalAccount {
  id: string;
  name: string;
  email: string;
  password: string;
}

const ACCOUNTS_KEY = 'roomsplit-local-accounts-v1';
const SESSION_KEY = 'roomsplit-local-session-v1';

function loadAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as LocalAccount[]) : [];
  } catch {
    return [];
  }
}

function saveAccounts(list: LocalAccount[]) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore
  }
}

export function getLocalSession(): LocalAccount | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as LocalAccount) : null;
  } catch {
    return null;
  }
}

function setLocalSession(account: LocalAccount | null) {
  try {
    if (account) localStorage.setItem(SESSION_KEY, JSON.stringify(account));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function localSignUp(
  name: string,
  email: string,
  password: string
): { user?: LocalAccount; error?: string } {
  const normEmail = email.trim().toLowerCase();
  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === normEmail)) {
    return { error: 'An account with this email already exists. Try signing in.' };
  }
  const user: LocalAccount = {
    id: `local-${Date.now()}`,
    name: name.trim(),
    email: normEmail,
    password,
  };
  saveAccounts([...accounts, user]);
  setLocalSession(user);
  return { user };
}

export function localSignIn(
  email: string,
  password: string
): { user?: LocalAccount; error?: string } {
  const normEmail = email.trim().toLowerCase();
  const accounts = loadAccounts();
  const match = accounts.find((a) => a.email === normEmail);
  if (!match) {
    return { error: 'No account found for this email. Create an account first.' };
  }
  if (match.password !== password) {
    return { error: 'Incorrect password. Try again or reset your password.' };
  }
  setLocalSession(match);
  return { user: match };
}

export function localResetPassword(
  email: string,
  newPassword: string
): { ok: boolean; error?: string } {
  const normEmail = email.trim().toLowerCase();
  const accounts = loadAccounts();
  const idx = accounts.findIndex((a) => a.email === normEmail);
  if (idx === -1) {
    return { ok: false, error: 'No account found with this email.' };
  }
  accounts[idx] = { ...accounts[idx], password: newPassword };
  saveAccounts(accounts);
  const current = getLocalSession();
  if (current && current.email === normEmail) {
    setLocalSession(accounts[idx]);
  }
  return { ok: true };
}

export function localCheckEmailExists(email: string): boolean {
  const normEmail = email.trim().toLowerCase();
  return loadAccounts().some((a) => a.email === normEmail);
}

export function localSignOut() {
  setLocalSession(null);
}
