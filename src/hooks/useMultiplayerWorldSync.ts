import { useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  getAvatarAppearanceSignature,
  sanitizeStarterFields,
} from '../data/starterAvatar';
import {
  getZoneMultiplayerChannelName,
  supabase,
  type SupabaseConnectionStatus,
} from '../lib/supabaseClient';
import { computeRankFromMainMissions } from '../data/regions';
import {
  RANKS,
  type CarryItemId,
  type EquippedLoadout,
  type PersistedGameState,
  type PlayerId,
  type VehicleId,
} from '../types/game';
import { defaultLoadout, getLocalPlayer } from '../utils/storage';

const BROADCAST_INTERVAL_MS = 67; // ~15 updates/second
const HEARTBEAT_IDLE_MS = 1200; // keep late-joiners synced even while standing still
const STALE_REMOTE_TIMEOUT_MS = 18000;

export interface LocalWorldTransformSample {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  isMoving: boolean;
  ready: boolean;
}

export interface RemotePlayerSyncState {
  playerId: PlayerId;
  displayName: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  isMoving: boolean;
  avatarAppearance: EquippedLoadout;
  heldItem: CarryItemId | null;
  ridingVehicle: VehicleId | null;
  rankIndex: number;
  rank: (typeof RANKS)[number];
  completedMainMissions: number;
  lastSeenAt: number;
}

interface PlayerRealtimePayload {
  playerId: PlayerId;
  displayName: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  isMoving: boolean;
  avatarAppearance: EquippedLoadout;
  heldItem: CarryItemId | null;
  ridingVehicle: VehicleId | null;
  rankIndex?: number;
  rank?: (typeof RANKS)[number];
  completedMainMissions?: number;
  ts: number;
}

function sanitizeLoadout(raw: unknown): EquippedLoadout {
  const base = defaultLoadout();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<EquippedLoadout>;
  const starter = sanitizeStarterFields(obj);
  return {
    face: typeof obj.face === 'string' ? (obj.face as EquippedLoadout['face']) : null,
    body: typeof obj.body === 'string' ? (obj.body as EquippedLoadout['body']) : base.body,
    hair: typeof obj.hair === 'string' ? (obj.hair as EquippedLoadout['hair']) : null,
    hat: typeof obj.hat === 'string' ? (obj.hat as EquippedLoadout['hat']) : null,
    outfit: typeof obj.outfit === 'string' ? (obj.outfit as EquippedLoadout['outfit']) : base.outfit,
    pants: typeof obj.pants === 'string' ? (obj.pants as EquippedLoadout['pants']) : base.pants,
    shoes: typeof obj.shoes === 'string' ? (obj.shoes as EquippedLoadout['shoes']) : base.shoes,
    accessory: typeof obj.accessory === 'string' ? (obj.accessory as EquippedLoadout['accessory']) : null,
    backVfx: typeof obj.backVfx === 'string' ? (obj.backVfx as EquippedLoadout['backVfx']) : null,
    auraVfx: typeof obj.auraVfx === 'string' ? (obj.auraVfx as EquippedLoadout['auraVfx']) : null,
    ...starter,
  };
}

