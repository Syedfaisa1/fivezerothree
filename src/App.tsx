import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, Moon, Smartphone, Sun, WifiOff } from 'lucide-react';
import {
  createBlankState,
  createMemberObject,
  generateInviteCode,
  getTodayIso,
} from './data/defaults';
import { getLocalSession, LocalAccount, localSignOut } from './lib/localAuth';
import { enqueueOfflineAction, flushOfflineQueue, getOfflineQueue } from './lib/offlineQueue';
import {
  addMemberInSupabase,
  claimMemberByTokenInSupabase,
  createRoomInSupabase,
  fetchRoomStateFromSupabase,
  findMyRoomId,
  joinRoomInSupabase,
  logActivityInSupabase,
  regenerateMemberClaimInSupabase,
  removeMemberInSupabase,
  setMonthStatusInSupabase,
  softDeleteExpenseInSupabase,
  syncMealsInSupabase,
  togglePaymentInSupabase,
  deleteMyAccountInSupabase,
  updateMemberInSupabase,
  updateRoomConfigInSupabase,
  upsertExpenseInSupabase,
} from './lib/roomSync';
import { getMfaStatus, isSupabaseConfigured, signOutUser, supabase } from './lib/supabase';
import { notifyRoomPush } from './lib/pushNotifications';
import {
  AppSettings,
  CategoryId,
  DayKey,
  Expense,
  MealSlotKey,
  Member,
  MemberId,
  RoomSplitState,
  ScreenId,
} from './types';
import { computeEffectiveMeals, computeMonthMetrics } from './utils/calculations';
import { formatMoney, formatMonthLabel, shiftMonthKey } from './utils/format';
import { AddExpenseSheet } from './components/AddExpenseSheet';
import { AuthView } from './components/AuthPages';
import { AuthRoomGate } from './components/AuthRoomGate';
import { BottomTabBar } from './components/BottomTabBar';
import { DesktopSidebar } from './components/DesktopSidebar';
import { BeforeInstallPromptEvent, InstallGuideSheet } from './components/InstallGuideSheet';
import { DownloadAppPage } from './components/DownloadAppPage';
import { LandingPage } from './components/LandingPage';
import { MfaGateScreen } from './components/MfaGateScreen';
import { OnboardingCarousel } from './components/OnboardingCarousel';
import { ProfileSidebar } from './components/ProfileSidebar';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';
import { QrInviteLanding } from './components/QrInviteLanding';
import { RoomSetupScreen } from './components/RoomSetupScreen';
import { ShowcaseGallery } from './components/ShowcaseGallery';
import { Snackbar } from './components/Snackbar';
import { SplashLoadingScreen } from './components/SplashLoadingScreen';
import { SwipeTabPager } from './components/SwipeTabPager';
import { ExpensesScreen } from './screens/ExpensesScreen';
import { GamesScreen } from './screens/GamesScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MembersScreen } from './screens/MembersScreen';
import { MenuScreen } from './screens/MenuScreen';
import { MoreScreen } from './screens/MoreScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SettlementScreen } from './screens/SettlementScreen';

const STORAGE_KEY = 'roomsplit-dynamic-v1';
const PENDING_CLAIM_KEY = 'roomsplit-pending-claim';
const PENDING_CLAIM_NAME_KEY = 'roomsplit-pending-claim-name';
const PENDING_CLAIM_ROOM_KEY = 'roomsplit-pending-claim-room';
const INVITE_ACCEPTED_KEY = 'roomsplit-invite-accepted';
const ONBOARDING_DONE_KEY = 'roomsplit-onboarding-done';
const PRIMARY_TABS = ['home', 'expenses', 'menu', 'more'] as const;
type PrimaryTab = (typeof PRIMARY_TABS)[number];

function loadInitialState(): RoomSplitState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createBlankState();
    const parsed = JSON.parse(raw) as RoomSplitState;
    if (!parsed || !Array.isArray(parsed.members) || !parsed.settings || !parsed.room) {
      return createBlankState();
    }
    return parsed;
  } catch {
    return createBlankState();
  }
}

function readInitialInstallFlag(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('install') === '1') {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('install');
    window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
    return true;
  }
  return false;
}

