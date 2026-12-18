import { computeRankFromMainMissions, VALID_REGION_IDS } from '../data/regions';
import {
  DEFAULT_STARTER_BODY,
  DEFAULT_STARTER_FACE,
  DEFAULT_STARTER_HAIR,
  DEFAULT_STARTER_HAIR_COLOR,
  DEFAULT_STARTER_OUTFIT_COMBO,
  sanitizeStarterFields,
} from '../data/starterAvatar';
import {
  CARRY_ITEMS,
  defaultVehiclePositions,
  getInteriorDimensions,
  INTERIOR_ROOMS,
  VEHICLES,
  WORLD_ITEM_SPAWNS,
  WORLD_QUESTS,
} from '../data/world';
import {
  createDefaultHouseProfile,
  getHouseInteriorDef,
  sanitizeHouseProfile,
} from '../data/houseProfiles';
import { gameToWorld, isInsideOrganicIsland } from '../three/terrain';
import {
  CarryItemId,
  EquippedLoadout,
  FamilyMemberId,
  HouseProfile,
  InputMode,
  MultiplayerConfig,
  MultiplayerServerId,
  PersistedGameState,
  PlayMode,
  PlayerHomeState,
  PlayerId,
  PlayerRecord,
  STORAGE_KEY,
  VehicleId,
  WORLD_SCALE_VERSION,
  WorldItemInstance,
  WorldQuestId,
  ZoneId,
} from '../types/game';

export const DEFAULT_LOCAL_PLAYER_ID: PlayerId = 'player_local_1';
export const DEFAULT_PLAYER_DISPLAY_NAME = 'Explorer';
export const DEFAULT_PLAYER_X = 960;
export const DEFAULT_PLAYER_Y = 2160;
const LEGACY_STORAGE_KEY = 'si_utuh_pintar_v1_state';
const PLAYER_IDENTITY_KEY = 'si_utuh_pintar_player_identity';
const VALID_ZONES: ZoneId[] = ['outside', 'house', 'school', 'market'];

export interface StoredPlayerIdentity {
  playerId: PlayerId;
  displayName: string;
  multiplayer: MultiplayerConfig;
  hasCreatedCharacter?: boolean;
  starterAppearance?: Pick<
    EquippedLoadout,
    'starterBody' | 'starterHair' | 'starterHairColor' | 'starterOutfitCombo' | 'starterFace'
  >;
  houseProfile?: HouseProfile;
}

export function defaultMultiplayerConfig(): MultiplayerConfig {
  return {
    mode: 'solo',
    serverId: 'server_1',
    privateRoomCode: '',
  };
}

export function sanitizeMultiplayerConfig(raw?: Partial<MultiplayerConfig> | null): MultiplayerConfig {
  const mode: PlayMode = raw?.mode === 'multiplayer' ? 'multiplayer' : 'solo';
  const serverId: MultiplayerServerId = raw?.serverId === 'server_2' ? 'server_2' : 'server_1';
  const privateRoomCode =
    typeof raw?.privateRoomCode === 'string'
      ? raw.privateRoomCode
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, '')
          .slice(0, 16)
      : '';
  return { mode, serverId, privateRoomCode };
}

