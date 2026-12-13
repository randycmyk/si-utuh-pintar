import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import type { MultiplayerConfig, WorldRegionId, ZoneId } from '../types/game';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://ebkpqfakkqdsfblpentk.supabase.co';

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_8s6XcysqC7BKcQxkUn45Rg_bKun0dFJ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 15,
    },
  },
});

export type SupabaseConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

export function normalizePrivateRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
}

export function getActiveRoomChannelName(config: MultiplayerConfig): string {
  const cleanCode = normalizePrivateRoomCode(config.privateRoomCode);
  if (cleanCode.length > 0) {
    return `room-private-${cleanCode}`;
  }
  return `room-${config.serverId}`;
}

export function getZoneMultiplayerChannelName(
  config: MultiplayerConfig,
  _region: WorldRegionId,
  zone: ZoneId,
): string {
  const cleanCode = normalizePrivateRoomCode(config.privateRoomCode);
  const serverKey = cleanCode.length > 0 ? `private-${cleanCode}` : config.serverId;
  // All 4 Rank Zones live in ONE unified outdoor open world so NOOB and PRO players
  // in the same server/room share one Realtime Channel and see each other across gates!
  return zone === 'outside'
    ? `room-${serverKey}-unified-outside`
    : `room-${serverKey}-${zone}`;
}

export function getActiveRoomDisplayLabel(config: MultiplayerConfig): string {
  const cleanCode = normalizePrivateRoomCode(config.privateRoomCode);
  if (cleanCode.length > 0) {
    return `Room Privat: ${cleanCode}`;
  }
  return config.serverId === 'server_2' ? 'Server 2 (Publik)' : 'Server 1 (Publik)';
}

export function getCompactRoomLabel(config: MultiplayerConfig): string {
  const cleanCode = normalizePrivateRoomCode(config.privateRoomCode);
  if (cleanCode.length > 0) {
    return `Room ${cleanCode}`;
  }
  return config.serverId === 'server_2' ? 'Server 2' : 'Server 1';
}

/**
 * Opens a lightweight Supabase Realtime probe channel to verify live connectivity
 * for the Main Lobby Multiplayer panel. Returns a cleanup function.
 */
export function subscribeSupabaseHealth(
  onStatus: (status: SupabaseConnectionStatus, detail?: string) => void,
): () => void {
  let active = true;
  onStatus('connecting');

  const probeName = `lobby_health_${Math.random().toString(36).slice(2, 10)}`;
  let channel: RealtimeChannel | null = null;

  try {
    channel = supabase.channel(probeName, {
      config: {
        broadcast: { self: false },
      },
    });

    channel.subscribe((status, err) => {
      if (!active) return;
      if (status === 'SUBSCRIBED') {
        onStatus('connected');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onStatus('error', err?.message || 'Koneksi Realtime gagal');
      }
    });
  } catch (err) {
    if (active) {
      onStatus('error', err instanceof Error ? err.message : 'Gagal menghubungi Supabase');
    }
  }

  return () => {
    active = false;
    if (channel) {
      void supabase.removeChannel(channel);
    }
  };
}