function parseRemotePayload(raw: unknown): RemotePlayerSyncState | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<PlayerRealtimePayload>;
  if (typeof p.playerId !== 'string' || !p.playerId.trim()) return null;
  if (
    typeof p.x !== 'number' ||
    typeof p.y !== 'number' ||
    typeof p.z !== 'number' ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y) ||
    !Number.isFinite(p.z)
  ) {
    return null;
  }
  const rotationY =
    typeof p.rotationY === 'number' && Number.isFinite(p.rotationY) ? p.rotationY : 0;
  const displayName =
    typeof p.displayName === 'string' && p.displayName.trim().length > 0
      ? p.displayName.trim().slice(0, 20)
      : 'Pemain';

  const hasMainCount =
    typeof p.completedMainMissions === 'number' && Number.isFinite(p.completedMainMissions);
  const completedMainMissions = hasMainCount
    ? Math.max(0, Math.min(100, Math.floor(p.completedMainMissions as number)))
    : 0;
  let rankIndex = 0;
  if (hasMainCount) {
    rankIndex = computeRankFromMainMissions(completedMainMissions).rankIndex;
  } else if (typeof p.rankIndex === 'number' && Number.isFinite(p.rankIndex)) {
    rankIndex = Math.max(0, Math.min(3, Math.floor(p.rankIndex)));
  } else if (typeof p.rank === 'string') {
    const idx = RANKS.indexOf(p.rank as (typeof RANKS)[number]);
    if (idx >= 0) rankIndex = idx;
  }
  const rank = RANKS[Math.min(rankIndex, RANKS.length - 1)];

  return {
    playerId: p.playerId.trim(),
    displayName,
    x: p.x,
    y: p.y,
    z: p.z,
    rotationY,
    isMoving: Boolean(p.isMoving),
    avatarAppearance: sanitizeLoadout(p.avatarAppearance),
    heldItem: typeof p.heldItem === 'string' ? (p.heldItem as CarryItemId) : null,
    ridingVehicle: typeof p.ridingVehicle === 'string' ? (p.ridingVehicle as VehicleId) : null,
    rankIndex,
    rank,
    completedMainMissions,
    lastSeenAt: Date.now(),
  };
}

function buildAppearanceSignature(
  displayName: string,
  eq: EquippedLoadout,
  heldItem: CarryItemId | null,
  ridingVehicle: VehicleId | null,
  rankIndex: number,
): string {
  return `${displayName}|${getAvatarAppearanceSignature(eq)}|${heldItem ?? ''}|${ridingVehicle ?? ''}|${rankIndex}`;
}

