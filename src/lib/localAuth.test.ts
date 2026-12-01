import { beforeEach, describe, expect, it } from 'vitest';
import {
  getLocalSession,
  localCheckEmailExists,
  localResetPassword,
  localSignIn,
  localSignOut,
  localSignUp,
} from './localAuth';

function installMemoryStorage() {
  const store: Record<string, string> = {};
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return Object.keys(store).length;
    },
    clear() {
      for (const k of Object.keys(store)) delete store[k];
    },
    getItem(k: string) {
      return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
    },
    key(i: number) {
      return Object.keys(store)[i] ?? null;
    },
    removeItem(k: string) {
      delete store[k];
    },
    setItem(k: string, v: string) {
      store[k] = String(v);
    },
  };
}

describe('localAuth lifecycle (signup, logout, reset password, login)', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('registers a user, logs out, rejects wrong password, resets password, and logs back in', () => {
    const signup = localSignUp('Faisal', 'Faisal@Test.com', 'secret123');
    expect(signup.error).toBeUndefined();
    expect(signup.user?.email).toBe('faisal@test.com');
    expect(getLocalSession()?.name).toBe('Faisal');

    const dup = localSignUp('Faisal', 'faisal@test.com', 'another123');
    expect(dup.error).toBeTruthy();

    localSignOut();
    expect(getLocalSession()).toBeNull();

    const badLogin = localSignIn('faisal@test.com', 'wrongpw');
    expect(badLogin.error).toBeTruthy();
    expect(getLocalSession()).toBeNull();

    expect(localCheckEmailExists('faisal@test.com')).toBe(true);
    const reset = localResetPassword('faisal@test.com', 'newpass123');
    expect(reset.ok).toBe(true);

    const goodLogin = localSignIn('faisal@test.com', 'newpass123');
    expect(goodLogin.error).toBeUndefined();
    expect(getLocalSession()?.email).toBe('faisal@test.com');
  });
});
