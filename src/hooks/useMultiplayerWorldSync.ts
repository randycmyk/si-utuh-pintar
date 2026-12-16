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
  getHouseProfileSignature,
  sanitizeHouseProfile,
} from '../data/houseProfiles';
import {
  RANKS,
  type CarryItemId,
  type EquippedLoadout,
  type HouseProfile,
  type PersistedGameState,
  type PlayerActionState,
  type PlayerId,
  type VehicleId,
} from '../types/game';
import {
  defaultLoadout,
  getLocalPlayer,
  getLocalPlayerHouseProfile,
} from '../utils/storage';
import { filterSafeChatText, type ChatVoiceLang } from '../utils/chatFilter';
import { cacheDailyRosterRecord, getLocalPlayDate } from '../utils/dailyPlaytime';
import { pickAvailablePlotIndex, TOTAL_HOUSING_PLOTS } from '../three/remoteHouses';

const BROADCAST_INTERVAL_MS = 67; // ~15 updates/second
const HEARTBEAT_IDLE_MS = 1200; // keep late-joiners synced even while standing still
const STALE_REMOTE_TIMEOUT_MS = 18000;

export interface LocalWorldTransformSample {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  isMoving: boolean;
  actionState: PlayerActionState;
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
  actionState: PlayerActionState;
  avatarAppearance: EquippedLoadout;
  heldItem: CarryItemId | null;
  ridingVehicle: VehicleId | null;
  rankIndex: number;
  rank: (typeof RANKS)[number];
  untilEvolutionStage: number;
  completedMainMissions: number;
  coins: number;
  todayPlaySeconds: number;
  assignedPlotIndex: number | null;
  houseProfile: HouseProfile;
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
  actionState?: PlayerActionState;
  avatarAppearance: EquippedLoadout;
  heldItem: CarryItemId | null;
  ridingVehicle: VehicleId | null;
  rankIndex?: number;
  rank?: (typeof RANKS)[number];
  untilEvolutionStage?: number;
  completedMainMissions?: number;
  coins?: number;
  todayPlaySeconds?: number;
  assignedPlotIndex?: number;
  houseProfile?: HouseProfile;
  ts: number;
}

export interface PlayerChatMessage {
  id: string;
  playerId: PlayerId;
  displayName: string;
  text: string;
  lang: ChatVoiceLang;
  x: number;
  y: number;
  z: number;
  isVoice: boolean;
  timestamp: number;
  isLocal?: boolean;
}