export function useMultiplayerWorldSync(params: {
  enabled: boolean;
  state: PersistedGameState;
  localTransformRef: React.MutableRefObject<LocalWorldTransformSample>;
}) {
  const { enabled, state, localTransformRef } = params;

  const remotePlayersRef = useRef<Map<PlayerId, RemotePlayerSyncState>>(new Map());
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [connectionStatus, setConnectionStatus] = useState<SupabaseConnectionStatus>('idle');

  const stateRef = useRef(state);
  stateRef.current = state;

  const channelRef = useRef<RealtimeChannel | null>(null);
  const isSubscribedRef = useRef(false);

  const localPlayer = getLocalPlayer(state);
  const localAppearanceSig = buildAppearanceSignature(
    localPlayer.displayName,
    localPlayer.avatarAppearance,
    localPlayer.heldItem,
    localPlayer.ridingVehicle,
    state.rankIndex,
  );

  const channelName = getZoneMultiplayerChannelName(
    state.multiplayer,
    state.currentRegion,
    state.currentZone,
  );

  // Helper to construct fresh local payload for Broadcast & Presence track
  const buildLocalPayload = (): PlayerRealtimePayload => {
    const st = stateRef.current;
    const lp = getLocalPlayer(st);
    const t = localTransformRef.current;
    const rankProgress = computeRankFromMainMissions(st.completedMainMissions);
    const safeRankIdx = rankProgress.rankIndex;
    return {
      playerId: st.localPlayerId,
      displayName: lp.displayName,
      x: t.ready ? t.x : 0,
      y: t.ready ? t.y : 0,
      z: t.ready ? t.z : 0,
      rotationY: t.ready ? t.rotationY : 0,
      isMoving: t.ready ? t.isMoving : false,
      avatarAppearance: lp.avatarAppearance,
      heldItem: lp.heldItem,
      ridingVehicle: lp.ridingVehicle,
      rankIndex: safeRankIdx,
      rank: RANKS[Math.min(safeRankIdx, RANKS.length - 1)],
      completedMainMissions: rankProgress.completedMainMissions,
      ts: Date.now(),
    };
  };

  // Re-track Presence immediately when local avatar cosmetics, name, held item, or vehicle change
  useEffect(() => {
    if (!enabled || !isSubscribedRef.current || !channelRef.current) return;
    const payload = buildLocalPayload();
    void channelRef.current.track(payload);
    void channelRef.current.send({
      type: 'broadcast',
      event: 'player_state',
      payload,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, localAppearanceSig]);

  // Manage Supabase Realtime Channel lifecycle (Presence + 15Hz Broadcast)
  useEffect(() => {
    remotePlayersRef.current.clear();
    localTransformRef.current.ready = false;

    if (!enabled) {
      isSubscribedRef.current = false;
      channelRef.current = null;
      setOnlineCount(1);
      setConnectionStatus('idle');
      return;
    }

    let disposed = false;
    const localPlayerId = stateRef.current.localPlayerId;
    setConnectionStatus('connecting');
    setOnlineCount(1);

    const channel = supabase.channel(channelName, {
      config: {
        broadcast: { self: false },
        presence: { key: localPlayerId },
      },
    });
    channelRef.current = channel;

    const refreshOnlineCount = () => {
      if (disposed) return;
      const presenceState = channel.presenceState();
      const presenceIds = new Set<string>(Object.keys(presenceState));
      presenceIds.add(localPlayerId);
      remotePlayersRef.current.forEach((_val, pid) => {
        presenceIds.add(pid);
      });
      setOnlineCount(Math.max(1, presenceIds.size));
    };

    const hydrateFromPresenceEntries = (entries: unknown[]) => {
      for (const entry of entries) {
        const parsed = parseRemotePayload(entry);
        if (!parsed || parsed.playerId === localPlayerId) continue;
        const existing = remotePlayersRef.current.get(parsed.playerId);
        // Preserve fresher broadcast coordinates if we already received a newer movement packet
        if (existing && Date.now() - existing.lastSeenAt < 3500) {
          remotePlayersRef.current.set(parsed.playerId, {
            ...existing,
            displayName: parsed.displayName,
            avatarAppearance: parsed.avatarAppearance,
            heldItem: parsed.heldItem,
            ridingVehicle: parsed.ridingVehicle,
            rankIndex: parsed.rankIndex,
            rank: parsed.rank,
            completedMainMissions: parsed.completedMainMissions,
            lastSeenAt: Date.now(),
          });
        } else {
          remotePlayersRef.current.set(parsed.playerId, parsed);
        }
      }
    };

    // 1. Presence sync (initial roster + reconciliation after reconnect/leave)
    channel.on('presence', { event: 'sync' }, () => {
      if (disposed) return;
      const presenceMap = channel.presenceState();
      const presentKeys = new Set<string>(Object.keys(presenceMap));

      // Remove any remote player who is no longer in Presence (after grace window)
      remotePlayersRef.current.forEach((val, pid) => {
        if (!presentKeys.has(pid) && Date.now() - val.lastSeenAt > 4000) {
          remotePlayersRef.current.delete(pid);
        }
      });

      Object.values(presenceMap).forEach((entries) => {
        if (Array.isArray(entries)) {
          hydrateFromPresenceEntries(entries);
        }
      });

      refreshOnlineCount();
    });

    // 2. Presence join (new player enters this server/zone)
    channel.on('presence', { event: 'join' }, ({ newPresences }) => {
      if (disposed) return;
      if (Array.isArray(newPresences)) {
        hydrateFromPresenceEntries(newPresences);
      }
      refreshOnlineCount();
      // Immediately send our fresh transform so the joining player sees our exact live position
      if (isSubscribedRef.current && localTransformRef.current.ready) {
        void channel.send({
          type: 'broadcast',
          event: 'player_state',
          payload: buildLocalPayload(),
        });
      }
    });

    // 3. Presence leave (player exits map, switches zone, or closes browser tab)
    channel.on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
      if (disposed) return;
      const presenceMap = channel.presenceState();

      if (key && key !== localPlayerId && !presenceMap[key]) {
        remotePlayersRef.current.delete(key);
      }

      if (Array.isArray(leftPresences)) {
        for (const entry of leftPresences) {
          const pid =
            entry && typeof entry === 'object' && 'playerId' in entry
              ? String((entry as { playerId?: unknown }).playerId ?? '')
              : '';
          if (pid && pid !== localPlayerId && !presenceMap[pid]) {
            remotePlayersRef.current.delete(pid);
          }
        }
      }

      refreshOnlineCount();
    });

    // 4. High-frequency (~15Hz) player position, rotation & appearance broadcasts
    channel.on('broadcast', { event: 'player_state' }, ({ payload }) => {
      if (disposed) return;
      const parsed = parseRemotePayload(payload);
      if (!parsed || parsed.playerId === localPlayerId) return;

      const isNew = !remotePlayersRef.current.has(parsed.playerId);
      remotePlayersRef.current.set(parsed.playerId, parsed);
      if (isNew) {
        refreshOnlineCount();
      }
    });

    let trackedRealTransform = false;

    channel.subscribe((status) => {
      if (disposed) return;
      if (status === 'SUBSCRIBED') {
        isSubscribedRef.current = true;
        setConnectionStatus('connected');
        const initialPayload = buildLocalPayload();
        trackedRealTransform = localTransformRef.current.ready;
        void channel.track(initialPayload);
        refreshOnlineCount();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        isSubscribedRef.current = false;
        setConnectionStatus('error');
      } else if (status === 'CLOSED') {
        isSubscribedRef.current = false;
      }
    });

    // 15 Hz Broadcast loop + stale remote cleanup
    let lastSentX = Number.NaN;
    let lastSentY = Number.NaN;
    let lastSentZ = Number.NaN;
    let lastSentYaw = Number.NaN;
    let lastSentMoving = false;
    let lastSentSig = '';
    let lastSentAt = 0;

    const broadcastTimer = window.setInterval(() => {
      if (disposed || !isSubscribedRef.current) return;
      const t = localTransformRef.current;
      if (!t.ready) return;

      const now = Date.now();
      const lp = getLocalPlayer(stateRef.current);
      const currentSig = buildAppearanceSignature(
        lp.displayName,
        lp.avatarAppearance,
        lp.heldItem,
        lp.ridingVehicle,
        stateRef.current.rankIndex,
      );

      const movedEnough =
        !Number.isFinite(lastSentX) ||
        Math.abs(t.x - lastSentX) > 0.015 ||
        Math.abs(t.y - lastSentY) > 0.015 ||
        Math.abs(t.z - lastSentZ) > 0.015 ||
        Math.abs(t.rotationY - lastSentYaw) > 0.02 ||
        t.isMoving !== lastSentMoving ||
        currentSig !== lastSentSig;

      if (movedEnough || now - lastSentAt >= HEARTBEAT_IDLE_MS) {
        const payload = buildLocalPayload();
        lastSentX = payload.x;
        lastSentY = payload.y;
        lastSentZ = payload.z;
        lastSentYaw = payload.rotationY;
        lastSentMoving = payload.isMoving;
        lastSentSig = currentSig;
        lastSentAt = now;

        if (!trackedRealTransform) {
          trackedRealTransform = true;
          void channel.track(payload);
        }

        void channel.send({
          type: 'broadcast',
          event: 'player_state',
          payload,
        });
      }

      // Safety stale eviction if a socket vanished without a clean leave event
      let pruned = false;
      const presenceMap = channel.presenceState();
      remotePlayersRef.current.forEach((remote, pid) => {
        if (!presenceMap[pid] && now - remote.lastSeenAt > STALE_REMOTE_TIMEOUT_MS) {
          remotePlayersRef.current.delete(pid);
          pruned = true;
        }
      });
      if (pruned) {
        refreshOnlineCount();
      }
    }, BROADCAST_INTERVAL_MS);

    const handleBeforeUnload = () => {
      try {
        void channel.untrack();
      } catch {
        // Ignore unload errors
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      disposed = true;
      isSubscribedRef.current = false;
      window.clearInterval(broadcastTimer);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      remotePlayersRef.current.clear();
      try {
        void channel.untrack();
      } catch {
        // Ignore untrack errors
      }
      void supabase.removeChannel(channel);
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, channelName, state.localPlayerId]);

  return {
    remotePlayersRef,
    onlineCount,
    connectionStatus,
    channelName,
  };
}