function isStandalonePwa(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

function getNormalizedPathname(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

const SCREEN_IDS: readonly ScreenId[] = [
  'home',
  'expenses',
  'menu',
  'more',
  'games',
  'members',
  'settlement',
  'reports',
  'settings',
];

function parseScreenFromPath(pathname: string): ScreenId | null {
  const clean = pathname.replace(/\/+$/, '').replace(/^\//, '');
  return (SCREEN_IDS as readonly string[]).includes(clean) ? (clean as ScreenId) : null;
}

function detectDesktopOrIpad(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const wideEnough = window.innerWidth >= 768;
  if (!wideEnough) return false;
  const ua = navigator.userAgent || '';
  const isIpad =
    /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const hasFinePointer =
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
  return isIpad || hasFinePointer;
}

const INITIAL_INSTALL_OPEN = readInitialInstallFlag();

function readInitialClaimToken(): string | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const fromUrl = searchParams.get('claim');
  if (fromUrl && fromUrl.trim()) {
    const token = fromUrl.trim();
    const rn = searchParams.get('rn')?.trim();
    const mn = searchParams.get('mn')?.trim();
    try {
      sessionStorage.setItem(PENDING_CLAIM_KEY, token);
      if (rn || mn) {
        sessionStorage.setItem(
          `roomsplit-claim-hint:${token}`,
          JSON.stringify({ roomName: rn, memberName: mn })
        );
      }
      sessionStorage.removeItem(PENDING_CLAIM_NAME_KEY);
      localStorage.removeItem(PENDING_CLAIM_NAME_KEY);
    } catch {
      // Ignore
    }
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('claim');
    cleanUrl.searchParams.delete('rn');
    cleanUrl.searchParams.delete('mn');
    window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
    return token;
  }
  try {
    return sessionStorage.getItem(PENDING_CLAIM_KEY);
  } catch {
    return null;
  }
}

export const App: React.FC = () => {
  const [state, setState] = useState<RoomSplitState>(loadInitialState);
  const [screen, setScreen] = useState<ScreenId>(
    () => parseScreenFromPath(getNormalizedPathname()) || 'home'
  );
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [installSheetOpen, setInstallSheetOpen] = useState(INITIAL_INSTALL_OPEN);
  const [isDownloadRoute, setIsDownloadRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname.replace(/\/+$/, '') === '/download';
  });
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineQueueCount, setOfflineQueueCount] = useState(() => getOfflineQueue().length);
  const [showcaseMode, setShowcaseMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('showcase') === '1';
  });
  const [minSplashDone, setMinSplashDone] = useState(showcaseMode);
  const [splashVisible, setSplashVisible] = useState(() => {
    if (showcaseMode || typeof window === 'undefined') return false;
    const path = getNormalizedPathname();
    if (path === '/download') return false;
    if (isStandalonePwa() || path === '/login' || path === '/signup') return true;
    try {
      const hasSbSession = Object.keys(localStorage).some(
        (k) => k.startsWith('sb-') && k.endsWith('-auth-token')
      );
      return hasSbSession || !isSupabaseConfigured;
    } catch {
      return false;
    }
  });
  const [splashFadingOut, setSplashFadingOut] = useState(false);
  const [showAuthGate, setShowAuthGate] = useState(() => {
    const path = getNormalizedPathname();
    return isStandalonePwa() || path === '/login' || path === '/signup';
  });
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_DONE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [tourPreviewOpen, setTourPreviewOpen] = useState(false);
  const [profileSidebarOpen, setProfileSidebarOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);

  // Auth, MFA & Room state
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [roomResolving, setRoomResolving] = useState(false);
  const resolvedUserIdRef = useRef<string | null>(null);
  const [localUser, setLocalUser] = useState<LocalAccount | null>(() =>
    isSupabaseConfigured ? null : getLocalSession()
  );
  const [authView, setAuthView] = useState<AuthView>(() =>
    getNormalizedPathname() === '/signup' ? 'signup' : 'login'
  );
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [userName, setUserName] = useState<string | undefined>(undefined);
  const [dbRoomId, setDbRoomId] = useState<string | null>(null);
  const [mfaChallengeFactorId, setMfaChallengeFactorId] = useState<string | null>(null);
  const [pendingClaimToken, setPendingClaimToken] = useState<string | null>(readInitialClaimToken);
  const [inviteStepAccepted, setInviteStepAccepted] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(INVITE_ACCEPTED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [snackbar, setSnackbar] = useState<{
    id: number;
    message: string;
    prevSnapshot: RoomSplitState | null;
  } | null>(null);

  useEffect(() => {
    if (showcaseMode || !splashVisible || minSplashDone) return;
    const t = window.setTimeout(() => setMinSplashDone(true), 2200);
    return () => window.clearTimeout(t);
  }, [showcaseMode, splashVisible, minSplashDone]);

  const triggerEntrySplash = useCallback(() => {
    if (showcaseMode) return;
    setMinSplashDone(false);
    setSplashFadingOut(false);
    setSplashVisible(true);
  }, [showcaseMode]);

  const handleSplashComplete = useCallback(() => {
    if (!splashVisible || splashFadingOut) return;
    setSplashFadingOut(true);
    window.setTimeout(() => setSplashVisible(false), 280);
  }, [splashVisible, splashFadingOut]);
  const snackTimerRef = useRef<number | null>(null);

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const triggerSnackbar = useCallback(
    (message: string, prevSnapshot: RoomSplitState | null) => {
      if (snackTimerRef.current) window.clearTimeout(snackTimerRef.current);
      const id = Date.now();
      setSnackbar({ id, message, prevSnapshot });
      snackTimerRef.current = window.setTimeout(() => {
        setSnackbar((cur) => (cur?.id === id ? null : cur));
      }, 6000);
    },
    []
  );

  const clearPendingClaim = useCallback(() => {
    setPendingClaimToken(null);
    setInviteStepAccepted(false);
    try {
      sessionStorage.removeItem(PENDING_CLAIM_KEY);
      sessionStorage.removeItem(PENDING_CLAIM_NAME_KEY);
      sessionStorage.removeItem(PENDING_CLAIM_ROOM_KEY);
      sessionStorage.removeItem(INVITE_ACCEPTED_KEY);
      localStorage.removeItem(PENDING_CLAIM_NAME_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const savePendingClaimName = useCallback((chosenName: string) => {
    try {
      const trimmed = chosenName.trim();
      if (trimmed) {
        sessionStorage.setItem(PENDING_CLAIM_NAME_KEY, trimmed);
        localStorage.setItem(PENDING_CLAIM_NAME_KEY, trimmed);
      }
    } catch {
      // Ignore
    }
  }, []);

  const readPendingClaimName = useCallback((): string | undefined => {
    try {
      return (
        sessionStorage.getItem(PENDING_CLAIM_NAME_KEY) ||
        localStorage.getItem(PENDING_CLAIM_NAME_KEY) ||
        undefined
      );
    } catch {
      return undefined;
    }
  }, []);

  const refreshFromDb = useCallback(
    async (roomId: string, uid: string) => {
      const fresh = await fetchRoomStateFromSupabase(
        roomId,
        uid,
        state.settings.theme,
        state.month
      );
      if (fresh) setState(fresh);
    },
    [state.settings.theme, state.month]
  );

  const resolveSessionAndRoom = useCallback(
    async (uid: string) => {
      const mfa = await getMfaStatus();
      if (mfa.nextLevel === 'aal2' && mfa.currentLevel !== 'aal2' && mfa.verifiedFactors[0]) {
        setMfaChallengeFactorId(mfa.verifiedFactors[0].id);
        return;
      }
      setMfaChallengeFactorId(null);

      // Auto-claim pending QR invite token if user arrived via QR link
      let claimToken: string | null = pendingClaimToken;
      if (!claimToken) {
        try {
          claimToken = sessionStorage.getItem(PENDING_CLAIM_KEY);
        } catch {
          claimToken = null;
        }
      }

      let accepted = inviteStepAccepted;
      if (!accepted) {
        try {
          accepted = sessionStorage.getItem(INVITE_ACCEPTED_KEY) === '1';
        } catch {
          accepted = false;
        }
      }

      if (claimToken && accepted) {
        const desiredName = readPendingClaimName();
        const res = await claimMemberByTokenInSupabase(claimToken, desiredName);
        clearPendingClaim();
        if (res.roomId) {
          setDbRoomId(res.roomId);
          const loaded = await fetchRoomStateFromSupabase(res.roomId, uid);
          if (loaded) setState(loaded);
          triggerSnackbar('Joined room via QR invite!', null);
          return;
        } else if (res.error) {
          triggerSnackbar(res.error, null);
        }
      }

      const rid = await findMyRoomId(uid);
      setDbRoomId(rid);
      if (rid) {
        const loaded = await fetchRoomStateFromSupabase(rid, uid);
        if (loaded) setState(loaded);
      }
    },
    [pendingClaimToken, inviteStepAccepted, clearPendingClaim, triggerSnackbar]
  );

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    const init = async () => {
      const { data } = await supabase!.auth.getSession();
      const sessionUser = data.session?.user;
      if (!mounted) return;
      if (sessionUser) {
        setUserId(sessionUser.id);
        setUserEmail(sessionUser.email);
        setUserName((sessionUser.user_metadata?.full_name as string) || sessionUser.email);
        await resolveSessionAndRoom(sessionUser.id);
        resolvedUserIdRef.current = sessionUser.id;
      }
      if (mounted) setAuthLoading(false);
    };
    init();

    const { data: sub } = supabase.auth.onAuthStateChange(async (evt, session) => {
      if (evt === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setAuthView('update-password');
      }
      const u = session?.user;
      if (u && evt !== 'PASSWORD_RECOVERY') {
        const needsBlockingResolve = resolvedUserIdRef.current !== u.id;
        if (needsBlockingResolve) {
          setRoomResolving(true);
        }
        setUserId(u.id);
        setUserEmail(u.email);
        setUserName((u.user_metadata?.full_name as string) || u.email);
        try {
          await resolveSessionAndRoom(u.id);
          resolvedUserIdRef.current = u.id;
        } finally {
          if (mounted && needsBlockingResolve) {
            setRoomResolving(false);
          }
        }
      } else {
        setUserId(u?.id || null);
        setUserEmail(u?.email);
        setUserName((u?.user_metadata?.full_name as string) || u?.email);
        if (!u) {
          resolvedUserIdRef.current = null;
          setDbRoomId(null);
          setMfaChallengeFactorId(null);
          setRoomResolving(false);
        }
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [resolveSessionAndRoom]);

  useEffect(() => {
    if (!supabase || !dbRoomId || !userId) return;
    const channel = supabase
      .channel(`room-${dbRoomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', filter: `room_id=eq.${dbRoomId}` },
        () => {
          refreshFromDb(dbRoomId, userId);
        }
      )
      .subscribe();
    return () => {
      supabase?.removeChannel(channel);
    };
  }, [dbRoomId, userId, refreshFromDb]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      const res = await flushOfflineQueue();
      setOfflineQueueCount(res.remaining);
      if (res.flushed > 0) {
        triggerSnackbar(`Synced ${res.flushed} offline change(s)`, null);
        if (dbRoomId && userId) refreshFromDb(dbRoomId, userId);
      }
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [dbRoomId, userId, refreshFromDb, triggerSnackbar]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors
      }
    }
  }, [state]);

  const resolvedTheme: 'light' | 'dark' =
    state.settings.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : state.settings.theme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', resolvedTheme === 'dark' ? '#0E0E10' : '#F6F4EE');
    }
  }, [resolvedTheme]);

  const monthMealCounts = state.mealCountsByMonth[state.month] || {};
  const monthGuestMeals = state.guestMealsByMonth[state.month] || [];

  const metrics = useMemo(
    () =>
      computeMonthMetrics(
        state.expenses,
        state.members,
        state.month,
        monthMealCounts,
        monthGuestMeals
      ),
    [state.expenses, state.members, state.month, monthMealCounts, monthGuestMeals]
  );

  const effectiveMeals = useMemo(
    () => computeEffectiveMeals(state.members, monthMealCounts, monthGuestMeals),
    [state.members, monthMealCounts, monthGuestMeals]
  );

  const commitChange = (
    updater: (prev: RoomSplitState) => RoomSplitState,
    toastMessage: string,
    queueType?: 'save_expense' | 'delete_expense' | 'toggle_payment' | 'update_meals' | 'close_month',
    queuePayload: Record<string, unknown> = {}
  ) => {
    if (queueType && !isOnline) {
      const nextQueue = enqueueOfflineAction(queueType, queuePayload);
      setOfflineQueueCount(nextQueue.length);
    }
    setState((prev) => {
      const next = updater(prev);
      triggerSnackbar(toastMessage, prev);
      return next;
    });
  };

  const handleUndo = () => {
    if (!snackbar?.prevSnapshot) return;
    setState(snackbar.prevSnapshot);
    setSnackbar(null);
    if (snackTimerRef.current) window.clearTimeout(snackTimerRef.current);
  };

  const handleCompleteLocalOnboarding = (roomName: string, members: Member[]) => {
    setState((prev) => ({
      ...prev,
      isOnboarded: true,
      room: {
        id: prev.room.id,
        name: roomName,
        inviteCode: generateInviteCode(roomName),
      },
      members,
      activeMemberId: members[0]?.id || '',
    }));
  };

  const handleCreateDbRoom = async (roomName: string, members: Member[]) => {
    const res = await createRoomInSupabase(roomName, members);
    if (res.error || !res.roomId || !userId) return res.error || 'Could not create room';
    setDbRoomId(res.roomId);
    const loaded = await fetchRoomStateFromSupabase(res.roomId, userId, state.settings.theme);
    if (loaded) setState(loaded);
    return null;
  };

  const handleJoinDbRoom = async (inviteCode: string, memberName: string, upiId: string) => {
    const res = await joinRoomInSupabase(inviteCode, memberName, upiId);
    if (res.error || !res.roomId || !userId) return res.error || 'Invalid invite code';
    setDbRoomId(res.roomId);
    const loaded = await fetchRoomStateFromSupabase(res.roomId, userId, state.settings.theme);
    if (loaded) setState(loaded);
    return null;
  };

  const handleClaimByToken = async (token: string) => {
    if (!isSupabaseConfigured) {
      return 'Connect Supabase in .env to claim roommate QR codes across phones.';
    }
    const res = await claimMemberByTokenInSupabase(token, readPendingClaimName());
    if (res.error || !res.roomId || !userId) {
      return res.error || 'Invalid or expired QR invite token';
    }
    clearPendingClaim();
    setDbRoomId(res.roomId);
    const loaded = await fetchRoomStateFromSupabase(res.roomId, userId, state.settings.theme);
    if (loaded) setState(loaded);
    triggerSnackbar('Joined room via QR!', null);
    return null;
  };

  const handleRegenerateQr = async (memberId: MemberId) => {
    if (dbRoomId && isOnline) {
      const res = await regenerateMemberClaimInSupabase(memberId);
      if (res.error) {
        triggerSnackbar(res.error, null);
        return;
      }
      if (userId) await refreshFromDb(dbRoomId, userId);
      triggerSnackbar('Generated new single-use QR invite', null);
      return;
    }

    const token =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}`;
    commitChange(
      (prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId ? { ...m, claimed: false, claimToken: token } : m
        ),
      }),
      'Generated new QR invite'
    );
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutUser();
      resolvedUserIdRef.current = null;
      setUserId(null);
      setDbRoomId(null);
      setMfaChallengeFactorId(null);
      setRoomResolving(false);
    } else {
      localSignOut();
      setLocalUser(null);
    }
    setAuthView('login');
    setScreen('home');
    triggerSnackbar('Logged out', null);
  };

  const handleNavigate = (target: ScreenId, filterCat?: CategoryId) => {
    if (target === 'expenses') {
      setExpenseCategoryFilter(filterCat || 'all');
    }
    setScreen(target);
    if (typeof window !== 'undefined' && isDesktopLayout && getNormalizedPathname() !== `/${target}`) {
      window.history.pushState({ screen: target }, '', `/${target}`);
    }
  };

  const handleSaveExpense = (
    expenseData: Omit<Expense, 'id' | 'createdBy' | 'history'>,
    existingId?: string
  ) => {
    const nowIso = new Date().toISOString();
    const moneyText = formatMoney(expenseData.amountPaise, state.settings.currency);
    const isNew = !existingId;
    const id = existingId || (crypto.randomUUID ? crypto.randomUUID() : `exp-${Date.now()}`);

    const existing = state.expenses.find((e) => e.id === existingId);
    const nextExpense: Expense = {
      ...expenseData,
      id,
      createdBy: existing?.createdBy || state.activeMemberId,
      history: [
        ...(existing?.history || []),
        {
          at: nowIso,
          by: state.activeMemberId,
          summary: isNew ? `Created ${moneyText}` : `Updated to ${moneyText}`,
        },
      ],
    };

    const logText = isNew
      ? `Added ${expenseData.title} ${moneyText}`
      : `Edited ${expenseData.title} (${moneyText})`;

    commitChange(
      (prev) => ({
        ...prev,
        expenses: isNew
          ? [nextExpense, ...prev.expenses]
          : prev.expenses.map((e) => (e.id === id ? nextExpense : e)),
        activityLog: [
          { id: `act-${Date.now()}`, at: nowIso, actor: prev.activeMemberId, text: logText },
          ...prev.activityLog,
        ],
      }),
      isNew ? `Added ${expenseData.title}` : `Updated ${expenseData.title}`,
      'save_expense',
      { roomId: dbRoomId, expense: nextExpense, isNew }
    );

    if (dbRoomId && isOnline) {
      upsertExpenseInSupabase(dbRoomId, nextExpense, isNew);
      logActivityInSupabase(dbRoomId, state.activeMemberId, logText);
      const actor = activeMemberObj?.name || activeName || 'Roommate';
      notifyRoomPush(dbRoomId, {
        title: state.room.name || 'PadPay',
        body: `${actor} ${isNew ? 'added' : 'updated'} ${expenseData.title} (${moneyText})`,
        url: '/expenses',
        tag: 'padpay-expense',
      });
    }
  };

  const handleDeleteExpense = (expenseId: string) => {
    const target = state.expenses.find((e) => e.id === expenseId);
    const nowIso = new Date().toISOString();
    const logText = `Deleted ${target?.title || 'expense'}`;

    commitChange(
      (prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === expenseId ? { ...e, deletedAt: nowIso } : e
        ),
        activityLog: [
          { id: `act-${Date.now()}`, at: nowIso, actor: prev.activeMemberId, text: logText },
          ...prev.activityLog,
        ],
      }),
      logText,
      'delete_expense',
      { expenseId }
    );

    if (dbRoomId && isOnline) {
      softDeleteExpenseInSupabase(expenseId);
      logActivityInSupabase(dbRoomId, state.activeMemberId, logText);
      const actor = activeMemberObj?.name || activeName || 'Roommate';
      notifyRoomPush(dbRoomId, {
        title: state.room.name || 'PadPay',
        body: `${actor} deleted ${target?.title || 'an expense'}`,
        url: '/expenses',
        tag: 'padpay-expense',
      });
    }
  };

  const handleUpdateDish = (day: DayKey, slot: MealSlotKey, dish: string) => {
    const nextMenu = {
      ...state.weeklyMenu,
      [day]: { ...state.weeklyMenu[day], [slot]: dish },
    };
    commitChange(
      (prev) => ({ ...prev, weeklyMenu: nextMenu }),
      `Updated ${slot} menu`,
      'update_meals'
    );
    if (dbRoomId && isOnline) {
      syncMealsInSupabase(dbRoomId, state.month, monthMealCounts, monthGuestMeals, nextMenu);
      const actor = activeMemberObj?.name || activeName || 'Roommate';
      notifyRoomPush(dbRoomId, {
        title: state.room.name || 'PadPay',
        body: `${actor} updated ${day.toUpperCase()} ${slot} menu`,
        url: '/menu',
        tag: 'padpay-menu',
      });
    }
  };

  const handleAdjustMealCount = (memberId: MemberId, delta: number) => {
    const name = state.members.find((m) => m.id === memberId)?.name || 'Roommate';
    const nextCounts = {
      ...monthMealCounts,
      [memberId]: Math.max(0, (monthMealCounts[memberId] || 0) + delta),
    };
    commitChange(
      (prev) => ({
        ...prev,
        mealCountsByMonth: {
          ...prev.mealCountsByMonth,
          [prev.month]: nextCounts,
        },
      }),
      `Updated ${name}'s meals`,
      'update_meals'
    );
    if (dbRoomId && isOnline) {
      syncMealsInSupabase(dbRoomId, state.month, nextCounts, monthGuestMeals, state.weeklyMenu);
    }
  };

  const handleAddGuestMeal = (hostMemberId: MemberId, count: number, note: string) => {
    const name = state.members.find((m) => m.id === hostMemberId)?.name || 'Roommate';
    const nextGuestMeals = [
      ...monthGuestMeals,
      { id: `gm-${Date.now()}`, hostMemberId, count, note },
    ];
    commitChange(
      (prev) => ({
        ...prev,
        guestMealsByMonth: {
          ...prev.guestMealsByMonth,
          [prev.month]: nextGuestMeals,
        },
      }),
      `Added ${count} guest meal(s) to ${name}`,
      'update_meals'
    );
    if (dbRoomId && isOnline) {
      syncMealsInSupabase(dbRoomId, state.month, monthMealCounts, nextGuestMeals, state.weeklyMenu);
      const actor = activeMemberObj?.name || activeName || 'Roommate';
      notifyRoomPush(dbRoomId, {
        title: state.room.name || 'PadPay',
        body: `${actor} added ${count} guest meal(s) for ${name}`,
        url: '/menu',
        tag: 'padpay-menu',
      });
    }
  };

  const handleToggleTransferPaid = (transferId: string) => {
    const curPaid = state.paidTransfersByMonth[state.month] || [];
    const already = curPaid.includes(transferId);
    const transferObj = metrics.transfers.find((t) => t.id === transferId);
    commitChange(
      (prev) => {
        const existing = prev.paidTransfersByMonth[prev.month] || [];
        return {
          ...prev,
          paidTransfersByMonth: {
            ...prev.paidTransfersByMonth,
            [prev.month]: already
              ? existing.filter((id) => id !== transferId)
              : [...existing, transferId],
          },
        };
      },
      already ? 'Marked transfer as pending' : 'Marked transfer as paid',
      'toggle_payment',
      { roomId: dbRoomId, monthKey: state.month, transfer: transferObj, paid: !already }
    );
    if (dbRoomId && isOnline && transferObj) {
      togglePaymentInSupabase(dbRoomId, state.month, transferObj, !already);
      const actor = activeMemberObj?.name || activeName || 'Roommate';
      notifyRoomPush(dbRoomId, {
        title: state.room.name || 'PadPay',
        body: `${actor} marked a transfer as ${already ? 'Pending' : 'Paid'}`,
        url: '/settlement',
        tag: 'padpay-settlement',
      });
    }
  };

  const handleCloseMonth = () => {
    const isClosed = state.closedMonths.includes(state.month);
    const nextStatus = isClosed ? 'Open' : 'Closed';
    const label = formatMonthLabel(state.month);
    commitChange(
      (prev) => ({
        ...prev,
        closedMonths: isClosed
          ? prev.closedMonths.filter((m) => m !== state.month)
          : [...prev.closedMonths, state.month],
      }),
      isClosed ? `Reopened ${label}` : `Closed ${label}`,
      'close_month',
      { roomId: dbRoomId, monthKey: state.month, status: nextStatus }
    );
    if (dbRoomId && isOnline) {
      setMonthStatusInSupabase(dbRoomId, state.month, nextStatus);
      const actor = activeMemberObj?.name || activeName || 'Roommate';
      notifyRoomPush(dbRoomId, {
        title: state.room.name || 'PadPay',
        body: `${actor} ${isClosed ? 'reopened' : 'closed'} ${label}`,
        url: '/settlement',
        tag: 'padpay-settlement',
      });
    }
  };

  const handleAddMember = (name: string, upiId: string) => {
    const nextMember = createMemberObject(name, state.members.length, 'member', upiId);
    if (dbRoomId && crypto.randomUUID) {
      nextMember.id = crypto.randomUUID();
    }
    commitChange(
      (prev) => ({ ...prev, members: [...prev.members, nextMember] }),
      `Added ${name}`
    );
    if (dbRoomId && isOnline) {
      addMemberInSupabase(dbRoomId, nextMember);
      const actor = activeMemberObj?.name || activeName || 'Roommate';
      notifyRoomPush(dbRoomId, {
        title: state.room.name || 'PadPay',
        body: `${actor} added ${name} to the room`,
        url: '/members',
        tag: 'padpay-members',
      });
    }
  };

  const handleUpdateMember = (memberId: MemberId, name: string, upiId: string) => {
    commitChange(
      (prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId
            ? { ...m, name, initial: name.charAt(0).toUpperCase(), upiId }
            : m
        ),
      }),
      `Updated ${name}`
    );
    if (dbRoomId && isOnline) {
      updateMemberInSupabase(memberId, name, upiId);
    }
  };

  const handleRemoveMember = (memberId: MemberId) => {
    const target = state.members.find((m) => m.id === memberId);
    commitChange(
      (prev) => {
        const remaining = prev.members.filter((m) => m.id !== memberId);
        return {
          ...prev,
          members: remaining,
          activeMemberId:
            prev.activeMemberId === memberId
              ? remaining[0]?.id || ''
              : prev.activeMemberId,
        };
      },
      `Removed ${target?.name || 'roommate'}`
    );
    if (dbRoomId && isOnline) {
      removeMemberInSupabase(memberId);
    }
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    if (dbRoomId && isOnline) {
      updateRoomConfigInSupabase(dbRoomId, {
        currency: patch.currency,
        default_split: patch.defaultSplit,
        language: patch.language,
      });
    }
  };

  const handleToggleCategory = (catId: CategoryId) => {
    const nextCats = state.categories.map((c) =>
      c.id === catId ? { ...c, enabled: !c.enabled } : c
    );
    setState((prev) => ({ ...prev, categories: nextCats }));
    if (dbRoomId && isOnline) {
      updateRoomConfigInSupabase(dbRoomId, { categories: nextCats });
    }
  };

  const handleAddCustomCategory = (name: string) => {
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `cat_${Date.now()}`;
    const nextCats = [
      ...state.categories,
      {
        id,
        label: name,
        color: '#141416',
        bgLight: '#A7F3B5',
        defaultSplit: state.settings.defaultSplit,
        enabled: true,
      },
    ];
    setState((prev) => ({ ...prev, categories: nextCats }));
    if (dbRoomId && isOnline) {
      updateRoomConfigInSupabase(dbRoomId, { categories: nextCats });
    }
    triggerSnackbar(`Added category "${name}"`, null);
  };

  const handleResetApp = () => {
    const fresh = createBlankState();
    fresh.settings.theme = state.settings.theme;
    setState(fresh);
    setScreen('home');
  };

  const handleDeleteAccount = async () => {
    if (isSupabaseConfigured && userId) {
      const { error } = await deleteMyAccountInSupabase();
      if (error) {
        triggerSnackbar(error, null);
        return;
      }
      await signOutUser();
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setDbRoomId(null);
    setUserId(null);
    setUserEmail(undefined);
    setUserName(undefined);
    setLocalUser(null);
    handleResetApp();
    triggerSnackbar('Account deleted', null);
  };

  const isAuthenticated = isSupabaseConfigured ? Boolean(userId) : Boolean(localUser);
  const hasRoom = isSupabaseConfigured ? Boolean(dbRoomId) : state.isOnboarded;
  const activeEmail = isSupabaseConfigured ? userEmail : localUser?.email;
  const activeName = isSupabaseConfigured ? userName : localUser?.name;
  const activeMemberObj = state.members.find((m) => m.id === state.activeMemberId);
  const canEditExpenseOnHome = (exp: Expense) =>
    !state.closedMonths.includes(state.month) &&
    (activeMemberObj?.role === 'admin' || exp.createdBy === state.activeMemberId);

  const renderPrimaryTab = (tab: PrimaryTab) => {
    switch (tab) {
      case 'home':
        return (
          <HomeScreen
            state={state}
            metrics={metrics}
            onShiftMonth={(delta) =>
              setState((prev) => ({ ...prev, month: shiftMonthKey(prev.month, delta) }))
            }
            onNavigate={handleNavigate}
            onOpenAdd={() => {
              setEditingExpense(null);
              setAddSheetOpen(true);
            }}
            onEditExpense={(exp) => {
              if (!canEditExpenseOnHome(exp)) {
                triggerSnackbar('Only the creator or Admin can edit this bill', null);
                return;
              }
              setEditingExpense(exp);
              setAddSheetOpen(true);
            }}
            onOpenProfileSidebar={() => setProfileSidebarOpen(true)}
          />
        );
      case 'expenses':
        return (
          <ExpensesScreen
            key={expenseCategoryFilter}
            state={state}
            initialCategoryFilter={expenseCategoryFilter}
            onEditExpense={(exp) => {
              setEditingExpense(exp);
              setAddSheetOpen(true);
            }}
            onDeleteExpense={handleDeleteExpense}
            onOpenAdd={() => {
              setEditingExpense(null);
              setAddSheetOpen(true);
            }}
          />
        );
      case 'menu':
        return (
          <MenuScreen
            state={state}
            metrics={metrics}
            onUpdateDish={handleUpdateDish}
            onAdjustMealCount={handleAdjustMealCount}
            onAddGuestMeal={handleAddGuestMeal}
          />
        );
      case 'more':
        return (
          <MoreScreen
            state={state}
            metrics={metrics}
            onNavigate={handleNavigate}
          />
        );
    }
  };

  const completeOnboarding = (targetView: AuthView) => {
    setOnboardingDone(true);
    setTourPreviewOpen(false);
    setAuthView(targetView);
    try {
      localStorage.setItem(ONBOARDING_DONE_KEY, '1');
    } catch {
      // Ignore
    }
  };

  const renderActiveScreen = () => {
    if (isDownloadRoute) {
      return (
        <DownloadAppPage
          deferredPrompt={deferredInstallPrompt}
          onInstalled={() => setDeferredInstallPrompt(null)}
          onContinueToApp={() => {
            setIsDownloadRoute(false);
            if (typeof window !== 'undefined') {
              window.history.replaceState({}, '', '/');
            }
          }}
        />
      );
    }

    if (authLoading) {
      return null;
    }

    if (roomResolving) {
      return (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <img
            src="/icon.svg"
            alt="PadPay"
            width={56}
            height={56}
            style={{ borderRadius: 16 }}
          />
          <div style={{ fontWeight: 800, fontSize: 17 }}>Opening your room...</div>
          <div className="t-caption">Checking your flat &amp; roommates</div>
        </div>
      );
    }

    if (tourPreviewOpen) {
      return (
        <OnboardingCarousel
          isPostAuth
          onGetStarted={() => setTourPreviewOpen(false)}
          onLogin={() => setTourPreviewOpen(false)}
        />
      );
    }

    if (pendingClaimToken && !inviteStepAccepted) {
      return (
        <QrInviteLanding
          isAuthenticated={isAuthenticated}
          onDownloadApp={() => setInstallSheetOpen(true)}
          onProceedToJoin={async () => {
            setInviteStepAccepted(true);
            try {
              sessionStorage.setItem(INVITE_ACCEPTED_KEY, '1');
            } catch {
              // Ignore
            }
            if (isAuthenticated && userId) {
              const err = await handleClaimByToken(pendingClaimToken);
              if (err) triggerSnackbar(err, null);
            }
          }}
          onDismissInvite={clearPendingClaim}
        />
      );
    }

    if (!isAuthenticated || recoveryMode) {
      if (!recoveryMode && !showAuthGate && !pendingClaimToken) {
        return (
          <LandingPage
            onLogin={() => {
              triggerEntrySplash();
              setAuthView('login');
              setOnboardingDone(true);
              setShowAuthGate(true);
              if (typeof window !== 'undefined' && getNormalizedPathname() !== '/login') {
                window.history.pushState({}, '', '/login');
              }
            }}
            onGetStarted={() => {
              triggerEntrySplash();
              setAuthView('signup');
              setShowAuthGate(true);
              if (typeof window !== 'undefined' && getNormalizedPathname() !== '/signup') {
                window.history.pushState({}, '', '/signup');
              }
            }}
            onOpenDownload={() => {
              setIsDownloadRoute(true);
              if (typeof window !== 'undefined') {
                window.history.replaceState({}, '', '/download');
              }
            }}
          />
        );
      }
      return (
        <AuthRoomGate
          mode="auth"
          authInitialView={recoveryMode ? 'update-password' : authView}
          pendingClaimToken={pendingClaimToken}
          onLocalAuthenticated={(user) => {
            setLocalUser(user);
            triggerSnackbar(`Welcome, ${user.name}`, null);
          }}
          onPasswordUpdated={() => setRecoveryMode(false)}
          onCreateRoom={handleCreateDbRoom}
          onJoinRoom={handleJoinDbRoom}
          onClaimByToken={handleClaimByToken}
          onSaveInviteName={savePendingClaimName}
          onDetectedClaimToken={(token) => {
            setPendingClaimToken(token);
            setInviteStepAccepted(true);
            try {
              sessionStorage.setItem(PENDING_CLAIM_KEY, token);
              sessionStorage.setItem(INVITE_ACCEPTED_KEY, '1');
            } catch {
              // Ignore
            }
          }}
        />
      );
    }

    if (mfaChallengeFactorId && userId) {
      return (
        <MfaGateScreen
          factorId={mfaChallengeFactorId}
          userEmail={activeEmail}
          onVerified={async () => {
            setMfaChallengeFactorId(null);
            await resolveSessionAndRoom(userId);
          }}
          onLogout={handleLogout}
        />
      );
    }

    if (!hasRoom) {
      if (!onboardingDone && !pendingClaimToken) {
        return (
          <OnboardingCarousel
            isPostAuth
            onGetStarted={() => completeOnboarding('login')}
            onLogin={() => completeOnboarding('login')}
          />
        );
      }
      if (isSupabaseConfigured) {
        return (
          <AuthRoomGate
            mode="room"
            userEmail={activeEmail}
            pendingClaimToken={pendingClaimToken}
            onLocalAuthenticated={(user) => setLocalUser(user)}
            onLogout={handleLogout}
            onCreateRoom={handleCreateDbRoom}
            onJoinRoom={handleJoinDbRoom}
            onClaimByToken={handleClaimByToken}
          />
        );
      }
      return <RoomSetupScreen onComplete={handleCompleteLocalOnboarding} />;
    }

    switch (screen) {
      case 'home':
      case 'expenses':
      case 'menu':
      case 'more':
        return renderPrimaryTab(screen);
      case 'games':
        return (
          <GamesScreen
            state={state}
            onBack={() => setScreen(isDesktopLayout ? 'home' : 'more')}
            onNotify={(msg) => triggerSnackbar(msg, null)}
          />
        );
      case 'members':
        return (
          <MembersScreen
            state={state}
            metrics={metrics}
            onBack={() => setScreen(isDesktopLayout ? 'home' : 'more')}
            onSelectActiveMember={(id) =>
              setState((prev) => ({ ...prev, activeMemberId: id }))
            }
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
            onRemoveMember={handleRemoveMember}
            onRegenerateQr={handleRegenerateQr}
            onNotify={(msg) => triggerSnackbar(msg, null)}
          />
        );
      case 'settlement':
        return (
          <SettlementScreen
            state={state}
            metrics={metrics}
            onBack={() => setScreen(isDesktopLayout ? 'home' : 'more')}
            onToggleTransferPaid={handleToggleTransferPaid}
            onCloseMonth={handleCloseMonth}
          />
        );
      case 'reports':
        return (
          <ReportsScreen
            state={state}
            metrics={metrics}
            onBack={() => setScreen(isDesktopLayout ? 'home' : 'more')}
            onNotify={(msg) => triggerSnackbar(msg, null)}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            state={state}
            userEmail={activeEmail}
            userName={activeName}
            offlineQueueCount={offlineQueueCount}
            onBack={() => setScreen(isDesktopLayout ? 'home' : 'more')}
            onOpenInstallGuide={() => setInstallSheetOpen(true)}
            onOpenTour={() => setTourPreviewOpen(true)}
            onUpdateRoomName={(name) => {
              setState((prev) => ({ ...prev, room: { ...prev.room, name } }));
              if (dbRoomId && isOnline) updateRoomConfigInSupabase(dbRoomId, { name });
            }}
            onUpdateSettings={handleUpdateSettings}
            onToggleCategory={handleToggleCategory}
            onAddCustomCategory={handleAddCustomCategory}
            onLogout={handleLogout}
            onResetApp={handleResetApp}
            onDeleteAccount={handleDeleteAccount}
            onNotify={(msg) => triggerSnackbar(msg, null)}
          />
        );
    }
  };

  const [isDesktopLayout, setIsDesktopLayout] = useState<boolean>(detectDesktopOrIpad);

  useEffect(() => {
    const update = () => setIsDesktopLayout(detectDesktopOrIpad());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (isDesktopLayout && screen === 'more') {
      setScreen('home');
    }
  }, [isDesktopLayout, screen]);

  const showAppChrome =
    isAuthenticated && hasRoom && !recoveryMode && !mfaChallengeFactorId && !tourPreviewOpen;

  useEffect(() => {
    document.title =
      showAppChrome && state.room.name
        ? `PadPay - ${state.room.name}`
        : 'PadPay: Split Rent & Bills';
  }, [showAppChrome, state.room.name]);

  useEffect(() => {
    if (typeof window === 'undefined' || authLoading || roomResolving || showcaseMode) return;
    if (pendingClaimToken && !inviteStepAccepted) return;

    let targetPath: string | null = null;
    if (isDownloadRoute) {
      targetPath = '/download';
    } else if (tourPreviewOpen) {
      targetPath = '/onboarding';
    } else if (!isAuthenticated || recoveryMode) {
      targetPath = showAuthGate ? (authView === 'signup' ? '/signup' : '/login') : '/';
    } else if (mfaChallengeFactorId && userId) {
      targetPath = '/login';
    } else if (!hasRoom) {
      targetPath = !onboardingDone && !pendingClaimToken ? '/onboarding' : '/setup';
    } else if (showAppChrome) {
      targetPath = `/${screen}`;
    }

    if (targetPath && getNormalizedPathname() !== targetPath) {
      window.history.replaceState(window.history.state, '', targetPath + window.location.search);
    }
  }, [
    authLoading,
    roomResolving,
    showcaseMode,
    isDownloadRoute,
    tourPreviewOpen,
    isAuthenticated,
    recoveryMode,
    showAuthGate,
    authView,
    mfaChallengeFactorId,
    userId,
    hasRoom,
    onboardingDone,
    pendingClaimToken,
    inviteStepAccepted,
    showAppChrome,
    screen,
  ]);

  const isPrimaryTab =
    showAppChrome && (PRIMARY_TABS as readonly ScreenId[]).includes(screen);

  const isInAppWorkspace =
    isAuthenticated && hasRoom && !recoveryMode && !mfaChallengeFactorId && !showcaseMode;
  const needsBackGuard =
    !isDesktopLayout &&
    isInAppWorkspace &&
    (screen !== 'home' ||
      addSheetOpen ||
      installSheetOpen ||
      profileSidebarOpen ||
      quickMenuOpen ||
      tourPreviewOpen);

  const navBackRef = useRef({
    screen,
    addSheetOpen,
    installSheetOpen,
    profileSidebarOpen,
    quickMenuOpen,
    tourPreviewOpen,
  });
  navBackRef.current = {
    screen,
    addSheetOpen,
    installSheetOpen,
    profileSidebarOpen,
    quickMenuOpen,
    tourPreviewOpen,
  };
  const poppingSentinelRef = useRef(false);

  useEffect(() => {
    if (needsBackGuard) {
      if (window.history.state?.rsDepth !== 1) {
        window.history.pushState(
          { rsDepth: 1 },
          '',
          window.location.pathname + window.location.search
        );
      }
    } else if (window.history.state?.rsDepth === 1) {
      poppingSentinelRef.current = true;
      window.history.back();
    }
  }, [needsBackGuard, screen]);

  useEffect(() => {
    const onPopState = () => {
      if (poppingSentinelRef.current) {
        poppingSentinelRef.current = false;
        return;
      }
      const path = getNormalizedPathname();
      if (path === '/download') {
        setIsDownloadRoute(true);
        return;
      }
      if (path === '/login' || path === '/signup') {
        setIsDownloadRoute(false);
        setAuthView(path === '/signup' ? 'signup' : 'login');
        setShowAuthGate(true);
        return;
      }
      if (path === '/') {
        setIsDownloadRoute(false);
        if (!isStandalonePwa()) setShowAuthGate(false);
      }
      const routeScreen = parseScreenFromPath(path);
      if (routeScreen) {
        setScreen(routeScreen);
        return;
      }
      const cur = navBackRef.current;
      if (cur.quickMenuOpen) {
        setQuickMenuOpen(false);
        return;
      }
      if (cur.profileSidebarOpen) {
        setProfileSidebarOpen(false);
        return;
      }
      if (cur.addSheetOpen) {
        setAddSheetOpen(false);
        setEditingExpense(null);
        return;
      }
      if (cur.installSheetOpen) {
        setInstallSheetOpen(false);
        return;
      }
      if (cur.tourPreviewOpen) {
        setTourPreviewOpen(false);
        return;
      }
      if (
        cur.screen === 'members' ||
        cur.screen === 'settlement' ||
        cur.screen === 'reports' ||
        cur.screen === 'settings'
      ) {
        setScreen('more');
        return;
      }
      if (cur.screen !== 'home') {
        setScreen('home');
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <div
      className="desktop-stage"
      data-stage-theme={resolvedTheme}
      data-desktop={isDesktopLayout ? '1' : '0'}
    >
      <div className={`desktop-toolbar ${showcaseMode ? 'desktop-toolbar-wide' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
          <Smartphone size={16} />
          <span>PadPay{state.room.name ? ` • ${state.room.name}` : ''}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="toolbar-pill toolbar-pill-ghost"
            onClick={() =>
              handleUpdateSettings({
                theme: resolvedTheme === 'dark' ? 'light' : 'dark',
              })
            }
            aria-label="Toggle light or dark mode"
          >
            {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
          </button>
          {showAppChrome && (
            <button
              type="button"
              className="toolbar-pill"
              onClick={() => setShowcaseMode((v) => !v)}
            >
              <LayoutGrid size={14} />
              {showcaseMode ? 'Interactive App' : 'All Screens'}
            </button>
          )}
        </div>
      </div>

      {showcaseMode && showAppChrome ? (
        <ShowcaseGallery state={state} />
      ) : (
        <div className="phone-shell" data-theme={resolvedTheme}>
          {showAppChrome && (
            <DesktopSidebar
              activeScreen={screen}
              roomName={state.room.name}
              activeMember={activeMemberObj}
              resolvedTheme={resolvedTheme}
              onNavigate={(s) => handleNavigate(s)}
              onToggleTheme={() =>
                handleUpdateSettings({
                  theme: resolvedTheme === 'dark' ? 'light' : 'dark',
                })
              }
              onOpenProfile={() => handleNavigate('settings')}
              onLogout={handleLogout}
            />
          )}

          <div className="desktop-main">
            {isPrimaryTab && !isDesktopLayout ? (
              <>
                {!isOnline && (
                  <div
                    className="status-badge badge-pending"
                    style={{ alignSelf: 'center', marginTop: 8 }}
                  >
                    <WifiOff size={13} /> Offline mode: changes will sync automatically
                  </div>
                )}
                <SwipeTabPager
                  tabs={PRIMARY_TABS}
                  activeTab={screen as PrimaryTab}
                  disabled={addSheetOpen || installSheetOpen || profileSidebarOpen || quickMenuOpen}
                  onSelectTab={(tab) => handleNavigate(tab)}
                  renderTab={renderPrimaryTab}
                />
              </>
            ) : (
              <main className="screen-scroll">
                {!isOnline && (
                  <div
                    className="status-badge badge-pending"
                    style={{ alignSelf: 'center', marginBottom: 4 }}
                  >
                    <WifiOff size={13} /> Offline mode: changes will sync automatically
                  </div>
                )}
                {renderActiveScreen()}
              </main>
            )}
          </div>

          {showAppChrome && (
            <BottomTabBar
              activeScreen={screen}
              quickMenuOpen={quickMenuOpen}
              onToggleQuickMenu={() => setQuickMenuOpen((v) => !v)}
              onCloseQuickMenu={() => setQuickMenuOpen(false)}
              onNavigate={(s) => handleNavigate(s)}
              onOpenAdd={() => {
                setEditingExpense(null);
                setAddSheetOpen(true);
              }}
            />
          )}

          {showAppChrome && (
            <AddExpenseSheet
              open={addSheetOpen}
              onClose={() => {
                setAddSheetOpen(false);
                setEditingExpense(null);
              }}
              editingExpense={editingExpense}
              members={state.members}
              categories={state.categories}
              activeMemberId={state.activeMemberId}
              defaultDate={getTodayIso()}
              defaultSplit={state.settings.defaultSplit}
              currency={state.settings.currency}
              effectiveMeals={effectiveMeals}
              monthClosed={state.closedMonths.includes(state.month)}
              monthLabel={formatMonthLabel(state.month)}
              onSave={handleSaveExpense}
            />
          )}

          <InstallGuideSheet
            open={installSheetOpen}
            onClose={() => setInstallSheetOpen(false)}
            deferredPrompt={deferredInstallPrompt}
            onInstalled={() => setDeferredInstallPrompt(null)}
          />

          <PwaUpdatePrompt />

          {showAppChrome && (
            <ProfileSidebar
              open={profileSidebarOpen}
              onClose={() => setProfileSidebarOpen(false)}
              member={activeMemberObj}
              roomName={state.room.name}
              userEmail={activeEmail}
              resolvedTheme={resolvedTheme}
              onToggleTheme={() =>
                handleUpdateSettings({
                  theme: resolvedTheme === 'dark' ? 'light' : 'dark',
                })
              }
              onNavigate={(s) => handleNavigate(s)}
              onOpenInstallGuide={() => setInstallSheetOpen(true)}
              onLogout={handleLogout}
            />
          )}

          {snackbar && (
            <Snackbar
              id={snackbar.id}
              message={snackbar.message}
              canUndo={Boolean(snackbar.prevSnapshot)}
              onUndo={handleUndo}
              onDismiss={() => setSnackbar(null)}
            />
          )}

          {splashVisible && (
            <SplashLoadingScreen
              isLoaded={minSplashDone && !authLoading}
              fadingOut={splashFadingOut}
              roomName={showAppChrome ? state.room.name : undefined}
              onComplete={handleSplashComplete}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default App;