interface PlayerChatPayload {
  id?: string;
  playerId?: string;
  displayName?: string;
  text?: string;
  lang?: string;
  x?: number;
  y?: number;
  z?: number;
  isVoice?: boolean;
  ts?: number;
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

function parseActionState(raw: unknown, isMoving: boolean): PlayerActionState {
  if (
    raw === 'idle' ||
    raw === 'walk' ||
    raw === 'sprint' ||
    raw === 'jump' ||
    raw === 'sit' ||
    raw === 'wave' ||
    raw === 'cheer'
  ) {
    return raw;
  }
  return isMoving ? 'walk' : 'idle';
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
      : 'Player';

  const hasMainCount =
    typeof p.completedMainMissions === 'number' && Number.isFinite(p.completedMainMissions);
  const completedMainMissions = hasMainCount
    ? Math.max(0, Math.min(100, Math.floor(p.completedMainMissions as number)))
    : 0;
  const coins =
    typeof p.coins === 'number' && Number.isFinite(p.coins)
      ? Math.max(0, Math.floor(p.coins))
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
  const untilEvolutionStage =
    !hasMainCount &&
    typeof p.untilEvolutionStage === 'number' &&
    Number.isFinite(p.untilEvolutionStage)
      ? Math.max(0, Math.min(3, Math.floor(p.untilEvolutionStage)))
      : rankIndex;
  const moving = Boolean(p.isMoving);

  const assignedPlotIndex =
    typeof p.assignedPlotIndex === 'number' &&
    Number.isInteger(p.assignedPlotIndex) &&
    p.assignedPlotIndex >= 0 &&
    p.assignedPlotIndex < TOTAL_HOUSING_PLOTS
      ? p.assignedPlotIndex
      : null;

  const cleanPid = p.playerId.trim();
  const houseProfile = sanitizeHouseProfile(p.houseProfile, cleanPid, rankIndex);
  const todayPlaySeconds =
    typeof p.todayPlaySeconds === 'number' && Number.isFinite(p.todayPlaySeconds)
      ? Math.max(0, Math.floor(p.todayPlaySeconds))
      : 0;

  return {
    playerId: cleanPid,
    displayName,
    x: p.x,
    y: p.y,
    z: p.z,
    rotationY,
    isMoving: moving,
    actionState: parseActionState(p.actionState, moving),
    avatarAppearance: sanitizeLoadout(p.avatarAppearance),
    heldItem: typeof p.heldItem === 'string' ? (p.heldItem as CarryItemId) : null,
    ridingVehicle: typeof p.ridingVehicle === 'string' ? (p.ridingVehicle as VehicleId) : null,
    rankIndex,
    rank,
    untilEvolutionStage,
    completedMainMissions,
    coins,
    todayPlaySeconds,
    assignedPlotIndex,
    houseProfile,
    lastSeenAt: Date.now(),
  };
}

function buildAppearanceSignature(
  displayName: string,
  eq: EquippedLoadout,
  heldItem: CarryItemId | null,
  ridingVehicle: VehicleId | null,
  rankIndex: number,
  completedMainMissions: number,
  coins: number,
  assignedPlotIndex: number,
  houseProfile: HouseProfile,
): string {
  return `${displayName}|${getAvatarAppearanceSignature(eq)}|${heldItem ?? ''}|${ridingVehicle ?? ''}|${rankIndex}|${completedMainMissions}|${coins}|${assignedPlotIndex}|${getHouseProfileSignature(houseProfile)}`;
}

function parseIncomingChatPayload(raw: unknown): PlayerChatMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as PlayerChatPayload;
  if (typeof p.playerId !== 'string' || !p.playerId.trim()) return null;
  if (typeof p.text !== 'string' || !p.text.trim()) return null;

  const isVoice = Boolean(p.isVoice);
  // Defensive local filtering so untrusted clients can never bypass kid-safe filter
  const safety = filterSafeChatText(p.text, isVoice);
  if (!safety.allowed || !safety.filteredText) return null;

  const displayName =
    typeof p.displayName === 'string' && p.displayName.trim().length > 0
      ? p.displayName.trim().slice(0, 20)
      : 'Player';
  const lang: ChatVoiceLang = p.lang === 'en-US' ? 'en-US' : 'id-ID';
  const x = typeof p.x === 'number' && Number.isFinite(p.x) ? p.x : 0;
  const y = typeof p.y === 'number' && Number.isFinite(p.y) ? p.y : 0;
  const z = typeof p.z === 'number' && Number.isFinite(p.z) ? p.z : 0;
  const timestamp =
    typeof p.ts === 'number' && Number.isFinite(p.ts) ? p.ts : Date.now();
  const id =
    typeof p.id === 'string' && p.id.trim().length > 0
      ? p.id.trim().slice(0, 64)
      : `chat_${p.playerId}_${timestamp}`;

  return {
    id,
    playerId: p.playerId.trim(),
    displayName,
    text: safety.filteredText,
    lang,
    x,
    y,
    z,
    isVoice,
    timestamp,
    isLocal: false,
  };
}

