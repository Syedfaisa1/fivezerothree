import { isSupabaseConfigured, supabase } from './supabase';

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() || '';

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isVapidConfigured(): boolean {
  return Boolean(VAPID_PUBLIC_KEY);
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function enableRoomPush(
  roomId: string
): Promise<{ enabled: boolean; error?: string }> {
  if (!isPushSupported()) {
    return { enabled: false, error: 'Push notifications are not supported on this browser.' };
  }
  if (!isSupabaseConfigured || !supabase) {
    return { enabled: false, error: 'Connect Supabase first to enable room push notifications.' };
  }
  if (!VAPID_PUBLIC_KEY) {
    return {
      enabled: false,
      error: 'Missing VITE_VAPID_PUBLIC_KEY in environment variables.',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      enabled: false,
      error: 'Notification permission was blocked. Allow notifications in browser/device settings.',
    };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const appServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey.buffer as ArrayBuffer,
      });
    }

    const json = sub.toJSON();
    const p256dh = json.keys?.p256dh || '';
    const auth = json.keys?.auth || '';
    if (!sub.endpoint || !p256dh || !auth) {
      return { enabled: false, error: 'Browser did not return valid push keys.' };
    }

    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id;
    if (!uid) return { enabled: false, error: 'Please sign in first.' };

    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        room_id: roomId,
        user_id: uid,
        endpoint: sub.endpoint,
        p256dh,
        auth,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,endpoint' }
    );

    if (error) return { enabled: false, error: error.message };
    return { enabled: true };
  } catch (err) {
    return {
      enabled: false,
      error: err instanceof Error ? err.message : 'Could not enable push notifications.',
    };
  }
}

export async function disableRoomPush(): Promise<{ error?: string }> {
  if (!isPushSupported()) return {};
  try {
    const sub = await getExistingPushSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      if (supabase) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
      }
    }
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Could not disable push.' };
  }
}

export function notifyRoomPush(
  roomId: string | null,
  payload: { title: string; body: string; url?: string; tag?: string }
): void {
  if (!roomId || !isSupabaseConfigured || !supabase) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  void supabase.functions
    .invoke('send-room-push', {
      body: {
        roomId,
        title: payload.title,
        body: payload.body,
        url: payload.url || '/home',
        tag: payload.tag || 'padpay-room',
      },
    })
    .catch(() => {
      // Non-blocking: ignore push delivery errors when edge function is not yet deployed
    });
}
