import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { GamePlayer, RoomChatMessage } from './types';

export interface OnlineRoomCallbacks<State, Action> {
  onPlayersChange: (players: GamePlayer[]) => void;
  onSync: (payload: {
    status: 'lobby' | 'playing';
    settings: Record<string, unknown>;
    state: State | null;
    seq: number;
  }) => void;
  onAction: (payload: { playerId: string; action: Action; seq: number }) => void;
  onChat: (msg: RoomChatMessage) => void;
  onReadyToggle: (payload: { playerId: string; ready: boolean }) => void;
  onRematch: () => void;
}

export interface OnlineRoomHandle<State, Action> {
  sendSync: (payload: {
    status: 'lobby' | 'playing';
    settings: Record<string, unknown>;
    state: State | null;
    seq: number;
  }) => void;
  sendAction: (playerId: string, action: Action, seq: number) => void;
  sendChat: (msg: RoomChatMessage) => void;
  sendReady: (playerId: string, ready: boolean) => void;
  sendRematch: () => void;
  leave: () => void;
}

export function joinOnlineGameRoom<State, Action>(
  roomCode: string,
  me: GamePlayer,
  callbacks: OnlineRoomCallbacks<State, Action>
): OnlineRoomHandle<State, Action> | null {
  if (!supabase) return null;

  const channel: RealtimeChannel = supabase.channel(`padpay-game-${roomCode}`, {
    config: {
      broadcast: { self: false },
      presence: { key: me.id },
    },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const presenceState = channel.presenceState<{
        id: string;
        name: string;
        color: string;
        ready?: boolean;
        joinedAt?: number;
      }>();
      const list: (GamePlayer & { joinedAt: number })[] = [];
      for (const entries of Object.values(presenceState)) {
        const latest = entries[entries.length - 1];
        if (!latest) continue;
        list.push({
          id: latest.id,
          name: latest.name,
          color: latest.color,
          ready: Boolean(latest.ready),
          connected: true,
          joinedAt: latest.joinedAt || 0,
        });
      }
      list.sort((a, b) => a.joinedAt - b.joinedAt);
      const withHost = list.map((p, idx) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        ready: p.ready,
        connected: true,
        isHost: idx === 0,
      }));
      callbacks.onPlayersChange(withHost);
    })
    .on('broadcast', { event: 'room:sync' }, ({ payload }) => {
      if (payload) callbacks.onSync(payload);
    })
    .on('broadcast', { event: 'game:action' }, ({ payload }) => {
      if (payload) callbacks.onAction(payload);
    })
    .on('broadcast', { event: 'chat:message' }, ({ payload }) => {
      if (payload) callbacks.onChat(payload as RoomChatMessage);
    })
    .on('broadcast', { event: 'room:ready' }, ({ payload }) => {
      if (payload) callbacks.onReadyToggle(payload);
    })
    .on('broadcast', { event: 'room:rematch' }, () => {
      callbacks.onRematch();
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          id: me.id,
          name: me.name,
          color: me.color,
          ready: Boolean(me.ready),
          joinedAt: Date.now(),
        });
      }
    });

  return {
    sendSync(payload) {
      void channel.send({ type: 'broadcast', event: 'room:sync', payload });
    },
    sendAction(playerId, action, seq) {
      void channel.send({
        type: 'broadcast',
        event: 'game:action',
        payload: { playerId, action, seq },
      });
    },
    sendChat(msg) {
      void channel.send({ type: 'broadcast', event: 'chat:message', payload: msg });
    },
    sendReady(playerId, ready) {
      void channel.track({
        id: me.id,
        name: me.name,
        color: me.color,
        ready,
        joinedAt: Date.now(),
      });
      void channel.send({
        type: 'broadcast',
        event: 'room:ready',
        payload: { playerId, ready },
      });
    },
    sendRematch() {
      void channel.send({ type: 'broadcast', event: 'room:rematch', payload: {} });
    },
    leave() {
      void supabase?.removeChannel(channel);
    },
  };
}