export function useMultiplayerWorldSync(params: {
  enabled: boolean;
  state: PersistedGameState;
  localTransformRef: React.MutableRefObject<LocalWorldTransformSample>;
  localPlaySecondsRef: React.MutableRefObject<number>;
  onPlayerChat?: (message: PlayerChatMessage) => void;
}) {
  const { enabled, state, localTransformRef, localPlaySecondsRef, onPlayerChat } = params;

  const remotePlayersRef = useRef<Map<PlayerId, RemotePlayerSyncState>>(new Map());
  const localAssignedPlotIndexRef = useRef<number>(0);
  const [localAssignedPlotIndex, setLocalAssignedPlotIndex] = useState<number>(0);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [connectionStatus, setConnectionStatus] = useState<SupabaseConnectionStatus>('idle');

  const stateRef = useRef(state);
  stateRef.current = state;

  const onPlayerChatRef = useRef(onPlayerChat);
  onPlayerChatRef.current = onPlayerChat;

  const channelRef = useRef<RealtimeChannel | null>(null);
  const isSubscribedRef = useRef(false);

  const localPlayer = getLocalPlayer(state);
  const localHouseProfile = getLocalPlayerHouseProfile(state);
  const localAppearanceSig = buildAppearanceSignature(
    localPlayer.displayName,
    localPlayer.avatarAppearance,
    localPlayer.heldItem,
    localPlayer.ridingVehicle,
    state.rankIndex,
    state.completedMainMissions,
    state.coins,
    localAssignedPlotIndex,
    localHouseProfile,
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
    const houseProfile = sanitizeHouseProfile(lp.houseProfile, st.localPlayerId, safeRankIdx);
    return {
      playerId: st.localPlayerId,
      displayName: lp.displayName,
      x: t.ready ? t.x : 0,
      y: t.ready ? t.y : 0,
      z: t.ready ? t.z : 0,
      rotationY: t.ready ? t.rotationY : 0,
      isMoving: t.ready ? t.isMoving : false,
      actionState: t.ready ? t.actionState : 'idle',
      avatarAppearance: lp.avatarAppearance,
      heldItem: lp.heldItem,
      ridingVehicle: lp.ridingVehicle,
      rankIndex: safeRankIdx,
      rank: RANKS[Math.min(safeRankIdx, RANKS.length - 1)],
      untilEvolutionStage: safeRankIdx,
      completedMainMissions: rankProgress.completedMainMissions,
      coins: st.coins,
      todayPlaySeconds: Math.max(0, Math.floor(localPlaySecondsRef.current || 0)),
      assignedPlotIndex: localAssignedPlotIndexRef.current,
      houseProfile,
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
      localAssignedPlotIndexRef.current = 0;
      setLocalAssignedPlotIndex(0);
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

    /**
     * Guarantees our local player holds a unique plot index (0..7) not taken by any other online player.
     * On simultaneous join collisions, lexicographically smaller playerId keeps the plot and the other moves immediately.
     */
    const reconcileLocalPlot = (shouldRetrack: boolean): number => {
      const takenByHigherPriority = new Set<number>();
      const takenByAnyoneElse = new Set<number>();

      const inspectOther = (otherId: string, plotIdx: number | null) => {
        if (!otherId || otherId === localPlayerId) return;
        if (plotIdx === null || plotIdx < 0 || plotIdx >= TOTAL_HOUSING_PLOTS) return;
        takenByAnyoneElse.add(plotIdx);
        if (otherId.localeCompare(localPlayerId) < 0) {
          takenByHigherPriority.add(plotIdx);
        }
      };

      const presenceMap = channel.presenceState();
      Object.values(presenceMap).forEach((entries) => {
        if (!Array.isArray(entries)) return;
        for (const entry of entries) {
          const parsed = parseRemotePayload(entry);
          if (parsed) inspectOther(parsed.playerId, parsed.assignedPlotIndex);
        }
      });
      remotePlayersRef.current.forEach((remote) => {
        inspectOther(remote.playerId, remote.assignedPlotIndex);
      });

      const currentPlot = localAssignedPlotIndexRef.current;
      const validCurrent =
        Number.isInteger(currentPlot) &&
        currentPlot >= 0 &&
        currentPlot < TOTAL_HOUSING_PLOTS;

      let nextPlot = currentPlot;
      if (!validCurrent || takenByHigherPriority.has(currentPlot)) {
        nextPlot = pickAvailablePlotIndex(localPlayerId, takenByAnyoneElse, null);
      } else if (!shouldRetrack && takenByAnyoneElse.has(currentPlot)) {
        // Fresh join: avoid picking a plot already occupied by an existing player in the room
        nextPlot = pickAvailablePlotIndex(localPlayerId, takenByAnyoneElse, null);
      }

      if (nextPlot !== localAssignedPlotIndexRef.current) {
        localAssignedPlotIndexRef.current = nextPlot;
        setLocalAssignedPlotIndex(nextPlot);
        if (shouldRetrack && isSubscribedRef.current) {
          const updatedPayload = buildLocalPayload();
          void channel.track(updatedPayload);
          void channel.send({
            type: 'broadcast',
            event: 'player_state',
            payload: updatedPayload,
          });
        }
      }
      return nextPlot;
    };

    const recordRemoteDailyPlaytime = (remote: RemotePlayerSyncState) => {
      if (remote.todayPlaySeconds <= 0) return;
      cacheDailyRosterRecord({
        playerId: remote.playerId,
        displayName: remote.displayName,
        rank: remote.rank,
        rankIndex: remote.rankIndex,
        playDate: getLocalPlayDate(),
        totalSeconds: remote.todayPlaySeconds,
      });
    };

    const hydrateFromPresenceEntries = (entries: unknown[]) => {
      for (const entry of entries) {
        const parsed = parseRemotePayload(entry);
        if (!parsed || parsed.playerId === localPlayerId) continue;
        const existing = remotePlayersRef.current.get(parsed.playerId);
        // Preserve fresher broadcast coordinates if we already received a newer movement packet
        if (existing && Date.now() - existing.lastSeenAt < 3500) {
          const merged: RemotePlayerSyncState = {
            ...existing,
            displayName: parsed.displayName,
            avatarAppearance: parsed.avatarAppearance,
            heldItem: parsed.heldItem,
            ridingVehicle: parsed.ridingVehicle,
            rankIndex: parsed.rankIndex,
            rank: parsed.rank,
            untilEvolutionStage: parsed.untilEvolutionStage,
            completedMainMissions: parsed.completedMainMissions,
            coins: parsed.coins,
            todayPlaySeconds: Math.max(existing.todayPlaySeconds, parsed.todayPlaySeconds),
            assignedPlotIndex: parsed.assignedPlotIndex ?? existing.assignedPlotIndex,
            houseProfile: parsed.houseProfile,
            lastSeenAt: Date.now(),
          };
          remotePlayersRef.current.set(parsed.playerId, merged);
          recordRemoteDailyPlaytime(merged);
        } else {
          remotePlayersRef.current.set(parsed.playerId, parsed);
          recordRemoteDailyPlaytime(parsed);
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

      reconcileLocalPlot(true);
      refreshOnlineCount();
    });

    // 2. Presence join (new player enters this server/zone)
    channel.on('presence', { event: 'join' }, ({ newPresences }) => {
      if (disposed) return;
      if (Array.isArray(newPresences)) {
        hydrateFromPresenceEntries(newPresences);
      }
      reconcileLocalPlot(true);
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

      const existing = remotePlayersRef.current.get(parsed.playerId);
      const isNew = !existing;
      if (existing && parsed.todayPlaySeconds < existing.todayPlaySeconds) {
        parsed.todayPlaySeconds = existing.todayPlaySeconds;
      }
      remotePlayersRef.current.set(parsed.playerId, parsed);
      if (isNew || Math.floor(parsed.todayPlaySeconds / 15) !== Math.floor((existing?.todayPlaySeconds ?? 0) / 15)) {
        recordRemoteDailyPlaytime(parsed);
      }
      if (isNew) {
        refreshOnlineCount();
      }
    });

    // 5. Real-time Player Chat & Voice-to-Chat broadcasts (with strict local safety check)
    channel.on('broadcast', { event: 'player_chat' }, ({ payload }) => {
      if (disposed) return;
      const msg = parseIncomingChatPayload(payload);
      if (!msg || msg.playerId === localPlayerId) return;
      onPlayerChatRef.current?.(msg);
    });

    let trackedRealTransform = false;

    channel.subscribe((status) => {
      if (disposed) return;
      if (status === 'SUBSCRIBED') {
        isSubscribedRef.current = true;
        setConnectionStatus('connected');
        reconcileLocalPlot(false);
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
    let lastSentAction: PlayerActionState = 'idle';
    let lastSentSig = '';
    let lastSentAt = 0;
    let lastPresencePlayBucket = -1;

    const broadcastTimer = window.setInterval(() => {
      if (disposed || !isSubscribedRef.current) return;
      const t = localTransformRef.current;
      if (!t.ready) return;

      const now = Date.now();
      const lp = getLocalPlayer(stateRef.current);
      const currentHouseProfile = getLocalPlayerHouseProfile(stateRef.current);
      const currentSig = buildAppearanceSignature(
        lp.displayName,
        lp.avatarAppearance,
        lp.heldItem,
        lp.ridingVehicle,
        stateRef.current.rankIndex,
        stateRef.current.completedMainMissions,
        stateRef.current.coins,
        localAssignedPlotIndexRef.current,
        currentHouseProfile,
      );

      const movedEnough =
        !Number.isFinite(lastSentX) ||
        Math.abs(t.x - lastSentX) > 0.015 ||
        Math.abs(t.y - lastSentY) > 0.015 ||
        Math.abs(t.z - lastSentZ) > 0.015 ||
        Math.abs(t.rotationY - lastSentYaw) > 0.02 ||
        t.isMoving !== lastSentMoving ||
        t.actionState !== lastSentAction ||
        currentSig !== lastSentSig;

      if (movedEnough || now - lastSentAt >= HEARTBEAT_IDLE_MS) {
        const payload = buildLocalPayload();
        lastSentX = payload.x;
        lastSentY = payload.y;
        lastSentZ = payload.z;
        lastSentYaw = payload.rotationY;
        lastSentMoving = payload.isMoving;
        lastSentAction = payload.actionState ?? 'idle';
        lastSentSig = currentSig;
        lastSentAt = now;

        const playBucket = Math.floor((payload.todayPlaySeconds ?? 0) / 15);
        if (!trackedRealTransform || playBucket !== lastPresencePlayBucket) {
          trackedRealTransform = true;
          lastPresencePlayBucket = playBucket;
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

  // Send filtered player chat/voice message to everyone in the same server/zone channel
  const sendPlayerChat = (
    cleanText: string,
    lang: ChatVoiceLang,
    isVoice: boolean,
  ): PlayerChatMessage => {
    const st = stateRef.current;
    const lp = getLocalPlayer(st);
    const t = localTransformRef.current;
    const now = Date.now();
    const id = `chat_${st.localPlayerId}_${now}_${Math.floor(Math.random() * 9999)}`;
    const payload: PlayerChatPayload = {
      id,
      playerId: st.localPlayerId,
      displayName: lp.displayName,
      text: cleanText,
      lang,
      x: t.ready ? t.x : 0,
      y: t.ready ? t.y : 0,
      z: t.ready ? t.z : 0,
      isVoice,
      ts: now,
    };

    if (enabled && isSubscribedRef.current && channelRef.current) {
      void channelRef.current.send({
        type: 'broadcast',
        event: 'player_chat',
        payload,
      });
    }

    return {
      id,
      playerId: st.localPlayerId,
      displayName: lp.displayName,
      text: cleanText,
      lang,
      x: payload.x ?? 0,
      y: payload.y ?? 0,
      z: payload.z ?? 0,
      isVoice,
      timestamp: now,
      isLocal: true,
    };
  };

  return {
    remotePlayersRef,
    localAssignedPlotIndex,
    localAssignedPlotIndexRef,
    onlineCount,
    connectionStatus,
    channelName,
    sendPlayerChat,
  };
}