function generateUniquePlayerId(): PlayerId {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `player_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;
    }
  } catch {
    // Fallback below
  }
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36).slice(-4);
  return `player_${rand}${stamp}`;
}

export function loadOrCreatePlayerIdentity(): StoredPlayerIdentity {
  try {
    const raw = localStorage.getItem(PLAYER_IDENTITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredPlayerIdentity>;
      const validId =
        typeof parsed?.playerId === 'string' &&
        parsed.playerId.trim().length > 0 &&
        parsed.playerId !== DEFAULT_LOCAL_PLAYER_ID
          ? parsed.playerId.trim()
          : generateUniquePlayerId();
      const displayName =
        typeof parsed?.displayName === 'string' && parsed.displayName.trim().length > 0
          ? parsed.displayName.trim().slice(0, 20)
          : DEFAULT_PLAYER_DISPLAY_NAME;
      const hasCreatedCharacter =
        typeof parsed?.hasCreatedCharacter === 'boolean'
          ? parsed.hasCreatedCharacter
          : hasSavedProgress();
      const identity: StoredPlayerIdentity = {
        playerId: validId,
        displayName,
        multiplayer: sanitizeMultiplayerConfig(parsed?.multiplayer),
        hasCreatedCharacter,
        starterAppearance: sanitizeStarterFields(parsed?.starterAppearance),
        houseProfile: sanitizeHouseProfile(parsed?.houseProfile, validId, 0),
      };
      if (
        validId !== parsed?.playerId ||
        !parsed?.houseProfile ||
        typeof parsed?.hasCreatedCharacter !== 'boolean'
      ) {
        localStorage.setItem(PLAYER_IDENTITY_KEY, JSON.stringify(identity));
      }
      return identity;
    }
  } catch {
    // Ignore storage read errors
  }

  const newPlayerId = generateUniquePlayerId();
  const created: StoredPlayerIdentity = {
    playerId: newPlayerId,
    displayName: DEFAULT_PLAYER_DISPLAY_NAME,
    multiplayer: defaultMultiplayerConfig(),
    hasCreatedCharacter: hasSavedProgress(),
    starterAppearance: sanitizeStarterFields(),
    houseProfile: createDefaultHouseProfile(newPlayerId, 0),
  };
  try {
    localStorage.setItem(PLAYER_IDENTITY_KEY, JSON.stringify(created));
  } catch {
    // Ignore storage write errors
  }
  return created;
}

export function savePlayerIdentity(identity: StoredPlayerIdentity): void {
  try {
    let existingStarter: StoredPlayerIdentity['starterAppearance'];
    let existingHouse: HouseProfile | undefined;
    let existingCreated: boolean | undefined;
    if (
      !identity.starterAppearance ||
      !identity.houseProfile ||
      typeof identity.hasCreatedCharacter !== 'boolean'
    ) {
      const raw = localStorage.getItem(PLAYER_IDENTITY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredPlayerIdentity>;
        if (parsed?.starterAppearance) {
          existingStarter = sanitizeStarterFields(parsed.starterAppearance);
        }
        if (parsed?.houseProfile) {
          existingHouse = sanitizeHouseProfile(parsed.houseProfile, identity.playerId, 0);
        }
        if (typeof parsed?.hasCreatedCharacter === 'boolean') {
          existingCreated = parsed.hasCreatedCharacter;
        }
      }
    }
    localStorage.setItem(
      PLAYER_IDENTITY_KEY,
      JSON.stringify({
        playerId: identity.playerId,
        displayName: identity.displayName.trim().slice(0, 20) || DEFAULT_PLAYER_DISPLAY_NAME,
        multiplayer: sanitizeMultiplayerConfig(identity.multiplayer),
        hasCreatedCharacter:
          typeof identity.hasCreatedCharacter === 'boolean'
            ? identity.hasCreatedCharacter
            : existingCreated ?? false,
        starterAppearance: sanitizeStarterFields(identity.starterAppearance ?? existingStarter),
        houseProfile: identity.houseProfile ?? existingHouse ?? createDefaultHouseProfile(identity.playerId, 0),
      }),
    );
  } catch {
    // Ignore storage write errors
  }
}

export function createDefaultWorldItems(): WorldItemInstance[] {
  return WORLD_ITEM_SPAWNS.map((s) => ({
    id: s.id,
    itemId: s.itemId,
    originZone: s.zone,
    originPosition: { x: s.x, y: s.y },
    heldByPlayerId: null,
  }));
}

export function getLocalPlayer(state: PersistedGameState): PlayerRecord {
  const existing = state.players?.[state.localPlayerId];
  if (existing) {
    if (!existing.houseProfile) {
      return {
        ...existing,
        houseProfile: createDefaultHouseProfile(existing.playerId, state.rankIndex ?? 0),
      };
    }
    return existing;
  }
  const pid = state.localPlayerId || DEFAULT_LOCAL_PLAYER_ID;
  return {
    playerId: pid,
    displayName: DEFAULT_PLAYER_DISPLAY_NAME,
    heldItem: state.heldItem ?? null,
    heldWorldItemId: null,
    avatarAppearance: state.equippedLoadout,
    houseProfile: createDefaultHouseProfile(pid, state.rankIndex ?? 0),
    currentZone: state.currentZone,
    x: state.playerX,
    y: state.playerY,
    ridingVehicle: state.ridingVehicle,
    untilTouchCount: 0,
  };
}

export function getLocalPlayerHouseProfile(state: PersistedGameState): HouseProfile {
  const lp = getLocalPlayer(state);
  return sanitizeHouseProfile(lp.houseProfile, lp.playerId, state.rankIndex ?? 0);
}

export function formatPlayerText(text: string, displayName: string): string {
  const clean = displayName.trim() || DEFAULT_PLAYER_DISPLAY_NAME;
  return text.replace(/\bKenzo\b/g, clean);
}

export function createDefaultPlayerHome(playerId: PlayerId): PlayerHomeState {
  return {
    ownerPlayerId: playerId,
    homeVisitCount: 0,
    lastVisitedAt: null,
    dadTalkCount: 0,
    momTalkCount: 0,
    lastHomeBonusVisit: 0,
  };
}

export function getLocalPlayerHome(state: PersistedGameState): PlayerHomeState {
  const pid = state.localPlayerId || DEFAULT_LOCAL_PLAYER_ID;
  return state.playerHomes?.[pid] ?? createDefaultPlayerHome(pid);
}

export function recordPlayerHomeVisit(
  state: PersistedGameState,
  playerId: PlayerId,
): PersistedGameState {
  const existing = state.playerHomes?.[playerId] ?? createDefaultPlayerHome(playerId);
  const nextHome: PlayerHomeState = {
    ...existing,
    ownerPlayerId: playerId,
    homeVisitCount: existing.homeVisitCount + 1,
    lastVisitedAt: getTodayStr(),
  };
  return {
    ...state,
    playerHomes: {
      ...(state.playerHomes ?? {}),
      [playerId]: nextHome,
    },
  };
}

export function recordFamilyTalk(
  state: PersistedGameState,
  playerId: PlayerId,
  memberId: FamilyMemberId,
): PersistedGameState {
  const existing = state.playerHomes?.[playerId] ?? createDefaultPlayerHome(playerId);
  const nextHome: PlayerHomeState = {
    ...existing,
    ownerPlayerId: playerId,
    dadTalkCount: memberId === 'dad' ? existing.dadTalkCount + 1 : existing.dadTalkCount,
    momTalkCount: memberId === 'mom' ? existing.momTalkCount + 1 : existing.momTalkCount,
  };
  return {
    ...state,
    playerHomes: {
      ...(state.playerHomes ?? {}),
      [playerId]: nextHome,
    },
  };
}

/**
 * Pure multiplayer-ready state updater for any playerId.
 * Keeps top-level convenience mirrors in sync when updating localPlayerId.
 */
export function withUpdatedPlayer(
  state: PersistedGameState,
  playerId: PlayerId,
  patch: Partial<PlayerRecord>,
): PersistedGameState {
  const basePlayer =
    state.players[playerId] ??
    (playerId === state.localPlayerId
      ? getLocalPlayer(state)
      : {
          playerId,
          displayName: `Player ${playerId.slice(-4)}`,
          heldItem: null,
          heldWorldItemId: null,
          avatarAppearance: defaultLoadout(),
          currentZone: 'outside' as ZoneId,
          x: DEFAULT_PLAYER_X,
          y: DEFAULT_PLAYER_Y,
          ridingVehicle: null,
          untilTouchCount: 0,
        });

  const nextPlayer: PlayerRecord = {
    ...basePlayer,
    ...patch,
    playerId,
  };

  const nextPlayers: Record<PlayerId, PlayerRecord> = {
    ...state.players,
    [playerId]: nextPlayer,
  };

  if (playerId !== state.localPlayerId) {
    return {
      ...state,
      players: nextPlayers,
    };
  }

  return {
    ...state,
    players: nextPlayers,
    heldItem: nextPlayer.heldItem,
    equippedLoadout: nextPlayer.avatarAppearance,
    currentZone: nextPlayer.currentZone,
    playerX: nextPlayer.x,
    playerY: nextPlayer.y,
    ridingVehicle: nextPlayer.ridingVehicle,
  };
}

/**
 * Claims an available world item (heldByPlayerId === null) for `playerId`
 * and automatically returns any item previously held by `playerId` to its origin.
 */
export function pickupWorldItemForPlayer(
  state: PersistedGameState,
  playerId: PlayerId,
  worldItemId: string,
): {
  nextState: PersistedGameState;
  previousItem: CarryItemId | null;
  pickedItem: CarryItemId | null;
} {
  const target = state.worldItems.find((w) => w.id === worldItemId);
  if (!target) {
    return { nextState: state, previousItem: null, pickedItem: null };
  }
  // Reject if another player currently holds this exact world item instance
  if (target.heldByPlayerId !== null && target.heldByPlayerId !== playerId) {
    return { nextState: state, previousItem: null, pickedItem: null };
  }

  const player = state.players[playerId] ?? getLocalPlayer(state);
  const previousItem = player.heldItem;

  const nextWorldItems = state.worldItems.map((w) => {
    if (w.id === worldItemId) {
      return { ...w, heldByPlayerId: playerId };
    }
    if (w.heldByPlayerId === playerId) {
      return { ...w, heldByPlayerId: null };
    }
    return w;
  });

  const nextState = withUpdatedPlayer(
    { ...state, worldItems: nextWorldItems },
    playerId,
    {
      heldItem: target.itemId,
      heldWorldItemId: target.id,
    },
  );

  return { nextState, previousItem, pickedItem: target.itemId };
}

/**
 * Releases whatever world item `playerId` is holding back to its originZone & originPosition
 * (setting heldByPlayerId = null) without affecting any other player's held item.
 */
export function releaseHeldItemForPlayer(
  state: PersistedGameState,
  playerId: PlayerId,
): {
  nextState: PersistedGameState;
  releasedItem: CarryItemId | null;
  originZone: ZoneId | null;
} {
  const player = state.players[playerId] ?? getLocalPlayer(state);
  if (!player.heldItem) {
    return { nextState: state, releasedItem: null, originZone: null };
  }

  const heldRecord =
    state.worldItems.find(
      (w) =>
        (player.heldWorldItemId && w.id === player.heldWorldItemId) ||
        w.heldByPlayerId === playerId,
    ) ?? null;

  const nextWorldItems = state.worldItems.map((w) =>
    w.heldByPlayerId === playerId || (player.heldWorldItemId && w.id === player.heldWorldItemId)
      ? { ...w, heldByPlayerId: null }
      : w,
  );

  const nextState = withUpdatedPlayer(
    { ...state, worldItems: nextWorldItems },
    playerId,
    {
      heldItem: null,
      heldWorldItemId: null,
    },
  );

  return {
    nextState,
    releasedItem: player.heldItem,
    originZone: heldRecord?.originZone ?? null,
  };
}

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getYesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_OWNED_ITEMS = [
  'body_standard',
  'outfit_classic',
  'pants_navy',
  'shoes_classic',
] as const;

export function defaultLoadout(): EquippedLoadout {
  return {
    face: null,
    body: 'body_standard',
    hair: null,
    hat: null,
    outfit: 'outfit_classic',
    pants: 'pants_navy',
    shoes: 'shoes_classic',
    accessory: null,
    backVfx: null,
    auraVfx: null,
    starterBody: DEFAULT_STARTER_BODY,
    starterHair: DEFAULT_STARTER_HAIR,
    starterHairColor: DEFAULT_STARTER_HAIR_COLOR,
    starterOutfitCombo: DEFAULT_STARTER_OUTFIT_COMBO,
    starterFace: DEFAULT_STARTER_FACE,
  };
}

export function defaultState(): PersistedGameState {
  const today = getTodayStr();
  const identity = loadOrCreatePlayerIdentity();
  const initialLoadout: EquippedLoadout = {
    ...defaultLoadout(),
    ...sanitizeStarterFields(identity.starterAppearance),
  };
  const localPlayerId = identity.playerId;
  const localPlayer: PlayerRecord = {
    playerId: localPlayerId,
    displayName: identity.displayName,
    heldItem: null,
    heldWorldItemId: null,
    avatarAppearance: initialLoadout,
    houseProfile: sanitizeHouseProfile(identity.houseProfile, localPlayerId, 0),
    currentZone: 'outside',
    x: DEFAULT_PLAYER_X,
    y: DEFAULT_PLAYER_Y,
    ridingVehicle: null,
    untilTouchCount: 0,
  };

  return {
    localPlayerId,
    players: {
      [localPlayerId]: localPlayer,
    },
    playerHomes: {
      [localPlayerId]: createDefaultPlayerHome(localPlayerId),
    },
    worldItems: createDefaultWorldItems(),
    multiplayer: identity.multiplayer,
    hasCreatedCharacter: Boolean(identity.hasCreatedCharacter),
    completedMainMissions: 0,
    completedMissionIds: [],
    rankIndex: 0,
    star: 1,
    missionsInStar: 0,
    totalMissions: 0,
    activeLessonIdx: 0,
    missionInProgress: false,
    missionMistakes: 0,
    missionShieldUsed: false,
    missionHintsUsed: 0,
    coins: 0,
    ownedItems: [...DEFAULT_OWNED_ITEMS],
    equippedLoadout: initialLoadout,
    dailyCount: 0,
    dailyDate: today,
    lastPlayedDate: today,
    dailyBonusClaimed: false,
    streak: 0,
    lastCompletedDate: null,
    bridgeRepaired: false,
    chestOpened: false,
    currentZone: 'outside',
    playerX: DEFAULT_PLAYER_X,
    playerY: DEFAULT_PLAYER_Y,
    outsideX: DEFAULT_PLAYER_X,
    outsideY: DEFAULT_PLAYER_Y,
    heldItem: null,
    ridingVehicle: null,
    vehiclePositions: defaultVehiclePositions(),
    completedWorldQuests: [],
    currentRegion: 'spawn_island',
    unlockedRegions: ['spawn_island'],
    npcTalkCounts: {},
    lastNpcChatBonusDate: null,
    inspectedVocabIdsToday: [],
    worldScaleVersion: WORLD_SCALE_VERSION,
    bgmVol: 0.45,
    sfxVol: 0.75,
  };
}

export function sanitizeCompletedMissionIds(
  rawIds: unknown,
  fallbackCount = 0,
): number[] {
  if (Array.isArray(rawIds)) {
    const unique = new Set<number>();
    for (const entry of rawIds) {
      if (typeof entry === 'number' && Number.isInteger(entry) && entry >= 1 && entry <= 100) {
        unique.add(entry);
      }
    }
    const sorted = Array.from(unique).sort((a, b) => a - b);
    if (sorted.length > 0 || fallbackCount <= 0) {
      return sorted;
    }
  }
  const safeCount = Math.max(0, Math.min(100, Math.floor(fallbackCount)));
  return Array.from({ length: safeCount }, (_, i) => i + 1);
}

/**
 * Strictly recomputes Rank, Star (1-5), missionsInStar, unlockedRegions, and currentRegion
 * purely from completedMissionIds / completedMainMissions. Guarantees Rank NEVER desyncs.
 */
export function reconcileRankProgress(state: PersistedGameState): PersistedGameState {
  const rawCompleted =
    typeof state.completedMainMissions === 'number' && Number.isFinite(state.completedMainMissions)
      ? state.completedMainMissions
      : typeof state.totalMissions === 'number' && Number.isFinite(state.totalMissions)
        ? state.totalMissions
        : 0;

  const completedMissionIds = sanitizeCompletedMissionIds(
    state.completedMissionIds,
    rawCompleted,
  );
  const effectiveCompleted = Math.max(completedMissionIds.length, Math.min(100, Math.max(0, Math.floor(rawCompleted))));
  const syncedMissionIds =
    completedMissionIds.length < effectiveCompleted
      ? sanitizeCompletedMissionIds(undefined, effectiveCompleted)
      : completedMissionIds;

  const progress = computeRankFromMainMissions(syncedMissionIds.length);
  const validCurrentRegion =
    VALID_REGION_IDS.includes(state.currentRegion) &&
    progress.unlockedRegions.includes(state.currentRegion)
      ? state.currentRegion
      : progress.unlockedRegions[progress.unlockedRegions.length - 1] ?? 'spawn_island';

  const localPid = state.localPlayerId;
  const existingLocal = state.players?.[localPid];
  const syncedPlayers =
    existingLocal && state.players
      ? {
          ...state.players,
          [localPid]: {
            ...existingLocal,
            houseProfile: sanitizeHouseProfile(
              existingLocal.houseProfile,
              localPid,
              progress.rankIndex,
            ),
          },
        }
      : state.players;

  return {
    ...state,
    players: syncedPlayers,
    completedMissionIds: syncedMissionIds,
    completedMainMissions: progress.completedMainMissions,
    totalMissions: progress.completedMainMissions,
    rankIndex: progress.rankIndex,
    star: progress.star,
    missionsInStar: progress.missionsInStar,
    unlockedRegions: progress.unlockedRegions,
    currentRegion: validCurrentRegion,
  };
}

export function hasSavedProgress(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && typeof parsed === 'object');
  } catch {
    return false;
  }
}

export function loadState(): PersistedGameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const st: PersistedGameState = parsed ? { ...defaultState(), ...parsed } : defaultState();

    // Ensure all default free avatar gear (body, shirt, pants, shoes) is always owned & migrate legacy 'cape'
    if (!Array.isArray(st.ownedItems)) {
      st.ownedItems = [...DEFAULT_OWNED_ITEMS];
    } else {
      const migrated = st.ownedItems.map((id) =>
        (id as string) === 'cape' ? 'outfit_hoodie' : id,
      );
      for (const defId of DEFAULT_OWNED_ITEMS) {
        if (!migrated.includes(defId)) {
          migrated.unshift(defId);
        }
      }
      st.ownedItems = Array.from(new Set(migrated));
    }

    // Migrate legacy boolean equippedItems -> slot-based equippedLoadout
    if (!parsed?.equippedLoadout) {
      const legacy = parsed?.equippedItems as
        | { cap?: boolean; visor?: boolean; cape?: boolean; sword?: boolean }
        | undefined;
      st.equippedLoadout = {
        ...defaultLoadout(),
        hat: legacy?.cap ? 'cap' : null,
        outfit: legacy?.cape ? 'outfit_hoodie' : 'outfit_classic',
        pants: 'pants_navy',
        shoes: 'shoes_classic',
        accessory: legacy?.sword ? 'sword' : legacy?.visor ? 'visor' : null,
      };
    } else {
      const rawOutfit = parsed.equippedLoadout.outfit as string | null | undefined;
      const starterNormalized = sanitizeStarterFields(parsed.equippedLoadout);
      st.equippedLoadout = {
        ...defaultLoadout(),
        ...parsed.equippedLoadout,
        ...starterNormalized,
        outfit:
          rawOutfit === 'cape'
            ? 'outfit_hoodie'
            : rawOutfit || 'outfit_classic',
        pants: parsed.equippedLoadout.pants || 'pants_navy',
        shoes: parsed.equippedLoadout.shoes || 'shoes_classic',
      };
      if (!st.equippedLoadout.body) {
        st.equippedLoadout.body = 'body_standard';
      }
    }

    if (typeof st.activeLessonIdx !== 'number' || st.activeLessonIdx < 0 || st.activeLessonIdx > 9) {
      st.activeLessonIdx = 0;
    }
    if (typeof st.missionInProgress !== 'boolean') {
      st.missionInProgress = st.activeLessonIdx > 0;
    }
    if (typeof st.missionMistakes !== 'number' || st.missionMistakes < 0) {
      st.missionMistakes = 0;
    }
    if (typeof st.missionHintsUsed !== 'number' || st.missionHintsUsed < 0) {
      st.missionHintsUsed = 0;
    }
    if (typeof st.missionShieldUsed !== 'boolean') {
      st.missionShieldUsed = false;
    }

    if (!VALID_ZONES.includes(st.currentZone)) {
      st.currentZone = 'outside';
    }

    const needsWorldScaleMigration = parsed?.worldScaleVersion !== WORLD_SCALE_VERSION;
    st.worldScaleVersion = WORLD_SCALE_VERSION;

    const isInsideOutsideCoords = (gx: number, gy: number) => {
      const wp = gameToWorld(gx, gy, 'outside');
      return isInsideOrganicIsland(wp.x, wp.z, 0.94);
    };

    if (st.currentZone === 'outside') {
      const validPlayerPos =
        !needsWorldScaleMigration &&
        typeof st.playerX === 'number' &&
        typeof st.playerY === 'number' &&
        Number.isFinite(st.playerX) &&
        Number.isFinite(st.playerY) &&
        (isInsideOutsideCoords(st.playerX, st.playerY) || st.ridingVehicle === 'boat');
      if (!validPlayerPos) {
        st.playerX = DEFAULT_PLAYER_X;
        st.playerY = DEFAULT_PLAYER_Y;
        if (needsWorldScaleMigration && st.ridingVehicle === 'boat') {
          st.ridingVehicle = null;
        }
      }
    } else {
      const dims = getInteriorDimensions(st.currentZone);
      const roomDef = INTERIOR_ROOMS[st.currentZone];
      if (
        typeof st.playerX !== 'number' ||
        !Number.isFinite(st.playerX) ||
        st.playerX < 36 ||
        st.playerX > dims.w - 36
      ) {
        st.playerX = roomDef.spawnX;
      }
      if (
        typeof st.playerY !== 'number' ||
        !Number.isFinite(st.playerY) ||
        st.playerY < 45 ||
        st.playerY > dims.h - 32
      ) {
        st.playerY = roomDef.spawnY;
      }
    }

    const validOutsidePos =
      !needsWorldScaleMigration &&
      typeof st.outsideX === 'number' &&
      typeof st.outsideY === 'number' &&
      Number.isFinite(st.outsideX) &&
      Number.isFinite(st.outsideY) &&
      isInsideOutsideCoords(st.outsideX, st.outsideY);
    if (!validOutsidePos) {
      st.outsideX = st.currentZone === 'outside' ? st.playerX : DEFAULT_PLAYER_X;
      st.outsideY = st.currentZone === 'outside' ? st.playerY : DEFAULT_PLAYER_Y;
    }

    if (st.heldItem !== null && !(st.heldItem in CARRY_ITEMS)) {
      st.heldItem = null;
    }

    if (
      st.ridingVehicle !== null &&
      (!(st.ridingVehicle in VEHICLES) || st.currentZone !== 'outside')
    ) {
      st.ridingVehicle = null;
    }

    const defVeh = defaultVehiclePositions();
    const rawVeh = needsWorldScaleMigration
      ? undefined
      : (parsed?.vehiclePositions as Partial<Record<VehicleId, { x: number; y: number }>> | undefined);
    st.vehiclePositions = {
      bicycle:
        rawVeh?.bicycle && Number.isFinite(rawVeh.bicycle.x) && Number.isFinite(rawVeh.bicycle.y)
          ? { x: rawVeh.bicycle.x, y: rawVeh.bicycle.y }
          : defVeh.bicycle,
      boat:
        rawVeh?.boat && Number.isFinite(rawVeh.boat.x) && Number.isFinite(rawVeh.boat.y)
          ? { x: rawVeh.boat.x, y: rawVeh.boat.y }
          : defVeh.boat,
      scooter:
        rawVeh?.scooter && Number.isFinite(rawVeh.scooter.x) && Number.isFinite(rawVeh.scooter.y)
          ? { x: rawVeh.scooter.x, y: rawVeh.scooter.y }
          : defVeh.scooter,
    };

    const validQuestIds = new Set<WorldQuestId>(WORLD_QUESTS.map((q) => q.id));
    if (Array.isArray(st.completedWorldQuests)) {
      st.completedWorldQuests = st.completedWorldQuests.filter((q): q is WorldQuestId =>
        validQuestIds.has(q as WorldQuestId),
      );
    } else {
      st.completedWorldQuests = [];
    }

    // Strictly recompute Rank, Stars, and Unlocked Regions purely from completedMissionIds / completedMainMissions
    const rawCompletedMain =
      typeof parsed?.completedMainMissions === 'number' &&
      Number.isFinite(parsed.completedMainMissions)
        ? Math.max(0, Math.floor(parsed.completedMainMissions))
        : typeof parsed?.totalMissions === 'number' && Number.isFinite(parsed.totalMissions)
          ? Math.max(0, Math.floor(parsed.totalMissions))
          : 0;
    const sanitizedMissionIds = sanitizeCompletedMissionIds(
      parsed?.completedMissionIds,
      rawCompletedMain,
    );
    const progress = computeRankFromMainMissions(sanitizedMissionIds.length);
    const rankMismatchInStorage =
      Boolean(parsed) &&
      (parsed.rankIndex !== progress.rankIndex ||
        parsed.star !== progress.star ||
        parsed.completedMainMissions !== progress.completedMainMissions ||
        !Array.isArray(parsed.completedMissionIds) ||
        parsed.completedMissionIds.length !== sanitizedMissionIds.length ||
        !Array.isArray(parsed.unlockedRegions) ||
        parsed.unlockedRegions.length !== progress.unlockedRegions.length);

    st.completedMissionIds = sanitizedMissionIds;
    st.completedMainMissions = progress.completedMainMissions;
    st.totalMissions = progress.completedMainMissions;
    st.rankIndex = progress.rankIndex;
    st.star = progress.star;
    st.missionsInStar = progress.missionsInStar;
    st.unlockedRegions = progress.unlockedRegions;
    if (!VALID_REGION_IDS.includes(st.currentRegion) || !st.unlockedRegions.includes(st.currentRegion)) {
      st.currentRegion = st.unlockedRegions[st.unlockedRegions.length - 1] ?? 'spawn_island';
    }

    const sanitizedTalkCounts: Record<string, number> = {};
    if (parsed?.npcTalkCounts && typeof parsed.npcTalkCounts === 'object') {
      Object.entries(parsed.npcTalkCounts as Record<string, unknown>).forEach(([k, v]) => {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          sanitizedTalkCounts[k] = Math.floor(v);
        }
      });
    }
    st.npcTalkCounts = sanitizedTalkCounts;
    if (typeof st.lastNpcChatBonusDate !== 'string') {
      st.lastNpcChatBonusDate = null;
    }

    st.inspectedVocabIdsToday = Array.isArray(parsed?.inspectedVocabIdsToday)
      ? parsed.inspectedVocabIdsToday.filter((id: unknown): id is string => typeof id === 'string')
      : [];

    const today = getTodayStr();
    const yesterday = getYesterdayStr();

    if (st.dailyDate !== today) {
      if (st.lastCompletedDate !== yesterday && st.lastCompletedDate !== today) {
        st.streak = 0;
      }
      st.dailyDate = today;
      st.dailyCount = 0;
      st.dailyBonusClaimed = false;
      st.inspectedVocabIdsToday = [];
    }
    st.lastPlayedDate = today;

    // Normalize & synchronize generic multiplayer-ready localPlayerId, players[playerId], and worldItems
    const identity = loadOrCreatePlayerIdentity();
    const rawSavedPlayerId =
      typeof parsed?.localPlayerId === 'string' && parsed.localPlayerId.trim().length > 0
        ? parsed.localPlayerId.trim()
        : null;

    // Migrate legacy hardcoded 'player_local_1' to this device's unique persistent playerId
    const localPlayerId =
      rawSavedPlayerId && rawSavedPlayerId !== DEFAULT_LOCAL_PLAYER_ID
        ? rawSavedPlayerId
        : identity.playerId;
    const migratedFromLegacyId =
      rawSavedPlayerId === DEFAULT_LOCAL_PLAYER_ID && localPlayerId !== DEFAULT_LOCAL_PLAYER_ID;
    st.localPlayerId = localPlayerId;

    const rawPlayersMap =
      parsed?.players && typeof parsed.players === 'object'
        ? (parsed.players as Record<string, Partial<PlayerRecord>>)
        : {};
    const rawSavedLocal =
      rawPlayersMap[localPlayerId] ??
      (migratedFromLegacyId ? rawPlayersMap[DEFAULT_LOCAL_PLAYER_ID] : undefined);

    const displayName =
      typeof rawSavedLocal?.displayName === 'string' && rawSavedLocal.displayName.trim().length > 0
        ? rawSavedLocal.displayName.trim().slice(0, 20)
        : identity.displayName || DEFAULT_PLAYER_DISPLAY_NAME;

    st.multiplayer = sanitizeMultiplayerConfig(parsed?.multiplayer ?? identity.multiplayer);

    // If saved state had no starter fields yet, inherit from permanent identity profile
    if (!parsed?.equippedLoadout?.starterBody && identity.starterAppearance) {
      st.equippedLoadout = {
        ...st.equippedLoadout,
        ...sanitizeStarterFields(identity.starterAppearance),
      };
    }

    // Determine whether this player already created/confirmed their character or has existing progress
    const hasExistingGameplayProgress =
      Boolean(parsed) &&
      (st.completedMainMissions > 0 ||
        st.coins > 0 ||
        st.ownedItems.length > DEFAULT_OWNED_ITEMS.length ||
        st.bridgeRepaired ||
        st.chestOpened ||
        st.completedWorldQuests.length > 0);

    const resolvedHasCreatedCharacter =
      typeof parsed?.hasCreatedCharacter === 'boolean'
        ? parsed.hasCreatedCharacter || hasExistingGameplayProgress
        : typeof identity.hasCreatedCharacter === 'boolean'
          ? identity.hasCreatedCharacter || hasExistingGameplayProgress
          : Boolean(parsed) || hasExistingGameplayProgress;

    st.hasCreatedCharacter = resolvedHasCreatedCharacter;

    // Keep permanent player identity key synced with active playerId, displayName, multiplayer & starter appearance
    savePlayerIdentity({
      playerId: localPlayerId,
      displayName,
      multiplayer: st.multiplayer,
      hasCreatedCharacter: resolvedHasCreatedCharacter,
      starterAppearance: sanitizeStarterFields(st.equippedLoadout),
    });

    const baseWorldItems = createDefaultWorldItems();
    const rawWorldItems = Array.isArray(parsed?.worldItems)
      ? (parsed.worldItems as Partial<WorldItemInstance>[])
      : [];

    const savedHeldItem: CarryItemId | null =
      rawSavedLocal?.heldItem && rawSavedLocal.heldItem in CARRY_ITEMS
        ? (rawSavedLocal.heldItem as CarryItemId)
        : st.heldItem;
    st.heldItem = savedHeldItem;

    let resolvedHeldWorldItemId: string | null =
      typeof rawSavedLocal?.heldWorldItemId === 'string' ? rawSavedLocal.heldWorldItemId : null;

    const hydratedWorldItems: WorldItemInstance[] = baseWorldItems.map((defItem) => {
      const savedEntry = rawWorldItems.find((w) => w.id === defItem.id);
      let heldBy: PlayerId | null =
        typeof savedEntry?.heldByPlayerId === 'string' ? savedEntry.heldByPlayerId : null;
      if (migratedFromLegacyId && heldBy === DEFAULT_LOCAL_PLAYER_ID) {
        heldBy = localPlayerId;
      }
      // Ensure local player ownership matches localPlayer.heldItem consistently
      if (heldBy === localPlayerId && defItem.itemId !== savedHeldItem) {
        heldBy = null;
      }
      return {
        ...defItem,
        heldByPlayerId: heldBy,
      };
    });

    if (savedHeldItem) {
      let claimed = hydratedWorldItems.find(
        (w) =>
          (resolvedHeldWorldItemId && w.id === resolvedHeldWorldItemId && w.itemId === savedHeldItem) ||
          (w.heldByPlayerId === localPlayerId && w.itemId === savedHeldItem),
      );
      if (!claimed) {
        claimed = hydratedWorldItems.find(
          (w) => w.itemId === savedHeldItem && w.heldByPlayerId === null,
        );
      }
      if (claimed) {
        claimed.heldByPlayerId = localPlayerId;
        resolvedHeldWorldItemId = claimed.id;
      } else {
        resolvedHeldWorldItemId = null;
      }
    } else {
      resolvedHeldWorldItemId = null;
      hydratedWorldItems.forEach((w) => {
        if (w.heldByPlayerId === localPlayerId) w.heldByPlayerId = null;
      });
    }

    st.worldItems = hydratedWorldItems;
    const cleanedPlayers: Record<PlayerId, PlayerRecord> = {};
    Object.entries(rawPlayersMap).forEach(([pid, rec]) => {
      if (migratedFromLegacyId && pid === DEFAULT_LOCAL_PLAYER_ID) return;
      if (rec && typeof rec === 'object') {
        cleanedPlayers[pid] = rec as PlayerRecord;
      }
    });
    const resolvedHouseProfile = sanitizeHouseProfile(
      rawSavedLocal?.houseProfile ?? identity.houseProfile,
      localPlayerId,
      st.rankIndex ?? 0,
    );
    if (st.currentZone === 'house') {
      const dynRoom = getHouseInteriorDef(displayName, resolvedHouseProfile);
      const b = dynRoom.bounds;
      if (b) {
        if (st.playerX < b.minX + 24 || st.playerX > b.maxX - 24) {
          st.playerX = dynRoom.spawnX;
        }
        if (st.playerY < b.minY + 24 || st.playerY > b.maxY - 24) {
          st.playerY = dynRoom.spawnY;
        }
      }
    }
    st.players = {
      ...cleanedPlayers,
      [localPlayerId]: {
        playerId: localPlayerId,
        displayName,
        heldItem: st.heldItem,
        heldWorldItemId: resolvedHeldWorldItemId,
        avatarAppearance: st.equippedLoadout,
        houseProfile: resolvedHouseProfile,
        currentZone: st.currentZone,
        x: st.playerX,
        y: st.playerY,
        ridingVehicle: st.ridingVehicle,
        untilTouchCount:
          typeof rawSavedLocal?.untilTouchCount === 'number' &&
          Number.isFinite(rawSavedLocal.untilTouchCount) &&
          rawSavedLocal.untilTouchCount >= 0
            ? Math.floor(rawSavedLocal.untilTouchCount)
            : 0,
      },
    };

    const rawHomes =
      parsed?.playerHomes && typeof parsed.playerHomes === 'object'
        ? (parsed.playerHomes as Record<string, Partial<PlayerHomeState>>)
        : {};
    const sanitizedHomes: Record<PlayerId, PlayerHomeState> = {};
    Object.entries(rawHomes).forEach(([pid, h]) => {
      if (!h || typeof h !== 'object') return;
      const targetPid = migratedFromLegacyId && pid === DEFAULT_LOCAL_PLAYER_ID ? localPlayerId : pid;
      sanitizedHomes[targetPid] = {
        ownerPlayerId: targetPid,
        homeVisitCount:
          typeof h.homeVisitCount === 'number' && Number.isFinite(h.homeVisitCount) && h.homeVisitCount >= 0
            ? Math.floor(h.homeVisitCount)
            : 0,
        lastVisitedAt: typeof h.lastVisitedAt === 'string' ? h.lastVisitedAt : null,
        dadTalkCount:
          typeof h.dadTalkCount === 'number' && Number.isFinite(h.dadTalkCount) && h.dadTalkCount >= 0
            ? Math.floor(h.dadTalkCount)
            : 0,
        momTalkCount:
          typeof h.momTalkCount === 'number' && Number.isFinite(h.momTalkCount) && h.momTalkCount >= 0
            ? Math.floor(h.momTalkCount)
            : 0,
        lastHomeBonusVisit:
          typeof h.lastHomeBonusVisit === 'number' &&
          Number.isFinite(h.lastHomeBonusVisit) &&
          h.lastHomeBonusVisit >= 0
            ? Math.floor(h.lastHomeBonusVisit)
            : 0,
      };
    });
    if (!sanitizedHomes[localPlayerId]) {
      sanitizedHomes[localPlayerId] = createDefaultPlayerHome(localPlayerId);
    }
    st.playerHomes = sanitizedHomes;

    const reconciled = reconcileRankProgress(st);
    if (rankMismatchInStorage || migratedFromLegacyId) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(reconciled));
      } catch {
        // Ignore storage write errors
      }
    }
    return reconciled;
  } catch {
    return defaultState();
  }
}

export function saveState(state: PersistedGameState): boolean {
  try {
    const payload: PersistedGameState = reconcileRankProgress({
      ...state,
      multiplayer: sanitizeMultiplayerConfig(state.multiplayer),
      lastPlayedDate: getTodayStr(),
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    const localPlayer = getLocalPlayer(payload);
    savePlayerIdentity({
      playerId: payload.localPlayerId,
      displayName: localPlayer.displayName,
      multiplayer: payload.multiplayer,
      hasCreatedCharacter: Boolean(payload.hasCreatedCharacter),
      starterAppearance: sanitizeStarterFields(localPlayer.avatarAppearance),
      houseProfile: getLocalPlayerHouseProfile(payload),
    });
    return true;
  } catch {
    return false;
  }
}

export function resetSavedState(): PersistedGameState {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    // Wipe any stale si_utuh_pintar progress keys while preserving the permanent unique playerId & profile
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith('si_utuh_pintar') && k !== PLAYER_IDENTITY_KEY) {
        localStorage.removeItem(k);
      }
    }
    // Reset hasCreatedCharacter to false so Starter Character Style reappears on the Main Lobby
    const identity = loadOrCreatePlayerIdentity();
    savePlayerIdentity({
      playerId: identity.playerId,
      displayName: identity.displayName,
      multiplayer: identity.multiplayer,
      hasCreatedCharacter: false,
      starterAppearance: sanitizeStarterFields(),
      houseProfile: createDefaultHouseProfile(identity.playerId, 0),
    });
  } catch {
    // Ignore storage errors
  }
  return defaultState();
}

export function getInputMode(rankIndex: number, star: number): InputMode {
  if (rankIndex === 0) return 'blocks';
  if (star <= 3) return 'typing';
  return 'speech';
}

export function getInputModeLabel(mode: InputMode): string {
  if (mode === 'blocks') return 'Word Blocks';
  if (mode === 'typing') return 'Text Typing';
  return 'Mic Speech';
}

export function normalizeSentence(str: string): string {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sentenceMatchScore(spoken: string, target: string): number {
  const sNorm = normalizeSentence(spoken);
  const tNorm = normalizeSentence(target);
  if (!sNorm || !tNorm) return 0;
  if (sNorm === tNorm) return 1;
  const sWords = sNorm.split(' ');
  const tWords = tNorm.split(' ');
  let hits = 0;
  tWords.forEach((tw) => {
    if (sWords.includes(tw)) hits++;
  });
  return hits / Math.max(tWords.length, sWords.length);
}

export function shuffleWordsNonIdentical(words: string[]): string[] {
  const a = words.slice();
  if (a.length <= 1) return a;
  for (let attempt = 0; attempt < 5; attempt++) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.join(' ') !== words.join(' ')) break;
  }
  return a;
}
