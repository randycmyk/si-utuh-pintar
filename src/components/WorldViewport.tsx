import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Bike,
  BookOpen,
  DoorOpen,
  Hand,
  LogOut,
  MessageSquare,
  PawPrint,
  RotateCcw,
  Ship,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  type MinimapRemotePlayerMarker,
  renderMinimapScene,
} from '../canvas/renderers';
import { getAvatarAppearanceSignature } from '../data/starterAvatar';
import {
  BUILDINGS,
  CARRY_ITEMS,
  createInitialAnimals,
  EAST_PIER,
  getInteriorDimensions,
  INTERIOR_ROOMS,
  VEHICLES,
  WEST_PIER,
  WORLD_ITEM_SPAWNS,
} from '../data/world';
import {
  applyRegionAtmosphere,
  createGlobalAtmosphere,
  syncAtmosphereToPlayer,
} from '../three/atmosphere';
import { updateBiomeAnimations } from '../three/biomes';
import {
  type ActivePlayerChatBubbleData,
  createPlayerChatBubble3D,
  disposePlayerChatBubble3D,
  type PlayerChatBubble3D,
  updatePlayerChatBubble3D,
} from '../three/chatBubble';
import {
  createGlobalMissionBeacon,
  isTargetMissionAction,
  resolveActiveMissionTarget,
  updateGlobalMissionBeacon,
} from '../three/missionBeacon';
import {
  AnimalRig,
  createAnimalModel,
  createKenzoModel,
  createNPCModel,
  createUntilModel,
  createVehicleModel,
  KenzoRig,
  NPCRig,
  UntilRig,
  updateKenzoVfxAnimations,
  updateUntilAnimation,
  VehicleRig,
} from '../three/models';
import {
  getWalkableGroundY,
  isInsideOrganicIsland,
  isInsideUnifiedOutsideWorld,
  worldToGame,
} from '../three/terrain';
import {
  checkRankGateBlock,
  getRegionAtWorldZ,
  type RankForcefieldGateDef,
  updateUnifiedTieredWorld,
} from '../three/tieredWorld';
import { createContactShadowTexture, updateAll3DLabels } from '../three/textures';
import {
  applyOutsideRegionTheme,
  buildInteriorRoom,
  buildOutsideWorld,
  gameToWorld,
  InteriorWorldRefs,
  OutsideWorldRefs,
  WORLD_SCALE,
} from '../three/worldBuilder';
import type {
  LocalWorldTransformSample,
  RemotePlayerSyncState,
} from '../hooks/useMultiplayerWorldSync';
import {
  applyCharacterActionPose,
  createUpperZoneInteractiveNPCs,
  findNearbySeatSpot,
} from '../three/playerActions';
import {
  buildZoneLeaderboards,
  buildZonePlaytimeBillboards,
  type LeaderboardEntry,
  type PlaytimeLeaderboardEntry,
  updateHallOfFameBillboards,
  updatePlaytimeBillboards,
} from '../three/leaderboardBillboard';
import type { DailyPlaytimeRecord } from '../utils/dailyPlaytime';
import {
  buildVacantHousingPlots,
  createPlayerHouse3D,
  type DynamicHouseInstance,
  getPlotDoorWorldPos,
  type HousingParticipant,
  RESIDENTIAL_HOUSE_PLOTS,
  resolveUniquePlotAssignments,
} from '../three/remoteHouses';
import {
  getHouseInteriorDef,
  getHouseProfileSignature,
} from '../data/houseProfiles';
import type { InteriorRoomDef } from '../data/world';
import { getNextActiveMission } from '../data/missions';
import { isDailyMainMissionLimitReached } from '../data/regions';
import { getCompactRoomLabel } from '../lib/supabaseClient';
import { PlayerChatHud, type PlayerChatHudProps } from './PlayerChatHud';
import {
  ActiveHouseView,
  AnimalEntity,
  BRIDGE,
  BRIDGE_SOUTH,
  CHEST,
  FacingDirection,
  InteractTarget,
  NPCEntity,
  PersistedGameState,
  PlayerActionState,
  PlayerId,
  RANKS,
  RIVER,
  TREES,
  VehicleId,
  WORLD_H,
  WORLD_W,
  WorldRegionId,
  ZoneId,
} from '../types/game';
import { AudioMgr } from '../utils/audio';
import { computeActiveBuffs } from '../utils/buffs';
import { getLocalPlayer, getLocalPlayerHouseProfile } from '../utils/storage';

const CAM_MIN_DIST = 5.5;
const CAM_HOUSE_MIN_DIST = 4.4;
const CAM_HOUSE_DEFAULT_DIST = 8.4;
const CAM_HOUSE_MAX_DIST = 12.6;
const CAM_HOUSE_DEFAULT_PITCH = 0.42;
const CAM_MAX_DIST = 44.0;
const CAM_DEFAULT_DIST = 16.0;
// Free Vertical Look: negative pitch tilts gaze freely UP toward the sky, towers & PRO Golden Citadel (~83° upward)
const CAM_MIN_PITCH = -1.45;
const CAM_INDOOR_MIN_PITCH = -0.68;
const CAM_MAX_PITCH = 1.32;
const CAM_DEFAULT_PITCH = 0.36;
const MOUSE_ROTATION_SENSITIVITY_X = 0.0095;
const MOUSE_ROTATION_SENSITIVITY_Y = 0.0072;
const TOUCH_PITCH_SENSITIVITY = 0.0092;

function getTouchRotationSensitivity(): number {
  // One comfortable mobile thumb swipe (~45–60% of phone screen width) smoothly rotates 180°–270°
  const refWidth = Math.max(280, Math.min(window.innerWidth || 390, 440));
  return (Math.PI * 1.48) / (refWidth * 0.62);
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Module-scope reusable vectors & raycasters (zero per-frame allocations)
const _lookTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _untilProjVec = new THREE.Vector3();
const _wallRaycaster = new THREE.Raycaster();
const _untilRaycaster = new THREE.Raycaster();
const _untilPointerNdc = new THREE.Vector2();
const _untilRayHits: THREE.Intersection[] = [];
const _rayTarget = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _rayRight = new THREE.Vector3();
const _occludedWallIndices = new Set<number>();
const _wallRayHits: THREE.Intersection<THREE.Object3D>[] = [];

function getFloatingActionLabel(target: InteractTarget): string {
  switch (target.type) {
    case 'enter_building':
      if (target.zone === 'house' && target.houseOwnerName) {
        return target.isMissionAction
          ? `Enter ${target.houseOwnerName}'s House (Mission)`
          : `Enter ${target.houseOwnerName}'s House`;
      }
      return target.isMissionAction ? 'Open (Mission)' : 'Open';
    case 'exit_building':
      return 'Exit';
    case 'pickup_item':
      return target.isMissionAction ? 'Take (Mission)' : 'Take';
    case 'ride_vehicle':
      return target.isMissionAction ? 'Ride (Mission)' : 'Ride';
    case 'mission_npc':
      return target.isMissionAction ? 'Talk (Mission)' : 'Talk';
    case 'roaming_npc':
      return target.isMissionAction ? 'Talk (Mission)' : 'Talk';
    case 'family_npc':
      return 'Talk';
    case 'interior_npc':
      if (target.isMissionAction) return 'Talk (Mission)';
      return 'Talk';
    case 'animal':
      return target.isMissionAction ? `${target.label}` : 'Greet';
    case 'furniture':
      return target.isMissionAction ? 'Inspect (Mission)' : 'Learn';
    case 'world_activity_spot':
      return target.actionLabel;
    case 'chest':
      return 'Open';
    case 'bridge':
      return 'Inspect';
    default:
      return target.label;
  }
}

function resolveInteractAnchor3D(
  target: InteractTarget,
  st: PersistedGameState,
  player: { x: number; y: number },
  missionNPC: NPCEntity,
  roamingBots: (NPCEntity & { yaw: number })[],
  animals: AnimalEntity[],
  activeInteriorRoom: InteriorRoomDef | null = null,
): { wx: number; wy: number; wz: number } {
  if (target.type === 'enter_building') {
    if (target.zone === 'house' && typeof target.housePlotIndex === 'number') {
      const plot = RESIDENTIAL_HOUSE_PLOTS[target.housePlotIndex];
      if (plot) {
        const doorPos = getPlotDoorWorldPos(plot);
        return {
          wx: doorPos.doorWx,
          wy: getWalkableGroundY(doorPos.doorWx, doorPos.doorWz, false) + 2.6,
          wz: doorPos.doorWz,
        };
      }
    }
    const b = BUILDINGS.find((item) => item.id === target.zone);
    if (b) {
      const p = gameToWorld(b.doorX, b.doorY, 'outside');
      return { wx: p.x, wy: getWalkableGroundY(p.x, p.z, false) + 2.5, wz: p.z };
    }
  } else if (target.type === 'exit_building' && st.currentZone !== 'outside') {
    const room = activeInteriorRoom ?? INTERIOR_ROOMS[st.currentZone];
    let ex = room.exitX;
    let ey = room.exitY;
    if (room.secondaryExits) {
      const nearestSecondary = room.secondaryExits.find(
        (se) => Math.hypot(player.x - se.x, player.y - se.y) < 72,
      );
      if (nearestSecondary) {
        ex = nearestSecondary.x;
        ey = nearestSecondary.y;
      }
    }
    const p = gameToWorld(ex, ey, st.currentZone);
    return { wx: p.x, wy: 2.05, wz: p.z };
  } else if (target.type === 'pickup_item') {
    const worldItem = target.worldItemId
      ? st.worldItems.find((w) => w.id === target.worldItemId)
      : st.worldItems.find((w) => w.originZone === st.currentZone && w.itemId === target.itemId);
    if (worldItem) {
      const p = gameToWorld(worldItem.originPosition.x, worldItem.originPosition.y, st.currentZone);
      const gy = st.currentZone === 'outside' ? getWalkableGroundY(p.x, p.z, false) : 0;
      return { wx: p.x, wy: gy + 1.48, wz: p.z };
    }
    const spawn = WORLD_ITEM_SPAWNS.find(
      (s) => s.zone === st.currentZone && s.itemId === target.itemId,
    );
    if (spawn) {
      const p = gameToWorld(spawn.x, spawn.y, st.currentZone);
      const gy = st.currentZone === 'outside' ? getWalkableGroundY(p.x, p.z, false) : 0;
      return { wx: p.x, wy: gy + 1.48, wz: p.z };
    }
  } else if (target.type === 'ride_vehicle') {
    const vp = st.vehiclePositions[target.vehicleId];
    const p = gameToWorld(vp.x, vp.y, 'outside');
    const gy = target.vehicleId === 'boat' ? 0.2 : getWalkableGroundY(p.x, p.z, false);
    return { wx: p.x, wy: gy + 1.95, wz: p.z };
  } else if (target.type === 'mission_npc') {
    const p = gameToWorld(missionNPC.x, missionNPC.y, 'outside');
    return { wx: p.x, wy: getWalkableGroundY(p.x, p.z, false) + 2.8, wz: p.z };
  } else if (target.type === 'roaming_npc') {
    const bot = roamingBots.find(
      (b) => (b.id ?? b.name.toLowerCase().replace(/\s+/g, '_')) === target.npcId,
    );
    if (bot) {
      const p = gameToWorld(bot.x, bot.y, 'outside');
      return { wx: p.x, wy: getWalkableGroundY(p.x, p.z, false) + 2.65, wz: p.z };
    }
  } else if (target.type === 'family_npc' && st.currentZone !== 'outside') {
    const room = activeInteriorRoom ?? INTERIOR_ROOMS[st.currentZone];
    const fm = room.familyMembers?.find((m) => m.id === target.memberId);
    if (fm) {
      const p = gameToWorld(fm.x, fm.y, st.currentZone);
      return { wx: p.x, wy: 2.7, wz: p.z };
    }
  } else if (target.type === 'interior_npc' && st.currentZone !== 'outside') {
    const room = activeInteriorRoom ?? INTERIOR_ROOMS[st.currentZone];
    if (room.npc) {
      const p = gameToWorld(room.npc.x, room.npc.y, st.currentZone);
      return { wx: p.x, wy: 2.75, wz: p.z };
    }
  } else if (target.type === 'animal') {
    const animal = animals.find((a) => a.id === target.animalId);
    if (animal) {
      const p = gameToWorld(animal.x, animal.y, 'outside');
      return { wx: p.x, wy: getWalkableGroundY(p.x, p.z, false) + 2.0, wz: p.z };
    }
  } else if (target.type === 'furniture' && st.currentZone !== 'outside') {
    const room = activeInteriorRoom ?? INTERIOR_ROOMS[st.currentZone];
    const furn = room.furniture.find((f) => f.id === target.furnitureId);
    if (furn) {
      const p = gameToWorld(furn.x + furn.w / 2, furn.y + furn.h / 2, st.currentZone);
      return { wx: p.x, wy: furn.kind === 'family_car' ? 3.2 : 2.35, wz: p.z };
    }
  } else if (target.type === 'world_activity_spot') {
    const p = gameToWorld(target.x, target.y, 'outside');
    return { wx: p.x, wy: getWalkableGroundY(p.x, p.z, false) + 2.2, wz: p.z };
  } else if (target.type === 'chest') {
    const p = gameToWorld(CHEST.x, CHEST.y, 'outside');
    return { wx: p.x, wy: getWalkableGroundY(p.x, p.z, false) + 1.75, wz: p.z };
  } else if (target.type === 'bridge') {
    const p = gameToWorld(BRIDGE.x + 20, BRIDGE.y + BRIDGE.h / 2, 'outside');
    return { wx: p.x, wy: 1.95, wz: p.z };
  }

  const fallback = gameToWorld(player.x, player.y, st.currentZone);
  const gy = st.currentZone === 'outside' ? getWalkableGroundY(fallback.x, fallback.z, false) : 0;
  return { wx: fallback.x, wy: gy + 2.5, wz: fallback.z };
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (obj as THREE.Mesh | THREE.Sprite).material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
        m.dispose();
      });
    } else if (mat) {
      if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
      mat.dispose();
    }
  });
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function facingToYaw(facing: FacingDirection): number {
  if (facing === 'up') return Math.PI;
  if (facing === 'left') return -Math.PI / 2;
  if (facing === 'right') return Math.PI / 2;
  return 0;
}

function resolveFacingDirection(
  dx: number,
  dy: number,
  fallback: FacingDirection,
): FacingDirection {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < 0.001 && absY < 0.001) return fallback;
  if (dy < 0 && absY > absX) return 'up';
  if (dy > 0 && absY >= absX) return 'down';
  if (dx < 0 && absX > absY) return 'left';
  if (dx > 0 && absX > absY) return 'right';
  return fallback;
}

function distToRect(px: number, py: number, rx: number, ry: number, rw: number, rh: number): number {
  const cx = Math.max(rx, Math.min(px, rx + rw));
  const cy = Math.max(ry, Math.min(py, ry + rh));
  return Math.hypot(px - cx, py - cy);
}

export interface WorldViewportHandle {
  spawnBurst: (target: 'until' | 'bridge' | 'chest' | 'player', color: string, count?: number) => void;
  resetJoystick: () => void;
  getPlayerPosition: () => { x: number; y: number };
  teleportPlayer: (x: number, y: number, facing?: FacingDirection) => void;
}

export interface UntilSpeechBubbleData {
  en: string;
  id: string;
  tag: string;
  emoji: string;
  touchCount: number;
}

interface WorldViewportProps {
  state: PersistedGameState;
  paused: boolean;
  dialogOpen: boolean;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  untilBubble: UntilSpeechBubbleData | null;
  activeHouseView: ActiveHouseView;
  remotePlayersRef: React.MutableRefObject<Map<PlayerId, RemotePlayerSyncState>>;
  localAssignedPlotIndexRef: React.MutableRefObject<number>;
  localTransformRef: React.MutableRefObject<LocalWorldTransformSample>;
  activeChatBubblesRef: React.MutableRefObject<Map<PlayerId, ActivePlayerChatBubbleData>>;
  localPlaySecondsRef: React.MutableRefObject<number>;
  playDateRef: React.MutableRefObject<string>;
  dbPlaytimeRecordsRef: React.MutableRefObject<DailyPlaytimeRecord[]>;
  onInteract: (target: InteractTarget) => void;
  onTouchUntil: () => void;
  onPositionChange: (x: number, y: number) => void;
  onExitVehicle: () => void;
  onVehicleMove: (vehicleId: VehicleId, x: number, y: number) => void;
  onTriggerVehicleMilestone: (milestone: 'bike_to_school' | 'boat_to_east_island') => void;
  onGateLocked?: (gate: RankForcefieldGateDef, remainingMissions: number) => void;
  onRegionEnter?: (regionId: WorldRegionId) => void;
  onPlayerEmote?: (emote: 'wave' | 'cheer') => void;
  onPlayerSit?: (seatLabel: string | null) => void;
  chatHud?: Omit<
    PlayerChatHudProps,
    'emoteControls' | 'sprintButton' | 'jumpButton' | 'sitButton' | 'dismountButton'
  >;
}

export const WorldViewport = React.forwardRef<WorldViewportHandle, WorldViewportProps>(
  (
    {
      state,
      paused,
      dialogOpen,
      minimapRef,
      untilBubble,
      activeHouseView,
      remotePlayersRef,
      localAssignedPlotIndexRef,
      localTransformRef,
      activeChatBubblesRef,
      localPlaySecondsRef,
      playDateRef,
      dbPlaytimeRecordsRef,
      onInteract,
      onTouchUntil,
      onPositionChange,
      onExitVehicle,
      onVehicleMove,
      onTriggerVehicleMilestone,
      onGateLocked,
      onRegionEnter,
      onPlayerEmote,
      onPlayerSit,
      chatHud,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mountRef = useRef<HTMLDivElement | null>(null);
    const joyZoneRef = useRef<HTMLDivElement | null>(null);
    const joyKnobRef = useRef<HTMLDivElement | null>(null);
    const floatingBtnRef = useRef<HTMLDivElement | null>(null);
    const untilBubbleRef = useRef<HTMLDivElement | null>(null);

    const [interactTarget, setInteractTarget] = useState<InteractTarget | null>(null);
    const [sprintActive, setSprintActive] = useState(false);
    const [isSittingUi, setIsSittingUi] = useState(false);
    const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);
    const [activeEmoteUi, setActiveEmoteUi] = useState<'wave' | 'cheer' | null>(null);

    // Live player movement & emote state ref (mutated smoothly inside Three.js loop without re-renders)
    const playerActionRef = useRef<{
      sprintToggle: boolean;
      isSitting: boolean;
      sitSeatOffsetY: number;
      jumpY: number;
      jumpVy: number;
      emoteType: 'wave' | 'cheer' | null;
      emoteTimer: number;
      sprintDustTimer: number;
      actionState: PlayerActionState;
    }>({
      sprintToggle: false,
      isSitting: false,
      sitSeatOffsetY: 0,
      jumpY: 0,
      jumpVy: 0,
      emoteType: null,
      emoteTimer: 0,
      sprintDustTimer: 0,
      actionState: 'idle',
    });

    // Keep fresh props in refs for the 3D render loop
    const stateRef = useRef(state);
    const pausedRef = useRef(paused);
    const dialogOpenRef = useRef(dialogOpen);
    const untilBubbleDataRef = useRef<UntilSpeechBubbleData | null>(untilBubble);
    const activeHouseViewRef = useRef<ActiveHouseView>(activeHouseView);
    const remotePlayersMapRef = useRef(remotePlayersRef);
    const localPlotOutRef = useRef(localAssignedPlotIndexRef);
    const localTransformOutRef = useRef(localTransformRef);
    const chatBubblesOutRef = useRef(activeChatBubblesRef);
    const onInteractRef = useRef(onInteract);
    const onTouchUntilRef = useRef(onTouchUntil);
    const onPositionChangeRef = useRef(onPositionChange);
    const onVehicleMoveRef = useRef(onVehicleMove);
    const onTriggerVehicleMilestoneRef = useRef(onTriggerVehicleMilestone);
    const onGateLockedRef = useRef(onGateLocked);
    const onRegionEnterRef = useRef(onRegionEnter);
    const currentTargetRef = useRef<InteractTarget | null>(null);
    const highlightedFurnitureRef = useRef<string | null>(null);
    const gateBounceRef = useRef({ vy: 0, timer: 0, lastToastAt: 0, lastSfxAt: 0 });
    const lastDetectedRegionRef = useRef<WorldRegionId>(state.currentRegion);

    stateRef.current = state;
    pausedRef.current = paused;
    dialogOpenRef.current = dialogOpen;
    untilBubbleDataRef.current = untilBubble;
    activeHouseViewRef.current = activeHouseView;
    remotePlayersMapRef.current = remotePlayersRef;
    localPlotOutRef.current = localAssignedPlotIndexRef;
    localTransformOutRef.current = localTransformRef;
    chatBubblesOutRef.current = activeChatBubblesRef;
    onInteractRef.current = onInteract;
    onTouchUntilRef.current = onTouchUntil;
    onPositionChangeRef.current = onPositionChange;
    onVehicleMoveRef.current = onVehicleMove;
    onTriggerVehicleMilestoneRef.current = onTriggerVehicleMilestone;
    onGateLockedRef.current = onGateLocked;
    onRegionEnterRef.current = onRegionEnter;

    // 3D Orbit & Zoom Camera state (mutated directly in pointer/wheel/button handlers and damped in loop)
    const cameraCtrlRef = useRef({
      yaw: 0,
      targetYaw: 0,
      pitch: CAM_DEFAULT_PITCH,
      targetPitch: CAM_DEFAULT_PITCH,
      dist: CAM_DEFAULT_DIST,
      targetDist: CAM_DEFAULT_DIST,
    });

    // Desktop mouse pointer tracking + Dedicated mobile multi-touch tracking keyed by touch.identifier
    const mousePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const mouseTapStartRef = useRef<Map<number, { x: number; y: number; time: number }>>(new Map());
    const orbitTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const touchTapStartRef = useRef<
      Map<number, { x: number; y: number; time: number; multiTouched: boolean }>
    >(new Map());
    const lastPinchDistRef = useRef<number | null>(null);

    // Direct 3D raycast tap on Until (zero floating action buttons!)
    const raycastUntilFnRef = useRef<((clientX: number, clientY: number) => boolean) | null>(null);
    const untilReactRef = useRef<{ active: boolean; elapsed: number; duration: number }>({
      active: false,
      elapsed: 0,
      duration: 1.15,
    });

    // Mutable world entities (canonical 2D coordinates mapped cleanly to 3D via gameToWorld)
    const playerRef = useRef<{
      x: number;
      y: number;
      yaw: number;
      speed: number;
      walkPhase: number;
      facing: FacingDirection;
      stepTimer: number;
    }>({
      x: state.playerX,
      y: state.playerY,
      yaw: 0,
      speed: 185,
      walkPhase: 0,
      facing: 'down',
      stepTimer: 0,
    });

    const untilBotRef = useRef<{
      x: number;
      y: number;
      yaw: number;
      walkPhase: number;
      facing: FacingDirection;
    }>({
      x: state.currentZone === 'outside' ? state.playerX - 42 : Math.max(40, state.playerX - 42),
      y: state.currentZone === 'outside' ? state.playerY - 10 : Math.max(50, state.playerY - 10),
      yaw: 0,
      walkPhase: 0,
      facing: 'down',
    });

    const prevZoneRef = useRef<ZoneId>(state.currentZone);
    const lastSavedPosRef = useRef({ x: Math.round(state.playerX), y: Math.round(state.playerY) });
    const wasMovingRef = useRef(false);
    const lastPosSaveTimeRef = useRef(0);

    const missionNPCRef = useRef<NPCEntity>({
      id: 'officer_bob',
      name: 'Officer Bob',
      x: 2550,
      y: 1800,
      shirtColor: '#2563EB',
      skinColor: '#FDBA74',
      hatColor: '#1E3A8A',
      isMissionNPC: true,
      isMoving: false,
      walkPhase: 0,
    });

    const roamingBotsRef = useRef<(NPCEntity & { yaw: number })[]>([
      {
        id: 'bot_maya',
        name: 'Maya',
        x: 1565,
        y: 905,
        homeX: 1565,
        homeY: 905,
        tx: 1645,
        ty: 875,
        shirtColor: '#EC4899',
        skinColor: '#FED7AA',
        hatColor: '#7C3AED',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
        yaw: 0,
      },
      {
        id: 'bot_rafi',
        name: 'Cyclist Rafi',
        x: 1085,
        y: 2110,
        homeX: 1085,
        homeY: 2110,
        tx: 1185,
        ty: 2145,
        shirtColor: '#10B981',
        skinColor: '#FDBA74',
        hatColor: '#0F172A',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
        yaw: 0,
      },
      {
        id: 'bot_fisherman',
        name: 'Fisherman Budi',
        x: 2025,
        y: 1815,
        homeX: 2025,
        homeY: 1815,
        tx: 2042,
        ty: 1840,
        shirtColor: '#0EA5E9',
        skinColor: '#FDBA74',
        hatColor: '#0369A1',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0.4,
        yaw: 0,
      },
      {
        id: 'bot_leo',
        name: 'Bot Leo',
        x: 1760,
        y: 2460,
        homeX: 1760,
        homeY: 2460,
        tx: 1840,
        ty: 2520,
        shirtColor: '#F59E0B',
        skinColor: '#FFEDD5',
        hatColor: '#92400E',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
        yaw: 0,
      },
      {
        id: 'bot_sara',
        name: 'Farmer Sara',
        x: 1905,
        y: 1720,
        homeX: 1905,
        homeY: 1720,
        tx: 1965,
        ty: 1760,
        shirtColor: '#14B8A6',
        skinColor: '#FED7AA',
        hatColor: '#CA8A04',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
        yaw: 0,
      },
      {
        id: 'bot_nova',
        name: 'Cyber Nova',
        x: 2435,
        y: 1705,
        homeX: 2435,
        homeY: 1705,
        tx: 2505,
        ty: 1665,
        shirtColor: '#7C3AED',
        skinColor: '#E2E8F0',
        hatColor: '#06B6D4',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
        yaw: 0,
      },
      ...createUpperZoneInteractiveNPCs(),
    ]);

    const animalsRef = useRef<(AnimalEntity & { yaw: number })[]>(
      createInitialAnimals().map((a) => ({ ...a, yaw: 0 })),
    );

    const pendingBurstsRef = useRef<Array<{ wx: number; wy: number; wz: number; color: string; count: number }>>([]);
    const keysRef = useRef<Record<string, boolean>>({});
    const joyRef = useRef({
      active: false,
      dx: 0,
      dy: 0,
      touchId: null as number | null,
      pointerId: null as number | null,
    });

    const resetJoystick = () => {
      joyRef.current.active = false;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
      joyRef.current.touchId = null;
      joyRef.current.pointerId = null;
      if (joyKnobRef.current) {
        joyKnobRef.current.style.transform = 'translate(0px, 0px)';
      }
    };

    const snapPlayerAndUntil = (x: number, y: number, facing?: FacingDirection) => {
      playerRef.current.x = x;
      playerRef.current.y = y;
      playerRef.current.walkPhase = 0;
      if (facing) {
        playerRef.current.facing = facing;
        playerRef.current.yaw = facingToYaw(facing);
      }
      untilBotRef.current.x = stateRef.current.currentZone === 'outside' ? x - 14 : Math.max(40, x - 36);
      untilBotRef.current.y = stateRef.current.currentZone === 'outside' ? y - 3 : Math.max(70, y - 6);
      untilBotRef.current.walkPhase = 0;
      untilBotRef.current.yaw = playerRef.current.yaw;
      lastSavedPosRef.current = { x: Math.round(x), y: Math.round(y) };
      wasMovingRef.current = false;
      resetJoystick();
      keysRef.current = {};
    };

    // Sync player coordinates & reset camera gently when switching between outside & building interiors
    useEffect(() => {
      if (prevZoneRef.current !== state.currentZone) {
        prevZoneRef.current = state.currentZone;
        snapPlayerAndUntil(
          state.playerX,
          state.playerY,
          state.currentZone === 'outside' ? 'down' : 'up',
        );
        cameraCtrlRef.current.targetYaw = 0;
        cameraCtrlRef.current.targetPitch = state.currentZone === 'outside' ? CAM_DEFAULT_PITCH : 0.62;
        cameraCtrlRef.current.targetDist = state.currentZone === 'outside' ? CAM_DEFAULT_DIST : 13.0;
        currentTargetRef.current = null;
        highlightedFurnitureRef.current = null;
        setInteractTarget(null);
      }
    }, [state.currentZone, state.playerX, state.playerY]);

    useImperativeHandle(ref, () => ({
      spawnBurst(target, color, count = 24) {
        const zone = stateRef.current.currentZone;
        let gx = untilBotRef.current.x;
        let gy = untilBotRef.current.y;
        let wy = 1.1;
        if (target === 'bridge') {
          gx = BRIDGE.x + BRIDGE.w / 2;
          gy = BRIDGE.y + BRIDGE.h / 2;
          wy = 1.4;
        } else if (target === 'chest') {
          gx = CHEST.x;
          gy = CHEST.y;
          wy = 1.2;
        } else if (target === 'player') {
          gx = playerRef.current.x;
          gy = playerRef.current.y;
          wy = 1.4;
        }
        const wp = gameToWorld(gx, gy, zone);
        const groundOffset = zone === 'outside' ? getWalkableGroundY(wp.x, wp.z, false) : 0;
        pendingBurstsRef.current.push({
          wx: wp.x,
          wy: wy + groundOffset,
          wz: wp.z,
          color,
          count: Math.min(count, 28),
        });
      },
      resetJoystick,
      getPlayerPosition() {
        return {
          x: Math.round(playerRef.current.x),
          y: Math.round(playerRef.current.y),
        };
      },
      teleportPlayer(x: number, y: number, facing?: FacingDirection) {
        snapPlayerAndUntil(x, y, facing);
      },
    }));

    // Reset joystick, active touches, and flush unsaved position when dialog opens or paused
    useEffect(() => {
      if (paused || dialogOpen) {
        resetJoystick();
        orbitTouchesRef.current.clear();
        mousePointersRef.current.clear();
        lastPinchDistRef.current = null;
        keysRef.current = {};
        const rx = Math.round(playerRef.current.x);
        const ry = Math.round(playerRef.current.y);
        if (
          wasMovingRef.current ||
          Math.hypot(rx - lastSavedPosRef.current.x, ry - lastSavedPosRef.current.y) >= 2
        ) {
          wasMovingRef.current = false;
          lastSavedPosRef.current = { x: rx, y: ry };
          onPositionChangeRef.current(rx, ry);
          const v = stateRef.current.ridingVehicle;
          if (v && stateRef.current.currentZone === 'outside') {
            onVehicleMoveRef.current(v, rx, ry);
          }
        }
      }
    }, [paused, dialogOpen]);

    // Keyboard controls (WASD / Arrow keys + Space/Enter interact + Q/E optional camera rotate)
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
        keysRef.current[e.code] = true;
        if (
          (e.code === 'Space' || e.code === 'Enter') &&
          !pausedRef.current &&
          !dialogOpenRef.current
        ) {
          if (currentTargetRef.current) {
            e.preventDefault();
            onInteractRef.current(currentTargetRef.current);
          } else if (e.code === 'Space' && !stateRef.current.ridingVehicle) {
            e.preventDefault();
            const act = playerActionRef.current;
            if (act.jumpY <= 0.02) {
              act.isSitting = false;
              act.sitSeatOffsetY = 0;
              setIsSittingUi(false);
              act.emoteType = null;
              act.emoteTimer = 0;
              setActiveEmoteUi(null);
              act.jumpVy = 9.8;
              AudioMgr.playSFX('step');
            }
          }
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        keysRef.current[e.code] = false;
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }, []);

    // ==================== MAIN THREE.JS 3D ENGINE & LOOP ====================
    useEffect(() => {
      const mount = mountRef.current;
      const container = containerRef.current;
      if (!mount || !container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

      // Scene & PBR Environment
      const scene = new THREE.Scene();

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.48;
      pmremGenerator.dispose();

      // Perspective Camera (near=0.15 prevents close-range wall/furniture near-plane clipping;
      // far=3800 ensures the distant PRO Golden Citadel, upper landmarks & Sky Dome stay crystal clear across 1,400+ units)
      const camera = new THREE.PerspectiveCamera(
        52,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.15,
        3800,
      );

      // Unified Global Lighting & Sky Atmosphere Engine (shared across all 4 Rank Regions)
      const atmo = createGlobalAtmosphere(scene, isSoftwareGl);

      // Build Outside 3D World + 8 Vacant Housing Plots + 4 Giant Hall of Fame Billboards + All 3 Enterable Interior Rooms
      const initialLocalName = getLocalPlayer(stateRef.current).displayName;
      const outsideWorld: OutsideWorldRefs = buildOutsideWorld(maxAnisotropy, initialLocalName);
      const vacantPlotsRig = buildVacantHousingPlots(maxAnisotropy);
      outsideWorld.group.add(vacantPlotsRig.group);
      const hallOfFameRig = buildZoneLeaderboards(maxAnisotropy);
      outsideWorld.group.add(hallOfFameRig.group);
      const playtimeBillboardsRig = buildZonePlaytimeBillboards(maxAnisotropy);
      outsideWorld.group.add(playtimeBillboardsRig.group);
      scene.add(outsideWorld.group);

      let activeHouseInteriorDef: InteriorRoomDef = getHouseInteriorDef(
        activeHouseViewRef.current.displayName,
        activeHouseViewRef.current.houseProfile,
      );
      let activeHouseInteriorSig = `${activeHouseViewRef.current.ownerId}|${activeHouseViewRef.current.displayName}|${getHouseProfileSignature(activeHouseViewRef.current.houseProfile)}`;

      const getActiveInteriorRoom = (z: Exclude<ZoneId, 'outside'>): InteriorRoomDef =>
        z === 'house' ? activeHouseInteriorDef : INTERIOR_ROOMS[z];

      const interiorWorlds: Record<Exclude<ZoneId, 'outside'>, InteriorWorldRefs> = {
        house: buildInteriorRoom('house', maxAnisotropy, activeHouseInteriorDef),
        school: buildInteriorRoom('school', maxAnisotropy),
        market: buildInteriorRoom('market', maxAnisotropy),
      };
      scene.add(interiorWorlds.house.group);
      scene.add(interiorWorlds.school.group);
      scene.add(interiorWorlds.market.group);

      // Officer Bob & Roaming Bots inside Outside World
      const officerBobRig: NPCRig = createNPCModel(missionNPCRef.current, maxAnisotropy);
      const bobPos = gameToWorld(missionNPCRef.current.x, missionNPCRef.current.y, 'outside');
      officerBobRig.root.position.set(bobPos.x, getWalkableGroundY(bobPos.x, bobPos.z, false), bobPos.z);
      officerBobRig.root.rotation.y = -Math.PI / 2;
      outsideWorld.group.add(officerBobRig.root);

      const roamingBotRigs: NPCRig[] = roamingBotsRef.current.map((bot) => {
        const rig = createNPCModel(bot, maxAnisotropy);
        const p = gameToWorld(bot.x, bot.y, 'outside');
        rig.root.position.set(p.x, getWalkableGroundY(p.x, p.z, false), p.z);
        outsideWorld.group.add(rig.root);
        return rig;
      });

      // Parked 3D Vehicles inside Outside World
      const parkedVehicleRigs: Record<VehicleId, VehicleRig> = {
        bicycle: createVehicleModel('bicycle', true),
        boat: createVehicleModel('boat', true),
        scooter: createVehicleModel('scooter', true),
      };
      (['bicycle', 'boat', 'scooter'] as VehicleId[]).forEach((vId) => {
        outsideWorld.group.add(parkedVehicleRigs[vId].root);
      });

      // Roaming 3D Animals inside Outside World
      const animalRigs: AnimalRig[] = animalsRef.current.map((animal) => {
        const rig = createAnimalModel(animal.id);
        const p = gameToWorld(animal.x, animal.y, 'outside');
        rig.root.position.set(p.x, 0, p.z);
        outsideWorld.group.add(rig.root);
        return rig;
      });

      // Dynamic Kenzo & Until Containers
      const kenzoHolder = new THREE.Group();
      scene.add(kenzoHolder);

      const shadowTex = createContactShadowTexture();
      const shadowDiscMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const kenzoShadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), shadowDiscMat);
      kenzoShadowDisc.rotation.x = -Math.PI / 2;
      kenzoShadowDisc.position.y = 0.04;
      kenzoHolder.add(kenzoShadowDisc);

      // Shared geometry for remote multiplayer players' contact shadows
      const remoteShadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
      interface RemotePlayerVisual {
        holder: THREE.Group;
        rig: KenzoRig;
        shadowDisc: THREE.Mesh;
        vehicleRig: VehicleRig | null;
        vehicleId: VehicleId | null;
        appearanceSig: string;
        currX: number;
        currY: number;
        currZ: number;
        currYaw: number;
        walkPhase: number;
        untilHolder: THREE.Group;
        untilRig: UntilRig;
        untilRankIndex: number;
        untilX: number;
        untilY: number;
        untilZ: number;
        untilYaw: number;
        untilBobOffset: number;
        chatBubble: PlayerChatBubble3D | null;
      }
      const remotePlayerRigs = new Map<PlayerId, RemotePlayerVisual>();
      const dynamicHouses = new Map<PlayerId, DynamicHouseInstance>();
      const minimapRemoteMarkers: MinimapRemotePlayerMarker[] = [];
      let localChatBubble: PlayerChatBubble3D | null = null;

      const removeDynamicHouse = (pid: PlayerId) => {
        const house = dynamicHouses.get(pid);
        if (!house) return;
        outsideWorld.group.remove(house.group);
        disposeObject3D(house.group);
        dynamicHouses.delete(pid);
      };

      const getShadowScaleForBody = (
        bodyId: string | null | undefined,
        starterBody?: string | null,
      ): number => {
        if (bodyId === 'body_mini') return 0.78;
        if (bodyId === 'body_slim') return 0.88;
        if (bodyId === 'body_chubby') return 1.24;
        if (bodyId === 'body_cyborg_mecha') return 1.18;
        if (bodyId === 'body_giant' || bodyId === 'body_aether_titan' || bodyId === 'body_astral_knight') {
          return 1.3;
        }
        if (starterBody === 'chibi') return 0.82;
        if (starterBody === 'girl_standard') return 0.92;
        if (starterBody === 'athletic') return 1.06;
        return 1.0;
      };

      const computeRemoteUntilTargetXZ = (
        ownerX: number,
        ownerZ: number,
        ownerYaw: number,
        zone: ZoneId,
      ): { x: number; z: number } => {
        // Matches local Until rear-side offset (40 * 0.05 = 2.0 behind, 22 * 0.05 = 1.1 side)
        let tx = ownerX - Math.sin(ownerYaw) * 2.0 - Math.cos(ownerYaw) * 1.1;
        let tz = ownerZ - Math.cos(ownerYaw) * 2.0 + Math.sin(ownerYaw) * 1.1;
        if (zone !== 'outside') {
          const { w: roomW, h: roomH } = getInteriorDimensions(zone);
          const minWX = (36 - roomW / 2) * WORLD_SCALE;
          const maxWX = (roomW - 36 - roomW / 2) * WORLD_SCALE;
          const minWZ = (72 - roomH / 2) * WORLD_SCALE;
          const maxWZ = (roomH - 36 - roomH / 2) * WORLD_SCALE;
          tx = Math.max(minWX, Math.min(maxWX, tx));
          tz = Math.max(minWZ, Math.min(maxWZ, tz));
        }
        return { x: tx, z: tz };
      };

      const computeBobPhaseOffset = (pid: PlayerId): number => {
        let hash = 0;
        for (let i = 0; i < pid.length; i++) {
          hash = (hash * 31 + pid.charCodeAt(i)) | 0;
        }
        return (Math.abs(hash) % 628) / 100;
      };

      const removeRemoteVisual = (pid: PlayerId) => {
        const visual = remotePlayerRigs.get(pid);
        if (!visual) return;
        scene.remove(visual.holder);
        visual.holder.remove(visual.shadowDisc);
        disposeObject3D(visual.rig.root);
        if (visual.vehicleRig) {
          disposeObject3D(visual.vehicleRig.root);
        }
        scene.remove(visual.untilHolder);
        disposeObject3D(visual.untilRig.root);
        if (visual.chatBubble) {
          disposePlayerChatBubble3D(visual.chatBubble);
          visual.chatBubble = null;
        }
        remotePlayerRigs.delete(pid);
      };

      let kenzoRig: KenzoRig | null = null;
      let kenzoSig = '';
      let stepAuraTimer = 0;
      let stepAuraFlip = false;
      let mountedVehicleRig: VehicleRig | null = null;
      let mountedVehicleId: VehicleId | null = null;

      const untilHolder = new THREE.Group();
      scene.add(untilHolder);
      let untilRig: UntilRig | null = null;
      let untilRankBuilt = -1;

      // Golden 3D Waypoint Arrow orbiting around Kenzo toward Officer Bob
      const waypointGroup = new THREE.Group();
      const waypointArrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.72, 6),
        new THREE.MeshStandardMaterial({
          color: '#FACC15',
          emissive: '#F59E0B',
          emissiveIntensity: 0.65,
          roughness: 0.3,
          metalness: 0.4,
        }),
      );
      waypointArrow.rotation.x = Math.PI / 2; // point along +Z
      waypointArrow.position.set(0, 0.35, 1.85);
      waypointGroup.add(waypointArrow);
      scene.add(waypointGroup);

      // Global 3D Active Mission Target Beacon (rotating golden "!" + pulsing ground ring + "[MISI]" badge)
      const missionBeacon = createGlobalMissionBeacon();
      scene.add(missionBeacon.root);

      // 3D Particle System
      const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      const particles3D: Particle3D[] = [];
      const spawnParticles3D = (wx: number, wy: number, wz: number, color: string, count: number) => {
        for (let i = 0; i < count; i++) {
          if (particles3D.length >= 90) break;
          const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
          const mesh = new THREE.Mesh(particleGeo, mat);
          mesh.position.set(wx, wy, wz);
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.6 + Math.random() * 3.8;
          scene.add(mesh);
          particles3D.push({
            mesh,
            vx: Math.cos(ang) * spd,
            vy: 2.2 + Math.random() * 3.4,
            vz: Math.sin(ang) * spd,
            life: 0.55 + Math.random() * 0.45,
            maxLife: 1.0,
          });
        }
      };

      const syncKenzoRig = () => {
        const st = stateRef.current;
        const localPlayer = getLocalPlayer(st);
        const eq = localPlayer.avatarAppearance;
        const sig = `${localPlayer.displayName}|${getAvatarAppearanceSignature(eq)}|${localPlayer.heldItem ?? ''}`;
        if (sig !== kenzoSig || !kenzoRig) {
          if (kenzoRig) {
            kenzoHolder.remove(kenzoRig.root);
            disposeObject3D(kenzoRig.root);
            kenzoRig.root.clear();
          }
          kenzoRig = createKenzoModel(
            eq,
            localPlayer.heldItem,
            maxAnisotropy,
            true,
            localPlayer.displayName,
          );
          kenzoHolder.add(kenzoRig.root);
          const shadowScale = getShadowScaleForBody(eq.body, eq.starterBody);
          kenzoShadowDisc.scale.set(shadowScale, shadowScale, 1);
          kenzoSig = sig;
        }

        if (localPlayer.ridingVehicle !== mountedVehicleId) {
          if (mountedVehicleRig) {
            kenzoHolder.remove(mountedVehicleRig.root);
            disposeObject3D(mountedVehicleRig.root);
            mountedVehicleRig = null;
          }
          mountedVehicleId = localPlayer.ridingVehicle;
          if (mountedVehicleId) {
            mountedVehicleRig = createVehicleModel(mountedVehicleId, false);
            kenzoHolder.add(mountedVehicleRig.root);
          }
        }
      };

      const spawnUntilEvolutionFlash = (wx: number, wy: number, wz: number, newRankIdx: number) => {
        const primary =
          newRankIdx >= 3 ? '#FACC15' : newRankIdx === 2 ? '#38BDF8' : newRankIdx === 1 ? '#34D399' : '#BAE6FD';
        spawnParticles3D(wx, wy + 1.0, wz, '#FFFFFF', 12);
        spawnParticles3D(wx, wy + 1.15, wz, primary, 18);
        spawnParticles3D(wx, wy + 0.85, wz, '#FDE047', 10);
      };

      const syncUntilRig = () => {
        const rIdx = stateRef.current.rankIndex;
        if (rIdx !== untilRankBuilt || !untilRig) {
          const didEvolve = untilRankBuilt !== -1 && rIdx !== untilRankBuilt;
          if (untilRig) {
            untilHolder.remove(untilRig.root);
            disposeObject3D(untilRig.root);
          }
          untilRig = createUntilModel(rIdx, maxAnisotropy, true);
          untilHolder.add(untilRig.root);
          untilRankBuilt = rIdx;
          if (didEvolve) {
            spawnUntilEvolutionFlash(
              untilHolder.position.x,
              untilHolder.position.y,
              untilHolder.position.z,
              rIdx,
            );
            untilReactRef.current.active = true;
            untilReactRef.current.elapsed = 0;
            untilReactRef.current.duration = 1.35;
          }
        }
      };

      syncKenzoRig();
      syncUntilRig();

      // Direct 3D Raycast Tap/Click on Robot Cat Until (works globally across all 4 regions & interiors)
      raycastUntilFnRef.current = (clientX: number, clientY: number): boolean => {
        if (!untilRig || pausedRef.current || dialogOpenRef.current) return false;
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        _untilPointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        _untilPointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        _untilRaycaster.setFromCamera(_untilPointerNdc, camera);
        _untilRayHits.length = 0;
        _untilRaycaster.intersectObject(untilHolder, true, _untilRayHits);
        if (_untilRayHits.length === 0) return false;

        // Trigger joyful 360° jump-spin + excited tail wag + heart & star particle burst
        untilReactRef.current.active = true;
        untilReactRef.current.elapsed = 0;
        untilReactRef.current.duration = 1.15;

        const ux = untilHolder.position.x;
        const uy = untilHolder.position.y + 1.15;
        const uz = untilHolder.position.z;
        spawnParticles3D(ux, uy, uz, '#F472B6', 8); // Pink heart sparkles
        spawnParticles3D(ux, uy + 0.15, uz, '#FACC15', 8); // Golden star bursts
        spawnParticles3D(ux, uy + 0.05, uz, '#38BDF8', 6); // Sky holo sparks

        onTouchUntilRef.current();
        return true;
      };

      // Resize Handling (automatically adapts on fullscreen, orientation, and mobile address-bar changes)
      let delayedResizeTimer: number | null = null;
      const resize = () => {
        const w = Math.max(1, container.clientWidth || window.innerWidth);
        const h = Math.max(1, container.clientHeight || window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      const scheduleResize = () => {
        resize();
        if (delayedResizeTimer !== null) {
          window.clearTimeout(delayedResizeTimer);
        }
        delayedResizeTimer = window.setTimeout(() => {
          delayedResizeTimer = null;
          if (!disposed) resize();
        }, 120);
      };
      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('orientationchange', scheduleResize);
      document.addEventListener('fullscreenchange', scheduleResize);
      document.addEventListener('webkitfullscreenchange', scheduleResize);
      window.visualViewport?.addEventListener('resize', resize);

      // Collision Logic (identical canonical 2D map bounds so saves & gameplay stay 100% consistent)
      const isBlocked = (nx: number, ny: number): boolean => {
        const st = stateRef.current;

        if (st.currentZone !== 'outside') {
          const room = getActiveInteriorRoom(st.currentZone);
          const { w: roomW, h: roomH } = getInteriorDimensions(st.currentZone);
          const minX = room.bounds ? room.bounds.minX + 26 : 48;
          const maxX = room.bounds ? room.bounds.maxX - 26 : roomW - 48;
          const minY = room.bounds ? room.bounds.minY + 34 : 78;
          const maxY = room.bounds ? room.bounds.maxY - 24 : roomH - 34;
          // >=0.6-unit collision padding from interior outer walls so player & camera never press into walls
          if (nx < minX || nx > maxX || ny < minY || ny > maxY) return true;
          if (room.partitionWalls) {
            for (const pw of room.partitionWalls) {
              if (
                nx > pw.x - 12 &&
                nx < pw.x + pw.w + 12 &&
                ny > pw.y - 12 &&
                ny < pw.y + pw.h + 12
              ) {
                return true;
              }
            }
          }
          for (const f of room.furniture) {
            if (!f.solid) continue;
            if (nx > f.x - 16 && nx < f.x + f.w + 16 && ny > f.y - 14 && ny < f.y + f.h + 15) {
              return true;
            }
          }
          if (room.familyMembers) {
            for (const fm of room.familyMembers) {
              if (fm.id === 'dad' && Math.hypot(nx - fm.x, ny - fm.y) < 26) {
                return true;
              }
            }
          }
          return false;
        }

        if (st.ridingVehicle === 'boat') {
          const inRiverX = nx >= RIVER.x + 14 && nx <= RIVER.x + RIVER.w - 14;
          const inRiverY = ny >= 280 && ny <= WORLD_H - 280;
          return !(inRiverX && inRiverY);
        }

        const worldCoord = gameToWorld(nx, ny, 'outside');
        if (!isInsideUnifiedOutsideWorld(worldCoord.x, worldCoord.z)) return true;

        // Spawn Valley buildings, central plaza fountain, river channel & perimeter trees occupy wz > -170
        if (worldCoord.z > -170) {
          // Central Alun-Alun stone fountain basin at (wx = 0, wz = -24)
          if (Math.hypot(worldCoord.x, worldCoord.z + 24) < 8.4) {
            return true;
          }

          // Comfortable collision padding around outdoor civic buildings (Smart School & Town Market)
          for (const b of BUILDINGS) {
            if (b.id === 'house') continue;
            if (nx > b.x - 10 && nx < b.x + b.w + 10 && ny > b.y - 10 && ny < b.y + b.h + 8) {
              return true;
            }
          }

          // Solid footprint for all dynamically spawned online players' 3D houses on Plots #1–#8
          for (const dh of dynamicHouses.values()) {
            if (Math.abs(worldCoord.x - dh.wx) < 5.8 && Math.abs(worldCoord.z - dh.wz) < 4.5) {
              return true;
            }
          }

          if (nx > RIVER.x - 6 && nx < RIVER.x + RIVER.w + 6) {
            const onMainBridgeY = ny > BRIDGE.y + 8 && ny < BRIDGE.y + BRIDGE.h - 8;
            const onSouthBridgeY = ny > BRIDGE_SOUTH.y + 8 && ny < BRIDGE_SOUTH.y + BRIDGE_SOUTH.h - 8;
            if (!onSouthBridgeY && (!onMainBridgeY || !st.bridgeRepaired)) {
              return true;
            }
          }

          for (const tr of TREES) {
            if (Math.hypot(nx - tr.x, ny - tr.y) < 14) return true;
          }
        }

        return false;
      };

      // Frame Loop Pacing (GPU rAF vs Software WebGL fenceSync pacing)
      let disposed = false;
      let animId = 0;
      let timerId: number | null = null;
      let lastTs = performance.now();

      const scheduleNext = (cb: () => void) => {
        if (disposed) return;
        if (!isSoftwareGl) {
          animId = requestAnimationFrame(cb);
          return;
        }
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          timerId = window.setTimeout(cb, 80);
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
            gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 70);
          } else {
            timerId = window.setTimeout(poll, 16);
          }
        };
        timerId = window.setTimeout(poll, 16);
      };

      let activeZoneRendered: ZoneId | null = null;
      let activeRegionRendered: WorldRegionId | null = null;

      const tick = () => {
        if (disposed) return;
        const ts = performance.now();
        const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
        lastTs = ts;
        const timeSec = ts * 0.001;

        const player = playerRef.current;
        const untilBot = untilBotRef.current;
        const missionNPC = missionNPCRef.current;
        const roamingBots = roamingBotsRef.current;
        const animals = animalsRef.current;
        const st = stateRef.current;
        const localPlayer = getLocalPlayer(st);
        const camCtrl = cameraCtrlRef.current;

        // Rebuild dynamic rigs if Shop loadout, Held item, Vehicle, or Evolution changed
        syncKenzoRig();
        syncUntilRig();

        // Dynamically rebuild the 3D house interior whenever the visited owner or their houseProfile changes
        const hv = activeHouseViewRef.current;
        const desiredHouseSig = `${hv.ownerId}|${hv.displayName}|${getHouseProfileSignature(hv.houseProfile)}`;
        if (desiredHouseSig !== activeHouseInteriorSig) {
          activeHouseInteriorSig = desiredHouseSig;
          activeHouseInteriorDef = getHouseInteriorDef(hv.displayName, hv.houseProfile);
          scene.remove(interiorWorlds.house.group);
          disposeObject3D(interiorWorlds.house.group);
          interiorWorlds.house = buildInteriorRoom('house', maxAnisotropy, activeHouseInteriorDef);
          interiorWorlds.house.group.visible = st.currentZone === 'house';
          scene.add(interiorWorlds.house.group);
        }

        // Sync Global Lighting, Sky Atmosphere, 4-Biome Landmarks & Zone visibility
        const zoneChanged = activeZoneRendered !== st.currentZone;
        if (zoneChanged || activeRegionRendered !== st.currentRegion) {
          activeZoneRendered = st.currentZone;
          activeRegionRendered = st.currentRegion;
          outsideWorld.group.visible = st.currentZone === 'outside';
          interiorWorlds.house.group.visible = st.currentZone === 'house';
          interiorWorlds.school.group.visible = st.currentZone === 'school';
          interiorWorlds.market.group.visible = st.currentZone === 'market';
          applyRegionAtmosphere(scene, atmo, st.currentRegion, st.currentZone === 'outside');
          applyOutsideRegionTheme(outsideWorld, st.currentRegion);

          if (zoneChanged) {
            const act = playerActionRef.current;
            act.isSitting = false;
            act.sitSeatOffsetY = 0;
            act.jumpY = 0;
            act.jumpVy = 0;
            act.emoteType = null;
            act.emoteTimer = 0;
            setIsSittingUi(false);
            setActiveEmoteUi(null);
            setEmoteMenuOpen(false);
            // Reset all interior wall fade segments to crisp solid opacity on zone transition
            (['house', 'school', 'market'] as const).forEach((zKey) => {
              const segs = interiorWorlds[zKey].wallFadeSegments;
              for (let si = 0; si < segs.length; si++) {
                const seg = segs[si];
                seg.currentOpacity = 1.0;
                for (let mi = 0; mi < seg.materials.length; mi++) {
                  const mat = seg.materials[mi];
                  mat.opacity = 1.0;
                  mat.depthWrite = true;
                  if (mat.transparent) {
                    mat.transparent = false;
                    mat.needsUpdate = true;
                  }
                }
              }
            });
          }

          if (zoneChanged && st.currentZone !== 'outside') {
            // Clamp player strictly inside active interior room bounds and frame inside-room perspective
            const activeRoom = getActiveInteriorRoom(st.currentZone);
            const { w: roomW, h: roomH } = getInteriorDimensions(st.currentZone);
            const minX = activeRoom.bounds ? activeRoom.bounds.minX + 30 : 50;
            const maxX = activeRoom.bounds ? activeRoom.bounds.maxX - 30 : roomW - 50;
            const minY = activeRoom.bounds ? activeRoom.bounds.minY + 38 : 80;
            const maxY = activeRoom.bounds ? activeRoom.bounds.maxY - 26 : roomH - 36;
            player.x = Math.max(minX, Math.min(maxX, player.x));
            player.y = Math.max(minY, Math.min(maxY, player.y));
            const isHouse = st.currentZone === 'house';
            camCtrl.targetYaw = 0;
            camCtrl.yaw = 0;
            camCtrl.targetPitch = isHouse ? CAM_HOUSE_DEFAULT_PITCH : 0.56;
            camCtrl.pitch = isHouse ? CAM_HOUSE_DEFAULT_PITCH : 0.56;
            camCtrl.targetDist = isHouse ? CAM_HOUSE_DEFAULT_DIST : 10.2;
            camCtrl.dist = isHouse ? CAM_HOUSE_DEFAULT_DIST : 10.2;
          }
        }

        // Flush any queued 3D particle bursts from imperative API
        while (pendingBurstsRef.current.length > 0) {
          const b = pendingBurstsRef.current.shift()!;
          spawnParticles3D(b.wx, b.wy, b.wz, b.color, b.count);
        }

        // Optional desktop Q/E keyboard camera orbit (unbounded 360° azimuth)
        if (!pausedRef.current && !dialogOpenRef.current) {
          if (keysRef.current['KeyQ']) camCtrl.targetYaw += 2.2 * dt;
          if (keysRef.current['KeyE']) camCtrl.targetYaw -= 2.2 * dt;
        }

        // Smooth camera damping with INFINITE 360° horizontal azimuth & Free Vertical Look (up to ~83° skyward)
        camCtrl.yaw = THREE.MathUtils.damp(camCtrl.yaw, camCtrl.targetYaw, 14, dt);
        const rawPitch = dialogOpenRef.current ? 0.34 : camCtrl.targetPitch;
        const minZonePitch = st.currentZone === 'outside' ? CAM_MIN_PITCH : CAM_INDOOR_MIN_PITCH;
        const goalPitch = THREE.MathUtils.clamp(rawPitch, minZonePitch, CAM_MAX_PITCH);
        const minZoneDist = st.currentZone === 'house' ? CAM_HOUSE_MIN_DIST : CAM_MIN_DIST;
        const maxZoneDist =
          st.currentZone === 'outside'
            ? CAM_MAX_DIST
            : st.currentZone === 'house'
              ? CAM_HOUSE_MAX_DIST
              : 12.2;
        const clampedTargetDist = Math.max(minZoneDist, Math.min(maxZoneDist, camCtrl.targetDist));
        const goalDist = dialogOpenRef.current
          ? st.currentZone === 'house'
            ? 6.8
            : 9.4
          : clampedTargetDist;
        camCtrl.pitch = THREE.MathUtils.damp(camCtrl.pitch, goalPitch, 12, dt);
        camCtrl.dist = THREE.MathUtils.damp(camCtrl.dist, goalDist, 10, dt);

        // ==================== PLAYER & WORLD SIMULATION ====================
        let isPlayerMoving = false;
        const pAct = playerActionRef.current;
        if (!pausedRef.current && !dialogOpenRef.current) {
          let ix = joyRef.current.dx;
          let iy = joyRef.current.dy;
          const k = keysRef.current;
          if (k['ArrowLeft'] || k['KeyA']) ix -= 1;
          if (k['ArrowRight'] || k['KeyD']) ix += 1;
          if (k['ArrowUp'] || k['KeyW']) iy -= 1;
          if (k['ArrowDown'] || k['KeyS']) iy += 1;

          const shiftHeld = Boolean(k['ShiftLeft'] || k['ShiftRight']);
          const isSprintingNow =
            !localPlayer.ridingVehicle && (pAct.sprintToggle || shiftHeld);

          const mag = Math.hypot(ix, iy);
          if (mag > 0.08) {
            isPlayerMoving = true;
            // Automatically stand up & clear idle emotes the moment joystick/keys move
            if (pAct.isSitting) {
              pAct.isSitting = false;
              pAct.sitSeatOffsetY = 0;
              setIsSittingUi(false);
            }
            if (pAct.emoteType) {
              pAct.emoteType = null;
              pAct.emoteTimer = 0;
              setActiveEmoteUi(null);
            }

            const norm = mag > 1 ? 1 / mag : 1;
            const inX = ix * norm;
            const inY = iy * norm;

            // Roblox-style 360° camera-relative movement:
            // Pushing joystick forward (inY = -1) always moves straight away from the current 360° cameraYaw
            const cosY = Math.cos(camCtrl.yaw);
            const sinY = Math.sin(camCtrl.yaw);
            const worldMoveX = inX * cosY + inY * sinY;
            const worldMoveY = -inX * sinY + inY * cosY;

            const activeBuffs = computeActiveBuffs(localPlayer.avatarAppearance, st.rankIndex);
            const vehicleBonus = localPlayer.ridingVehicle
              ? VEHICLES[localPlayer.ridingVehicle].speedBonusPct
              : 0;
            const totalSpeedBonus = localPlayer.ridingVehicle
              ? vehicleBonus + activeBuffs.speedBonusPct * 0.35
              : activeBuffs.speedBonusPct;
            // Snappy responsive traversal speed (~14.7 3D units/sec walking, 1.65x when sprinting!)
            const baseSpeed = st.currentZone === 'outside' ? 98 : player.speed;
            const sprintMultiplier = isSprintingNow ? 1.65 : 1.0;
            const effectiveSpeed = baseSpeed * (1 + totalSpeedBonus / 100) * sprintMultiplier;

            const vx = worldMoveX * effectiveSpeed;
            const vy = worldMoveY * effectiveSpeed;
            const nx = player.x + vx * dt;
            const ny = player.y + vy * dt;

            if (!isBlocked(nx, player.y)) player.x = nx;

            // Asymmetric Rank Forcefield Gate Physics ("Bebas Turun, Terkunci Ke Atas")
            let blockedByGate = false;
            if (st.currentZone === 'outside') {
              const gateHit = checkRankGateBlock(player.y, ny, st.completedMainMissions);
              if (gateHit) {
                blockedByGate = true;
                const safeBarrierGy = gateHit.gate.gateGy + 11;
                if (player.y < safeBarrierGy) {
                  player.y = safeBarrierGy;
                }
                const bounce = gateBounceRef.current;
                bounce.vy = 82;
                bounce.timer = 0.24;

                // Spawn glowing energy barrier ripple particles on contact
                const hitWorld = gameToWorld(player.x, safeBarrierGy, 'outside');
                const hitGroundY = getWalkableGroundY(hitWorld.x, hitWorld.z, false);
                if (ts - bounce.lastSfxAt > 420) {
                  bounce.lastSfxAt = ts;
                  AudioMgr.playSFX('wrong');
                  spawnParticles3D(
                    hitWorld.x,
                    hitGroundY + 1.4,
                    gateHit.gate.gateWz + 1.2,
                    gateHit.gate.colorHex,
                    12,
                  );
                  spawnParticles3D(
                    hitWorld.x,
                    hitGroundY + 1.75,
                    gateHit.gate.gateWz + 1.0,
                    '#FFFFFF',
                    6,
                  );
                }

                // Motivational locked-gate notification (throttled cleanly)
                if (ts - bounce.lastToastAt > 2400) {
                  bounce.lastToastAt = ts;
                  onGateLockedRef.current?.(gateHit.gate, gateHit.remainingMissions);
                }
              }
            }

            if (!blockedByGate && !isBlocked(player.x, ny)) {
              player.y = ny;
            }

            player.facing = resolveFacingDirection(worldMoveX, worldMoveY, player.facing);
            const targetPlayerYaw = Math.atan2(worldMoveX, worldMoveY);
            player.yaw += shortestAngleDiff(player.yaw, targetPlayerYaw) * Math.min(1, dt * 14);

            const phaseMult = isSprintingNow ? 1.52 : 1.0;
            player.walkPhase += dt * (11 * (1 + totalSpeedBonus / 200) * phaseMult);
            player.stepTimer += dt;
            wasMovingRef.current = true;

            // Subtle running dust puffs while sprinting on ground
            if (isSprintingNow && pAct.jumpY <= 0.05) {
              pAct.sprintDustTimer += dt;
              if (pAct.sprintDustTimer >= 0.14) {
                pAct.sprintDustTimer = 0;
                const wpDust = gameToWorld(player.x, player.y, st.currentZone);
                const dustGroundY =
                  st.currentZone === 'outside'
                    ? getWalkableGroundY(wpDust.x, wpDust.z, false)
                    : 0;
                spawnParticles3D(
                  wpDust.x - Math.sin(player.yaw) * 0.45,
                  dustGroundY + 0.16,
                  wpDust.z - Math.cos(player.yaw) * 0.45,
                  '#E2E8F0',
                  2,
                );
              }
            }

            const rx = Math.round(player.x);
            const ry = Math.round(player.y);
            const saveDistThresh = st.currentZone === 'outside' ? 12 : 28;
            if (
              Math.hypot(rx - lastSavedPosRef.current.x, ry - lastSavedPosRef.current.y) >= saveDistThresh &&
              ts - lastPosSaveTimeRef.current >= 450
            ) {
              lastSavedPosRef.current = { x: rx, y: ry };
              lastPosSaveTimeRef.current = ts;
              onPositionChangeRef.current(rx, ry);
              if (st.ridingVehicle && st.currentZone === 'outside') {
                onVehicleMoveRef.current(st.ridingVehicle, rx, ry);
              }
            }

            // Vehicle World Quest milestones
            if (st.currentZone === 'outside' && st.ridingVehicle === 'bicycle') {
              const school = BUILDINGS.find((b) => b.id === 'school');
              if (
                school &&
                !st.completedWorldQuests.includes('bike_to_school') &&
                Math.hypot(player.x - school.doorX, player.y - school.doorY) < 60
              ) {
                onTriggerVehicleMilestoneRef.current('bike_to_school');
              }
            }
            if (
              st.currentZone === 'outside' &&
              st.ridingVehicle === 'boat' &&
              !st.completedWorldQuests.includes('boat_to_east_island') &&
              player.x >= RIVER.x + RIVER.w - 22
            ) {
              onTriggerVehicleMilestoneRef.current('boat_to_east_island');
            }

            const stepCadence = (isSprintingNow ? 0.21 : 0.32) / (1 + totalSpeedBonus / 180);
            if (player.stepTimer > stepCadence && pAct.jumpY <= 0.05) {
              player.stepTimer = 0;
              AudioMgr.playSFX('step');
              const wp = gameToWorld(player.x, player.y, st.currentZone);
              const stepGroundY =
                st.currentZone === 'outside'
                  ? getWalkableGroundY(wp.x, wp.z, st.ridingVehicle === 'boat')
                  : 0;
              if (st.ridingVehicle === 'boat') {
                spawnParticles3D(wp.x, stepGroundY + 0.22, wp.z, '#E0F2FE', 3);
              } else if (st.equippedLoadout.shoes === 'shoes_rocket' || st.ridingVehicle === 'scooter') {
                spawnParticles3D(
                  wp.x,
                  stepGroundY + 0.22,
                  wp.z,
                  st.ridingVehicle === 'scooter' ? '#22D3EE' : Math.random() > 0.5 ? '#38BDF8' : '#FACC15',
                  2,
                );
              }
            }
          } else {
            player.walkPhase = 0;
            if (wasMovingRef.current) {
              wasMovingRef.current = false;
              const rx = Math.round(player.x);
              const ry = Math.round(player.y);
              if (Math.hypot(rx - lastSavedPosRef.current.x, ry - lastSavedPosRef.current.y) >= 2) {
                lastSavedPosRef.current = { x: rx, y: ry };
                lastPosSaveTimeRef.current = ts;
                onPositionChangeRef.current(rx, ry);
                if (st.ridingVehicle && st.currentZone === 'outside') {
                  onVehicleMoveRef.current(st.ridingVehicle, rx, ry);
                }
              }
            }
          }

          // Smooth Jump Vertical Gravity Physics
          if (pAct.jumpY > 0 || pAct.jumpVy !== 0) {
            pAct.jumpVy -= 24.5 * dt;
            pAct.jumpY += pAct.jumpVy * dt;
            if (pAct.jumpY <= 0) {
              pAct.jumpY = 0;
              pAct.jumpVy = 0;
              const wpLand = gameToWorld(player.x, player.y, st.currentZone);
              const landGy =
                st.currentZone === 'outside'
                  ? getWalkableGroundY(wpLand.x, wpLand.z, false)
                  : 0;
              spawnParticles3D(wpLand.x, landGy + 0.14, wpLand.z, '#E2E8F0', 4);
              AudioMgr.playSFX('step');
            }
          }

          // Emote countdown timer
          if (pAct.emoteType) {
            pAct.emoteTimer -= dt;
            if (pAct.emoteTimer <= 0) {
              pAct.emoteType = null;
              pAct.emoteTimer = 0;
              setActiveEmoteUi(null);
            }
          }

          // Resolve canonical PlayerActionState for local animations + Multiplayer sync
          if (localPlayer.ridingVehicle) {
            pAct.actionState = isPlayerMoving ? 'walk' : 'idle';
          } else if (pAct.jumpY > 0.04) {
            pAct.actionState = 'jump';
          } else if (pAct.isSitting) {
            pAct.actionState = 'sit';
          } else if (isPlayerMoving) {
            pAct.actionState = isSprintingNow ? 'sprint' : 'walk';
          } else if (pAct.emoteType) {
            pAct.actionState = pAct.emoteType;
          } else {
            pAct.actionState = 'idle';
          }

          // Smooth southward energy bounce-back when touching a locked Rank Forcefield Gate
          const bounce = gateBounceRef.current;
          if (st.currentZone === 'outside' && bounce.timer > 0) {
            bounce.timer = Math.max(0, bounce.timer - dt);
            const bounceStepY = player.y + bounce.vy * dt;
            if (!isBlocked(player.x, bounceStepY)) {
              player.y = bounceStepY;
            }
            bounce.vy *= Math.exp(-8.5 * dt);
            if (bounce.timer <= 0) {
              bounce.vy = 0;
            }
          }

          // Auto-update active Rank Region label seamlessly as player walks across the 4 unified tiers
          if (st.currentZone === 'outside') {
            const liveWp = gameToWorld(player.x, player.y, 'outside');
            const detectedRegion = getRegionAtWorldZ(liveWp.z);
            if (detectedRegion !== lastDetectedRegionRef.current) {
              lastDetectedRegionRef.current = detectedRegion;
              if (detectedRegion !== st.currentRegion) {
                onRegionEnterRef.current?.(detectedRegion);
              }
            }
          }

          // Until smoothly follows behind Kenzo based on Kenzo's 3D yaw
          const followBack = st.currentZone === 'outside' ? 14 : 40;
          const followSide = st.currentZone === 'outside' ? 7.5 : 22;
          const backX = -Math.sin(player.yaw) * followBack - Math.cos(player.yaw) * followSide;
          const backY = -Math.cos(player.yaw) * followBack + Math.sin(player.yaw) * followSide;
          let targetUntilX = player.x + backX;
          let targetUntilY = player.y + backY;
          if (st.currentZone !== 'outside') {
            const { w: roomW, h: roomH } = getInteriorDimensions(st.currentZone);
            targetUntilX = Math.max(36, Math.min(roomW - 36, targetUntilX));
            targetUntilY = Math.max(72, Math.min(roomH - 36, targetUntilY));
          }

          const udx = targetUntilX - untilBot.x;
          const udy = targetUntilY - untilBot.y;
          const uDist = Math.hypot(udx, udy);
          untilBot.x += udx * Math.min(1, dt * 4.5);
          untilBot.y += udy * Math.min(1, dt * 4.5);
          if (uDist > (st.currentZone === 'outside' ? 2.2 : 5)) {
            untilBot.walkPhase += dt * 10;
            untilBot.facing = resolveFacingDirection(udx, udy, untilBot.facing);
            const tUntilYaw = Math.atan2(udx, udy);
            untilBot.yaw += shortestAngleDiff(untilBot.yaw, tUntilYaw) * Math.min(1, dt * 10);
          } else {
            untilBot.walkPhase = 0;
            untilBot.yaw += shortestAngleDiff(untilBot.yaw, player.yaw) * Math.min(1, dt * 6);
          }

          // Outside AI updates (Roaming Bots & Animals — tuned for 3x outdoor world scale)
          if (st.currentZone === 'outside') {
            for (const bot of roamingBots) {
              const distToKenzo = Math.hypot(player.x - bot.x, player.y - bot.y);
              if (distToKenzo < 42) {
                bot.isMoving = false;
                const faceKenzo = Math.atan2(player.x - bot.x, player.y - bot.y);
                bot.yaw += shortestAngleDiff(bot.yaw, faceKenzo) * Math.min(1, dt * 8);
                continue;
              }
              if ((bot.wait ?? 0) > 0) {
                bot.wait = (bot.wait ?? 0) - dt;
                bot.isMoving = false;
                continue;
              }
              const dx = (bot.tx ?? bot.x) - bot.x;
              const dy = (bot.ty ?? bot.y) - bot.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 4) {
                bot.wait = 1.2 + Math.random() * 2.2;
                const homeX = bot.homeX ?? bot.x;
                const homeY = bot.homeY ?? bot.y;
                if (homeY < 400) {
                  // Upper-tier plateau NPCs (Explorer Ridge, Tech Plaza, PRO Citadel): roam gently near home landmark
                  const candX = homeX + (Math.random() - 0.5) * 66;
                  const candY = homeY + (Math.random() - 0.5) * 56;
                  const candW = gameToWorld(candX, candY, 'outside');
                  if (isInsideUnifiedOutsideWorld(candW.x, candW.z)) {
                    bot.tx = candX;
                    bot.ty = candY;
                  } else {
                    bot.tx = homeX;
                    bot.ty = homeY;
                  }
                } else {
                  let nextTx = homeX + (Math.random() - 0.5) * 95;
                  const nextTy = Math.max(420, Math.min(WORLD_H - 420, homeY + (Math.random() - 0.5) * 80));
                  if (homeX < RIVER.x) {
                    nextTx = Math.min(RIVER.x - 40, Math.max(380, nextTx));
                  } else {
                    nextTx = Math.max(RIVER.x + RIVER.w + 40, Math.min(WORLD_W - 380, nextTx));
                  }
                  bot.tx = nextTx;
                  bot.ty = nextTy;
                }
              } else {
                bot.isMoving = true;
                bot.x += (dx / dist) * 18 * dt;
                bot.y += (dy / dist) * 18 * dt;
                bot.walkPhase += dt * 7;
                const tyaw = Math.atan2(dx, dy);
                bot.yaw += shortestAngleDiff(bot.yaw, tyaw) * Math.min(1, dt * 8);
              }
            }

            for (const animal of animals) {
              if (animal.wait > 0) {
                animal.wait -= dt;
                animal.isMoving = false;
                continue;
              }
              const dx = animal.tx - animal.x;
              const dy = animal.ty - animal.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 4) {
                animal.wait = 1.4 + Math.random() * 2.4;
                animal.tx = animal.homeX + (Math.random() * 2 - 1) * animal.roamRadiusX;
                animal.ty = animal.homeY + (Math.random() * 2 - 1) * animal.roamRadiusY;
                if (animal.homeX < RIVER.x) {
                  animal.tx = Math.min(RIVER.x - 24, Math.max(240, animal.tx));
                } else {
                  animal.tx = Math.max(RIVER.x + RIVER.w + 24, Math.min(WORLD_W - 240, animal.tx));
                }
                animal.ty = Math.max(240, Math.min(WORLD_H - 240, animal.ty));
                const awp = gameToWorld(animal.tx, animal.ty, 'outside');
                if (!isInsideOrganicIsland(awp.x, awp.z, 0.88)) {
                  animal.tx = animal.homeX;
                  animal.ty = animal.homeY;
                }
              } else {
                const spd = animal.id === 'horse' ? 24 : animal.id === 'cat' ? 18 : 15;
                animal.isMoving = true;
                animal.x += (dx / dist) * spd * dt;
                animal.y += (dy / dist) * spd * dt;
                animal.facing = resolveFacingDirection(dx, dy, animal.facing);
                animal.walkPhase += dt * 8;
                const ayaw = Math.atan2(dx, dy);
                animal.yaw += shortestAngleDiff(animal.yaw, ayaw) * Math.min(1, dt * 8);
              }
            }
          }

          // ==================== PROXIMITY DETECTION ====================
          let nearest: InteractTarget | null = null;
          let highlightFurnId: string | null = null;

          if (st.currentZone !== 'outside') {
            const room = getActiveInteriorRoom(st.currentZone);
            if (Math.hypot(player.x - room.exitX, player.y - room.exitY) < 58) {
              nearest = { type: 'exit_building', label: 'Exit Outdoors' };
            }

            if (!nearest && room.secondaryExits) {
              for (const se of room.secondaryExits) {
                if (Math.hypot(player.x - se.x, player.y - se.y) < 64) {
                  nearest = { type: 'exit_building', label: se.label };
                  break;
                }
              }
            }

            if (!nearest) {
              const roomItems = st.worldItems.filter(
                (w) => w.originZone === st.currentZone && w.heldByPlayerId === null,
              );
              for (const worldItem of roomItems) {
                if (
                  Math.hypot(
                    player.x - worldItem.originPosition.x,
                    player.y - worldItem.originPosition.y,
                  ) < 56
                ) {
                  nearest = {
                    type: 'pickup_item',
                    itemId: worldItem.itemId,
                    worldItemId: worldItem.id,
                    label: `Take ${CARRY_ITEMS[worldItem.itemId].nameEn}`,
                  };
                  break;
                }
              }
            }

            if (!nearest && room.familyMembers) {
              for (const fm of room.familyMembers) {
                if (Math.hypot(player.x - fm.x, player.y - fm.y) < 92) {
                  nearest = {
                    type: 'family_npc',
                    memberId: fm.id,
                    npcName: fm.name,
                    label: `Talk: ${fm.name}`,
                  };
                  break;
                }
              }
            }

            if (!nearest && room.npc && Math.hypot(player.x - room.npc.x, player.y - room.npc.y) < 86) {
              let label = `Talk: ${room.npc.name}`;
              if (
                room.npc.id === 'teacher' &&
                localPlayer.heldItem === 'apple' &&
                !st.completedWorldQuests.includes('apple_to_teacher')
              ) {
                label = 'Give Apple: Ms. Clara';
              } else if (
                room.npc.id === 'shopkeeper' &&
                localPlayer.heldItem === 'blue_book' &&
                !st.completedWorldQuests.includes('book_to_market')
              ) {
                label = 'Give Blue Book: Luna';
              } else if (room.npc.id === 'shopkeeper') {
                label = 'Talk: Luna';
              }
              nearest = { type: 'interior_npc', npcId: room.npc.id, label };
            }

            if (!nearest) {
              let bestDist = 38;
              for (const f of room.furniture) {
                const d = distToRect(player.x, player.y, f.x, f.y, f.w, f.h);
                if (d < bestDist) {
                  bestDist = d;
                  highlightFurnId = f.id;
                  nearest = {
                    type: 'furniture',
                    furnitureId: f.id,
                    label: `Learn: ${f.nameEn}`,
                  };
                }
              }
            }
          } else {
            const activeMainMissionForSpot = getNextActiveMission(st.completedMissionIds ?? []);
            const dailyQuotaReached = isDailyMainMissionLimitReached(st.dailyCount, st.dailyDate);

            // Check live 3D World Activity spot directly from the active Main Mission
            // (never suppressed by held World Quest items or vehicles, with a generous radius around the landmark/campfire!)
            if (
              !dailyQuotaReached &&
              activeMainMissionForSpot?.actionKind === 'world_activity' &&
              activeMainMissionForSpot.activityConfig &&
              (activeMainMissionForSpot.activityConfig.activityType === 'fish_at_pier' ||
                activeMainMissionForSpot.activityConfig.activityType === 'water_plants' ||
                activeMainMissionForSpot.activityConfig.activityType === 'visit_landmark' ||
                activeMainMissionForSpot.activityConfig.activityType === 'sit_bench')
            ) {
              const actCfg = activeMainMissionForSpot.activityConfig;
              let spotGx = actCfg.spotX;
              let spotGy = actCfg.spotY;
              if (
                (spotGx === undefined || spotGy === undefined) &&
                actCfg.spotWx !== undefined &&
                actCfg.spotWz !== undefined
              ) {
                const gp = worldToGame(actCfg.spotWx, actCfg.spotWz, 'outside');
                spotGx = gp.x;
                spotGy = gp.y;
              }
              if (
                spotGx !== undefined &&
                spotGy !== undefined &&
                Math.hypot(player.x - spotGx, player.y - spotGy) < 92
              ) {
                nearest = {
                  type: 'world_activity_spot',
                  missionId: activeMainMissionForSpot.id,
                  activityType: actCfg.activityType,
                  actionLabel: actCfg.actionLabel,
                  label: actCfg.landmarkName ?? actCfg.actionLabel,
                  x: spotGx,
                  y: spotGy,
                  isMissionAction: true,
                };
              }
            }

            if (!nearest && Math.hypot(player.x - missionNPC.x, player.y - missionNPC.y) < 52) {
              const hasWrenchQuest =
                localPlayer.heldItem === 'wrench' &&
                !st.completedWorldQuests.includes('wrench_to_bob');
              nearest = {
                type: 'mission_npc',
                label: hasWrenchQuest ? 'Give Wrench: Officer Bob' : 'Bicara: Officer Bob',
              };
            }

            if (!nearest && localPlayer.ridingVehicle !== 'boat') {
              for (const b of BUILDINGS) {
                if (b.id === 'house') continue;
                if (Math.hypot(player.x - b.doorX, player.y - b.doorY) < 48) {
                  nearest = {
                    type: 'enter_building',
                    zone: b.id,
                    label: `Enter ${b.nameEn}`,
                  };
                  break;
                }
              }
            }

            // Proximity interaction to enter ANY online player's house (local player or remote visitor!)
            if (!nearest && localPlayer.ridingVehicle !== 'boat') {
              let bestHouseDist = 44;
              for (const dh of dynamicHouses.values()) {
                const plot = RESIDENTIAL_HOUSE_PLOTS[dh.plotId];
                if (!plot) continue;
                const doorWorld = getPlotDoorWorldPos(plot);
                const doorG = worldToGame(doorWorld.doorWx, doorWorld.doorWz, 'outside');
                const d = Math.hypot(player.x - doorG.x, player.y - doorG.y);
                if (d < bestHouseDist) {
                  bestHouseDist = d;
                  const spawnG = worldToGame(
                    doorWorld.spawnOutsideWx,
                    doorWorld.spawnOutsideWz,
                    'outside',
                  );
                  nearest = {
                    type: 'enter_building',
                    zone: 'house',
                    label: `Enter ${dh.displayName}'s House`,
                    houseOwnerId: dh.playerId,
                    houseOwnerName: dh.displayName,
                    housePlotIndex: dh.plotId,
                    houseRankIndex: dh.rankIndex,
                    houseProfile: dh.houseProfile,
                    spawnOutsideX: spawnG.x,
                    spawnOutsideY: spawnG.y,
                  };
                }
              }
            }

            if (!nearest && localPlayer.ridingVehicle !== 'boat') {
              const outsideItems = st.worldItems.filter(
                (w) => w.originZone === 'outside' && w.heldByPlayerId === null,
              );
              for (const worldItem of outsideItems) {
                if (
                  Math.hypot(
                    player.x - worldItem.originPosition.x,
                    player.y - worldItem.originPosition.y,
                  ) < 36
                ) {
                  nearest = {
                    type: 'pickup_item',
                    itemId: worldItem.itemId,
                    worldItemId: worldItem.id,
                    label: `Take ${CARRY_ITEMS[worldItem.itemId].nameEn}`,
                  };
                  break;
                }
              }
            }

            if (!nearest && !st.ridingVehicle) {
              for (const vId of ['bicycle', 'scooter', 'boat'] as VehicleId[]) {
                const vPos = st.vehiclePositions[vId];
                const dist = Math.hypot(player.x - vPos.x, player.y - vPos.y);
                if (vId === 'boat') {
                  const nearWestPier =
                    Math.hypot(
                      player.x - (WEST_PIER.x + WEST_PIER.w / 2),
                      player.y - (WEST_PIER.y + WEST_PIER.h / 2),
                    ) < 52;
                  const nearEastPier =
                    Math.hypot(
                      player.x - (EAST_PIER.x + EAST_PIER.w / 2),
                      player.y - (EAST_PIER.y + EAST_PIER.h / 2),
                    ) < 52;
                  if (dist < 62 || ((nearWestPier || nearEastPier) && dist < 96)) {
                    nearest = {
                      type: 'ride_vehicle',
                      vehicleId: 'boat',
                      label: 'Ride Wooden Boat',
                    };
                    break;
                  }
                } else if (dist < 42) {
                  nearest = {
                    type: 'ride_vehicle',
                    vehicleId: vId,
                    label: `Ride ${VEHICLES[vId].nameEn}`,
                  };
                  break;
                }
              }
            }

            if (!nearest && localPlayer.ridingVehicle !== 'boat') {
              for (const animal of animals) {
                if (Math.hypot(player.x - animal.x, player.y - animal.y) < 44) {
                  const canFeedHorse =
                    animal.id === 'horse' &&
                    localPlayer.heldItem === 'apple' &&
                    !st.completedWorldQuests.includes('feed_horse_apple');
                  nearest = {
                    type: 'animal',
                    animalId: animal.id,
                    label: canFeedHorse ? 'Feed Apple to Horse' : `Greet: ${animal.nameEn}`,
                  };
                  break;
                }
              }
            }

            if (!nearest && st.ridingVehicle !== 'boat') {
              for (const bot of roamingBots) {
                if (Math.hypot(player.x - bot.x, player.y - bot.y) < 48) {
                  nearest = {
                    type: 'roaming_npc',
                    npcId: bot.id ?? bot.name.toLowerCase().replace(/\s+/g, '_'),
                    npcName: bot.name,
                    label: `Talk to ${bot.name}`,
                  };
                  break;
                }
              }
            }

            if (!nearest && !st.chestOpened && Math.hypot(player.x - CHEST.x, player.y - CHEST.y) < 44) {
              nearest = { type: 'chest', label: 'Open Explorer Chest' };
            }

            if (
              !nearest &&
              !st.bridgeRepaired &&
              Math.hypot(player.x - (BRIDGE.x + 20), player.y - (BRIDGE.y + BRIDGE.h / 2)) < 52
            ) {
              nearest = { type: 'bridge', label: 'Inspect Bridge' };
            }
          }

          const activeTargetForProximity = resolveActiveMissionTarget(
            st,
            missionNPC,
            animals,
            localPlotOutRef.current.current,
            roamingBots,
          );
          if (nearest && nearest.type !== 'world_activity_spot') {
            nearest.isMissionAction = isTargetMissionAction(nearest, activeTargetForProximity, st);
          }

          highlightedFurnitureRef.current = highlightFurnId;
          const prev = currentTargetRef.current;
          if (
            prev?.type !== nearest?.type ||
            prev?.label !== nearest?.label ||
            prev?.isMissionAction !== nearest?.isMissionAction
          ) {
            currentTargetRef.current = nearest;
            setInteractTarget(nearest);
          }
        }

        // Resolve Global Active Mission Target for 3D Beacon, Waypoint Arrow & 3D Nameplate deduplication
        const activeMissionTarget = resolveActiveMissionTarget(
          st,
          missionNPC,
          animals,
          localPlotOutRef.current.current,
          roamingBots,
        );
        updateGlobalMissionBeacon(
          missionBeacon,
          activeMissionTarget,
          st.currentZone,
          timeSec,
          dialogOpenRef.current,
        );

        // ==================== SYNC 3D TRANSFORMS & ANIMATIONS ====================
        const playerWorldPos = gameToWorld(player.x, player.y, st.currentZone);
        const playerGroundY =
          st.currentZone === 'outside'
            ? getWalkableGroundY(playerWorldPos.x, playerWorldPos.z, st.ridingVehicle === 'boat')
            : 0;
        const boatWave = st.ridingVehicle === 'boat' ? Math.sin(timeSec * 3.2) * 0.05 : 0;
        const playerWorldY = playerGroundY + boatWave + pAct.jumpY;
        kenzoHolder.position.set(playerWorldPos.x, playerWorldY, playerWorldPos.z);
        kenzoHolder.rotation.y = player.yaw;
        kenzoShadowDisc.visible = st.ridingVehicle !== 'boat';
        kenzoShadowDisc.position.y = Math.max(0.04, 0.04 - pAct.jumpY);
        const airShadowShrink = Math.max(0.45, 1 - pAct.jumpY * 0.22);
        const baseShadowS = getShadowScaleForBody(
          localPlayer.avatarAppearance.body,
          localPlayer.avatarAppearance.starterBody,
        );
        kenzoShadowDisc.scale.set(baseShadowS * airShadowShrink, baseShadowS * airShadowShrink, 1);

        // Publish local player's live 3D transform + actionState to Multiplayer Realtime broadcaster (zero allocations)
        const localSample = localTransformOutRef.current.current;
        localSample.x = playerWorldPos.x;
        localSample.y = playerWorldY;
        localSample.z = playerWorldPos.z;
        localSample.rotationY = player.yaw;
        localSample.isMoving = isPlayerMoving;
        localSample.actionState = pAct.actionState;
        localSample.ready = true;

        if (kenzoRig) {
          if (st.ridingVehicle === 'bicycle') {
            kenzoRig.bodyGroup.rotation.set(0, 0, 0);
            kenzoRig.headGroup.rotation.set(0, 0, 0);
            kenzoRig.bodyGroup.position.set(0, 0.56, -0.14);
            kenzoRig.leftLegPivot.rotation.set(Math.sin(player.walkPhase * 1.4) * 0.55 - 0.3, 0, 0);
            kenzoRig.rightLegPivot.rotation.set(-Math.sin(player.walkPhase * 1.4) * 0.55 - 0.3, 0, 0);
            kenzoRig.leftArmPivot.rotation.set(-0.82, 0, 0);
            kenzoRig.rightArmPivot.rotation.set(-0.82, 0, 0);
          } else if (st.ridingVehicle === 'scooter') {
            kenzoRig.bodyGroup.rotation.set(0, 0, 0);
            kenzoRig.headGroup.rotation.set(0, 0, 0);
            kenzoRig.bodyGroup.position.set(0, 0.36, -0.05);
            kenzoRig.leftLegPivot.rotation.set(0.05, 0, 0);
            kenzoRig.rightLegPivot.rotation.set(-0.08, 0, 0);
            kenzoRig.leftArmPivot.rotation.set(-0.78, 0, 0);
            kenzoRig.rightArmPivot.rotation.set(-0.78, 0, 0);
          } else if (st.ridingVehicle === 'boat') {
            kenzoRig.bodyGroup.rotation.set(0, 0, 0);
            kenzoRig.headGroup.rotation.set(0, 0, 0);
            kenzoRig.bodyGroup.position.set(0, 0.16, -0.12);
            kenzoRig.leftLegPivot.rotation.set(-0.95, 0, 0);
            kenzoRig.rightLegPivot.rotation.set(-0.95, 0, 0);
            const rowSwing = isPlayerMoving ? Math.sin(timeSec * 6) * 0.35 : 0;
            kenzoRig.leftArmPivot.rotation.set(-0.55 + rowSwing, 0, 0);
            kenzoRig.rightArmPivot.rotation.set(-0.55 + rowSwing, 0, 0);
          } else {
            applyCharacterActionPose(
              kenzoRig,
              pAct.actionState,
              player.walkPhase,
              timeSec,
              localPlayer.heldItem,
              pAct.isSitting ? pAct.sitSeatOffsetY : 0,
            );
          }

          updateKenzoVfxAnimations(kenzoRig, timeSec, dt, isPlayerMoving);

          // Lightning & Fire Step Aura OR Mythical Supreme Dragon Aura running trail particles
          const activeAura = localPlayer.avatarAppearance.auraVfx;
          if (
            (activeAura === 'vfx_step_aura' || activeAura === 'vfx_supreme_dragon_aura') &&
            isPlayerMoving &&
            !st.ridingVehicle
          ) {
            stepAuraTimer += dt;
            if (stepAuraTimer >= 0.08) {
              stepAuraTimer = 0;
              stepAuraFlip = !stepAuraFlip;
              const isDragonAura = activeAura === 'vfx_supreme_dragon_aura';
              const trailColor = isDragonAura
                ? stepAuraFlip
                  ? '#FACC15'
                  : '#F97316'
                : stepAuraFlip
                  ? '#38BDF8'
                  : '#F97316';
              const sparkColor = isDragonAura
                ? stepAuraFlip
                  ? '#FEF08A'
                  : '#FDE047'
                : stepAuraFlip
                  ? '#E0F2FE'
                  : '#FACC15';
              const backX = playerWorldPos.x - Math.sin(player.yaw) * 0.35;
              const backZ = playerWorldPos.z - Math.cos(player.yaw) * 0.35;
              spawnParticles3D(backX, playerGroundY + 0.16, backZ, trailColor, 1);
              spawnParticles3D(backX, playerGroundY + 0.24, backZ, sparkColor, 1);
            }
          }
        }

        if (mountedVehicleRig) {
          if (isPlayerMoving) {
            for (const w of mountedVehicleRig.wheels) {
              w.rotation.x += dt * 9.5;
            }
            mountedVehicleRig.oars.forEach((oar, idx) => {
              const side = idx === 0 ? -1 : 1;
              oar.rotation.y = Math.sin(timeSec * 6) * 0.42 * side;
            });
          }
        }

        // ==================== SYNC & INTERPOLATE REMOTE MULTIPLAYER AVATARS ====================
        const activeRemoteMap = remotePlayersMapRef.current.current;
        if (st.multiplayer.mode !== 'multiplayer' || activeRemoteMap.size === 0) {
          if (remotePlayerRigs.size > 0) {
            Array.from(remotePlayerRigs.keys()).forEach(removeRemoteVisual);
          }
        } else {
          // Prune players who left the channel (Presence leave)
          remotePlayerRigs.forEach((_vis, pid) => {
            if (!activeRemoteMap.has(pid) || pid === st.localPlayerId) {
              removeRemoteVisual(pid);
            }
          });

          const posLerpAlpha = 1 - Math.exp(-12 * dt);
          const rotLerpAlpha = 1 - Math.exp(-14 * dt);
          const untilPosLerpAlpha = 1 - Math.exp(-4.5 * dt);
          const untilYawMoveAlpha = 1 - Math.exp(-10 * dt);
          const untilYawIdleAlpha = 1 - Math.exp(-6 * dt);

          activeRemoteMap.forEach((remote, pid) => {
            if (pid === st.localPlayerId) return;
            const eq = remote.avatarAppearance;
            const sig = `${remote.displayName}|${getAvatarAppearanceSignature(eq)}|${remote.heldItem ?? ''}`;
            const remoteRank = Number.isFinite(remote.untilEvolutionStage)
              ? remote.untilEvolutionStage
              : Number.isFinite(remote.rankIndex)
                ? remote.rankIndex
                : 0;

            let visual = remotePlayerRigs.get(pid);
            let snappedRemote = false;
            if (!visual) {
              const holder = new THREE.Group();
              const shadowDisc = new THREE.Mesh(remoteShadowGeo, shadowDiscMat);
              shadowDisc.rotation.x = -Math.PI / 2;
              shadowDisc.position.y = 0.04;
              const sScale = getShadowScaleForBody(eq.body, eq.starterBody);
              shadowDisc.scale.set(sScale, sScale, 1);
              holder.add(shadowDisc);

              const rig = createKenzoModel(
                eq,
                remote.heldItem,
                maxAnisotropy,
                true,
                remote.displayName,
              );
              holder.add(rig.root);

              let vehicleRig: VehicleRig | null = null;
              if (remote.ridingVehicle && st.currentZone === 'outside') {
                vehicleRig = createVehicleModel(remote.ridingVehicle, false);
                holder.add(vehicleRig.root);
              }

              holder.position.set(remote.x, remote.y, remote.z);
              holder.rotation.y = remote.rotationY;
              scene.add(holder);

              // Dedicated 3D Robot Cat Until companion for this remote player
              // (includeHitProxy = false so Raycaster only ever triggers on local player's Until)
              const remoteUntilHolder = new THREE.Group();
              remoteUntilHolder.userData.isRemoteUntil = true;
              const remoteUntilRig = createUntilModel(remoteRank, maxAnisotropy, false);
              remoteUntilHolder.add(remoteUntilRig.root);
              const initUntilPos = computeRemoteUntilTargetXZ(
                remote.x,
                remote.z,
                remote.rotationY,
                st.currentZone,
              );
              const initUntilGroundY =
                st.currentZone === 'outside'
                  ? getWalkableGroundY(initUntilPos.x, initUntilPos.z, false)
                  : 0;
              const bobOffset = computeBobPhaseOffset(pid);
              remoteUntilHolder.position.set(
                initUntilPos.x,
                initUntilGroundY + 0.18 + Math.sin(timeSec * 4.2 + bobOffset) * 0.14,
                initUntilPos.z,
              );
              remoteUntilHolder.rotation.y = remote.rotationY;
              scene.add(remoteUntilHolder);

              visual = {
                holder,
                rig,
                shadowDisc,
                vehicleRig,
                vehicleId: remote.ridingVehicle && st.currentZone === 'outside' ? remote.ridingVehicle : null,
                appearanceSig: sig,
                currX: remote.x,
                currY: remote.y,
                currZ: remote.z,
                currYaw: remote.rotationY,
                walkPhase: 0,
                untilHolder: remoteUntilHolder,
                untilRig: remoteUntilRig,
                untilRankIndex: remoteRank,
                untilX: initUntilPos.x,
                untilY: initUntilGroundY,
                untilZ: initUntilPos.z,
                untilYaw: remote.rotationY,
                untilBobOffset: bobOffset,
                chatBubble: null,
              };
              remotePlayerRigs.set(pid, visual);
            } else {
              // Rebuild 3D avatar cleanly if remote player customized appearance, name, or held item
              if (visual.appearanceSig !== sig) {
                visual.holder.remove(visual.rig.root);
                disposeObject3D(visual.rig.root);
                visual.rig.root.clear();
                visual.rig = createKenzoModel(
                  eq,
                  remote.heldItem,
                  maxAnisotropy,
                  true,
                  remote.displayName,
                );
                visual.holder.add(visual.rig.root);
                const sScale = getShadowScaleForBody(eq.body, eq.starterBody);
                visual.shadowDisc.scale.set(sScale, sScale, 1);
                visual.appearanceSig = sig;
              }

              // Upgrade remote player's Until model live if their Rank evolves
              if (visual.untilRankIndex !== remoteRank) {
                visual.untilHolder.remove(visual.untilRig.root);
                disposeObject3D(visual.untilRig.root);
                visual.untilRig = createUntilModel(remoteRank, maxAnisotropy, false);
                visual.untilHolder.add(visual.untilRig.root);
                visual.untilRankIndex = remoteRank;
                spawnUntilEvolutionFlash(
                  visual.untilHolder.position.x,
                  visual.untilHolder.position.y,
                  visual.untilHolder.position.z,
                  remoteRank,
                );
              }

              const desiredVehicle =
                remote.ridingVehicle && st.currentZone === 'outside' ? remote.ridingVehicle : null;
              if (visual.vehicleId !== desiredVehicle) {
                if (visual.vehicleRig) {
                  visual.holder.remove(visual.vehicleRig.root);
                  disposeObject3D(visual.vehicleRig.root);
                  visual.vehicleRig = null;
                }
                visual.vehicleId = desiredVehicle;
                if (desiredVehicle) {
                  visual.vehicleRig = createVehicleModel(desiredVehicle, false);
                  visual.holder.add(visual.vehicleRig.root);
                }
              }

              // Smooth position & yaw interpolation (snap cleanly on large teleports across the 3x world)
              const distSq =
                (remote.x - visual.currX) * (remote.x - visual.currX) +
                (remote.z - visual.currZ) * (remote.z - visual.currZ);
              if (distSq > 2500) {
                visual.currX = remote.x;
                visual.currY = remote.y;
                visual.currZ = remote.z;
                visual.currYaw = remote.rotationY;
                snappedRemote = true;
              } else {
                visual.currX = THREE.MathUtils.lerp(visual.currX, remote.x, posLerpAlpha);
                visual.currY = THREE.MathUtils.lerp(visual.currY, remote.y, posLerpAlpha);
                visual.currZ = THREE.MathUtils.lerp(visual.currZ, remote.z, posLerpAlpha);
                visual.currYaw += shortestAngleDiff(visual.currYaw, remote.rotationY) * rotLerpAlpha;
              }

              visual.holder.position.set(visual.currX, visual.currY, visual.currZ);
              visual.holder.rotation.y = visual.currYaw;
            }

            // Smoothly follow owner's rear-side offset + floating bobbing animation for remote Until
            const untilTargetXZ = computeRemoteUntilTargetXZ(
              visual.currX,
              visual.currZ,
              visual.currYaw,
              st.currentZone,
            );
            const targetUntilGroundY =
              st.currentZone === 'outside'
                ? getWalkableGroundY(untilTargetXZ.x, untilTargetXZ.z, false)
                : 0;
            const untilDeltaX = untilTargetXZ.x - visual.untilX;
            const untilDeltaZ = untilTargetXZ.z - visual.untilZ;
            const untilDistSq = untilDeltaX * untilDeltaX + untilDeltaZ * untilDeltaZ;

            if (snappedRemote || untilDistSq > 2500) {
              visual.untilX = untilTargetXZ.x;
              visual.untilY = targetUntilGroundY;
              visual.untilZ = untilTargetXZ.z;
              visual.untilYaw = visual.currYaw;
            } else {
              visual.untilX = THREE.MathUtils.lerp(visual.untilX, untilTargetXZ.x, untilPosLerpAlpha);
              visual.untilY = THREE.MathUtils.lerp(visual.untilY, targetUntilGroundY, untilPosLerpAlpha);
              visual.untilZ = THREE.MathUtils.lerp(visual.untilZ, untilTargetXZ.z, untilPosLerpAlpha);
              if (untilDistSq > 0.0625) {
                const travelYaw = Math.atan2(untilDeltaX, untilDeltaZ);
                visual.untilYaw += shortestAngleDiff(visual.untilYaw, travelYaw) * untilYawMoveAlpha;
              } else {
                visual.untilYaw += shortestAngleDiff(visual.untilYaw, visual.currYaw) * untilYawIdleAlpha;
              }
            }

            const remoteUntilHoverY =
              visual.untilRig.baseHoverY + Math.sin(timeSec * 4.0 + visual.untilBobOffset) * 0.13;
            visual.untilHolder.position.set(
              visual.untilX,
              visual.untilY + remoteUntilHoverY,
              visual.untilZ,
            );
            visual.untilHolder.rotation.y = visual.untilYaw;
            updateUntilAnimation(visual.untilRig, timeSec, visual.untilBobOffset, false, 0);

            visual.shadowDisc.visible = visual.vehicleId !== 'boat';

            const residualDist = Math.hypot(remote.x - visual.currX, remote.z - visual.currZ);
            const remoteMoving = remote.isMoving || residualDist > 0.08;
            const remoteAction: PlayerActionState =
              remote.actionState ?? (remoteMoving ? 'walk' : 'idle');
            if (remoteMoving || remoteAction === 'sprint' || remoteAction === 'walk') {
              visual.walkPhase += dt * (remoteAction === 'sprint' ? 17.2 : 11.5);
            } else {
              visual.walkPhase = 0;
            }

            if (visual.vehicleId === 'bicycle') {
              visual.rig.bodyGroup.rotation.set(0, 0, 0);
              visual.rig.headGroup.rotation.set(0, 0, 0);
              visual.rig.bodyGroup.position.set(0, 0.56, -0.14);
              visual.rig.leftLegPivot.rotation.set(Math.sin(visual.walkPhase * 1.4) * 0.55 - 0.3, 0, 0);
              visual.rig.rightLegPivot.rotation.set(-Math.sin(visual.walkPhase * 1.4) * 0.55 - 0.3, 0, 0);
              visual.rig.leftArmPivot.rotation.set(-0.82, 0, 0);
              visual.rig.rightArmPivot.rotation.set(-0.82, 0, 0);
            } else if (visual.vehicleId === 'scooter') {
              visual.rig.bodyGroup.rotation.set(0, 0, 0);
              visual.rig.headGroup.rotation.set(0, 0, 0);
              visual.rig.bodyGroup.position.set(0, 0.36, -0.05);
              visual.rig.leftLegPivot.rotation.set(0.05, 0, 0);
              visual.rig.rightLegPivot.rotation.set(-0.08, 0, 0);
              visual.rig.leftArmPivot.rotation.set(-0.78, 0, 0);
              visual.rig.rightArmPivot.rotation.set(-0.78, 0, 0);
            } else if (visual.vehicleId === 'boat') {
              visual.rig.bodyGroup.rotation.set(0, 0, 0);
              visual.rig.headGroup.rotation.set(0, 0, 0);
              visual.rig.bodyGroup.position.set(0, 0.16, -0.12);
              visual.rig.leftLegPivot.rotation.set(-0.95, 0, 0);
              visual.rig.rightLegPivot.rotation.set(-0.95, 0, 0);
              const rowSwing = remoteMoving ? Math.sin(timeSec * 6) * 0.35 : 0;
              visual.rig.leftArmPivot.rotation.set(-0.55 + rowSwing, 0, 0);
              visual.rig.rightArmPivot.rotation.set(-0.55 + rowSwing, 0, 0);
            } else {
              const effectiveRemoteAction: PlayerActionState =
                remoteAction === 'idle' && remoteMoving ? 'walk' : remoteAction;
              applyCharacterActionPose(
                visual.rig,
                effectiveRemoteAction,
                visual.walkPhase,
                timeSec + visual.untilBobOffset,
                remote.heldItem,
                0,
              );
            }

            updateKenzoVfxAnimations(visual.rig, timeSec, dt, remoteMoving);

            if (visual.vehicleRig && remoteMoving) {
              for (const w of visual.vehicleRig.wheels) {
                w.rotation.x += dt * 9.5;
              }
              visual.vehicleRig.oars.forEach((oar, idx) => {
                const side = idx === 0 ? -1 : 1;
                oar.rotation.y = Math.sin(timeSec * 6) * 0.42 * side;
              });
            }
          });
        }

        // Until 3D Position, Floating Animation & Direct Touch 360° Jump-Spin + Tail Wag Reaction
        const untilWorldPos = gameToWorld(untilBot.x, untilBot.y, st.currentZone);
        const untilGroundY =
          st.currentZone === 'outside'
            ? getWalkableGroundY(untilWorldPos.x, untilWorldPos.z, false)
            : 0;
        let reactJumpY = 0;
        let reactSpinY = 0;
        let isUntilReacting = false;
        const uReact = untilReactRef.current;
        if (uReact.active) {
          uReact.elapsed += dt;
          if (uReact.elapsed >= uReact.duration) {
            uReact.active = false;
            uReact.elapsed = 0;
          } else {
            isUntilReacting = true;
            const p = uReact.elapsed / uReact.duration;
            // Joyful parabolic jump arc + smooth 360° full spin
            reactJumpY = Math.sin(Math.PI * p) * 0.92;
            const easedSpin = 1 - Math.pow(1 - p, 3);
            reactSpinY = easedSpin * Math.PI * 2;
          }
        }

        const untilBaseHover = untilRig ? untilRig.baseHoverY : 0.18;
        const untilHoverY = untilBaseHover + Math.sin(timeSec * 4.0) * 0.13 + reactJumpY;
        untilHolder.position.set(untilWorldPos.x, untilGroundY + untilHoverY, untilWorldPos.z);
        untilHolder.rotation.y = untilBot.yaw;
        if (untilRig) {
          untilRig.bodyGroup.rotation.y = reactSpinY;
          updateUntilAnimation(untilRig, timeSec, 0, isUntilReacting, uReact.elapsed);
        }

        // Outside-only 3D world animations
        if (st.currentZone === 'outside') {
          outsideWorld.brokenBridgeGroup.visible = !st.bridgeRepaired;
          outsideWorld.repairedBridgeGroup.visible = st.bridgeRepaired;
          if (!st.bridgeRepaired) {
            const pulse = 0.45 + Math.abs(Math.sin(timeSec * 4.5)) * 0.75;
            outsideWorld.bridgeBeaconMat.emissiveIntensity = pulse;
          }

          // Water & Ocean / Cloud Sea subtle motion
          outsideWorld.waterMesh.position.y = -0.22 + Math.sin(timeSec * 2.2) * 0.025;
          outsideWorld.oceanMesh.position.y = -0.95 + Math.sin(timeSec * 1.4) * 0.04;

          // ==================== DYNAMIC MULTIPLAYER HOUSING PLOTS (PLOT #1 – PLOT #8) ====================
          // Each online player (local + remote) receives 1 unique plot synced via Supabase Presence;
          // houses disappear & revert to "Vacant Lot (Kavling Kosong)" the moment their owner goes offline.
          const localHouseProfile = getLocalPlayerHouseProfile(st);
          const houseParticipants: HousingParticipant[] = [
            {
              playerId: st.localPlayerId,
              displayName: localPlayer.displayName,
              rankIndex: st.rankIndex,
              assignedPlotIndex: localPlotOutRef.current.current,
              houseProfile: localHouseProfile,
              isLocal: true,
            },
          ];
          if (st.multiplayer.mode === 'multiplayer' && activeRemoteMap.size > 0) {
            activeRemoteMap.forEach((remote, pid) => {
              if (pid === st.localPlayerId) return;
              houseParticipants.push({
                playerId: pid,
                displayName: remote.displayName,
                rankIndex: Number.isFinite(remote.rankIndex) ? remote.rankIndex : 0,
                assignedPlotIndex: remote.assignedPlotIndex,
                houseProfile: remote.houseProfile,
                isLocal: false,
              });
            });
          }

          const resolvedPlots = resolveUniquePlotAssignments(houseParticipants);
          const activeOwnerIds = new Set<PlayerId>();
          const occupiedPlotSet = new Set<number>();

          for (const assignment of resolvedPlots) {
            activeOwnerIds.add(assignment.playerId);
            occupiedPlotSet.add(assignment.plotIndex);
            const plot = RESIDENTIAL_HOUSE_PLOTS[assignment.plotIndex];
            if (!plot) continue;

            const nextProfileSig = getHouseProfileSignature(assignment.houseProfile);
            const existing = dynamicHouses.get(assignment.playerId);
            if (!existing) {
              const houseGroup = createPlayerHouse3D(
                assignment.displayName,
                assignment.rankIndex,
                assignment.houseProfile,
                plot,
                maxAnisotropy,
              );
              outsideWorld.group.add(houseGroup);
              dynamicHouses.set(assignment.playerId, {
                playerId: assignment.playerId,
                plotId: plot.id,
                group: houseGroup,
                displayName: assignment.displayName,
                rankIndex: assignment.rankIndex,
                houseProfile: assignment.houseProfile,
                profileSig: nextProfileSig,
                wx: plot.wx,
                wz: plot.wz,
                rotY: plot.rotY,
                isLocal: assignment.isLocal,
              });
            } else if (
              existing.plotId !== plot.id ||
              existing.displayName !== assignment.displayName ||
              existing.rankIndex !== assignment.rankIndex ||
              existing.profileSig !== nextProfileSig
            ) {
              outsideWorld.group.remove(existing.group);
              disposeObject3D(existing.group);
              const rebuiltGroup = createPlayerHouse3D(
                assignment.displayName,
                assignment.rankIndex,
                assignment.houseProfile,
                plot,
                maxAnisotropy,
              );
              outsideWorld.group.add(rebuiltGroup);
              existing.plotId = plot.id;
              existing.group = rebuiltGroup;
              existing.displayName = assignment.displayName;
              existing.rankIndex = assignment.rankIndex;
              existing.houseProfile = assignment.houseProfile;
              existing.profileSig = nextProfileSig;
              existing.wx = plot.wx;
              existing.wz = plot.wz;
              existing.rotY = plot.rotY;
            }
          }

          // Immediately remove & dispose houses of any player who went offline / left server
          dynamicHouses.forEach((_house, pid) => {
            if (!activeOwnerIds.has(pid)) {
              removeDynamicHouse(pid);
            }
          });

          // Toggle "Vacant Lot (Kavling Kosong)" signboard on every unoccupied plot (#1–#8)
          vacantPlotsRig.plots.forEach((vPlot, plotId) => {
            vPlot.vacantSignGroup.visible = !occupiedPlotSet.has(plotId);
          });

          // Spawn Valley & Unified 4-Tier Landmark + Forcefield Gate Animations
          updateBiomeAnimations(outsideWorld.biomes.animated, 'spawn_island', timeSec, dt);
          updateUnifiedTieredWorld(
            outsideWorld.tieredWorld,
            timeSec,
            dt,
            st.completedMainMissions,
            playerWorldPos.z,
          );

          // Live-update all 4 Giant 3D Hall of Fame Leaderboard Billboards across all 4 Rank Zones
          const leaderboardEntries: LeaderboardEntry[] = [
            {
              playerId: st.localPlayerId,
              displayName: localPlayer.displayName,
              rank: RANKS[Math.max(0, Math.min(RANKS.length - 1, st.rankIndex))] ?? 'NOOB',
              rankIndex: st.rankIndex,
              completedMainMissions: st.completedMainMissions,
              coins: st.coins,
              isLocal: true,
            },
          ];
          if (st.multiplayer.mode === 'multiplayer' && activeRemoteMap.size > 0) {
            activeRemoteMap.forEach((remote, pid) => {
              if (pid === st.localPlayerId) return;
              const rIdx = Math.max(0, Math.min(RANKS.length - 1, remote.rankIndex || 0));
              leaderboardEntries.push({
                playerId: pid,
                displayName: remote.displayName,
                rank: RANKS[rIdx] ?? 'NOOB',
                rankIndex: rIdx,
                completedMainMissions: Math.max(0, remote.completedMainMissions || 0),
                coins: Math.max(0, remote.coins || 0),
                isLocal: false,
              });
            });
          }
          const serverOnlineCount =
            st.multiplayer.mode === 'multiplayer'
              ? Math.max(1, leaderboardEntries.length)
              : 1;
          const serverTitle =
            st.multiplayer.mode === 'multiplayer'
              ? getCompactRoomLabel(st.multiplayer)
              : 'Solo World';
          updateHallOfFameBillboards(
            hallOfFameRig,
            leaderboardEntries,
            serverOnlineCount,
            serverTitle,
            timeSec,
          );

          // Live-update all 4 Giant 2nd 3D Billboards ("TODAY'S PLAYTIME RECORD")
          // Merges saved Supabase/offline daily records + live online Presence + local player
          const playtimeMap = new Map<string, PlaytimeLeaderboardEntry>();
          const savedTodayRows = dbPlaytimeRecordsRef.current;
          for (let i = 0; i < savedTodayRows.length; i++) {
            const row = savedTodayRows[i];
            if (!row || !row.playerId) continue;
            playtimeMap.set(row.playerId, {
              playerId: row.playerId,
              displayName: row.displayName,
              rank: row.rank,
              rankIndex: row.rankIndex,
              todayPlaySeconds: row.totalSeconds,
              isOnline: false,
              isLocal: row.playerId === st.localPlayerId,
            });
          }
          if (st.multiplayer.mode === 'multiplayer' && activeRemoteMap.size > 0) {
            activeRemoteMap.forEach((remote, pid) => {
              if (pid === st.localPlayerId) return;
              const prev = playtimeMap.get(pid);
              const rIdx = Math.max(0, Math.min(RANKS.length - 1, remote.rankIndex || 0));
              playtimeMap.set(pid, {
                playerId: pid,
                displayName: remote.displayName,
                rank: RANKS[rIdx] ?? 'NOOB',
                rankIndex: rIdx,
                todayPlaySeconds: Math.max(prev?.todayPlaySeconds ?? 0, remote.todayPlaySeconds || 0),
                isOnline: true,
                isLocal: false,
              });
            });
          }
          const prevLocalPlay = playtimeMap.get(st.localPlayerId);
          const localPlaySecs = Math.max(
            prevLocalPlay?.todayPlaySeconds ?? 0,
            Math.floor(localPlaySecondsRef.current || 0),
          );
          playtimeMap.set(st.localPlayerId, {
            playerId: st.localPlayerId,
            displayName: localPlayer.displayName,
            rank: RANKS[Math.max(0, Math.min(RANKS.length - 1, st.rankIndex))] ?? 'NOOB',
            rankIndex: st.rankIndex,
            todayPlaySeconds: localPlaySecs,
            isOnline: true,
            isLocal: true,
          });

          updatePlaytimeBillboards(
            playtimeBillboardsRig,
            Array.from(playtimeMap.values()),
            playDateRef.current,
            serverOnlineCount,
            serverTitle,
            timeSec,
          );

          // Treasure chest lid open/closed
          const targetLidRot = st.chestOpened ? -1.45 : 0;
          outsideWorld.chestLidPivot.rotation.x = THREE.MathUtils.damp(
            outsideWorld.chestLidPivot.rotation.x,
            targetLidRot,
            7,
            dt,
          );

          // Officer Bob quest marker ONLY when Officer Bob is the active mission target!
          if (officerBobRig.questMarker) {
            officerBobRig.questMarker.visible = activeMissionTarget?.actionType === 'mission_npc';
            officerBobRig.questMarker.position.y = 3.32 + Math.sin(timeSec * 5) * 0.14;
            officerBobRig.questMarker.rotation.y = timeSec * 2.0;
          }
          const bobDist = Math.hypot(player.x - missionNPC.x, player.y - missionNPC.y);
          if (bobDist < 85) {
            const facePlayer = Math.atan2(player.x - missionNPC.x, player.y - missionNPC.y);
            officerBobRig.root.rotation.y +=
              shortestAngleDiff(officerBobRig.root.rotation.y, facePlayer) * Math.min(1, dt * 6);
          }

          // Roaming Bots
          roamingBots.forEach((bot, idx) => {
            const rig = roamingBotRigs[idx];
            if (!rig) return;
            const bp = gameToWorld(bot.x, bot.y, 'outside');
            const by = getWalkableGroundY(bp.x, bp.z, false);
            rig.root.position.set(bp.x, by, bp.z);
            rig.root.rotation.y = bot.yaw;
            const legSwing = bot.isMoving ? Math.sin(bot.walkPhase) * 0.45 : 0;
            rig.leftLeg.rotation.x = legSwing;
            rig.rightLeg.rotation.x = -legSwing;
          });

          // Parked Vehicles
          (['bicycle', 'boat', 'scooter'] as VehicleId[]).forEach((vId) => {
            const rig = parkedVehicleRigs[vId];
            rig.root.visible = st.ridingVehicle !== vId;
            if (!rig.root.visible) return;
            const vp = gameToWorld(st.vehiclePositions[vId].x, st.vehiclePositions[vId].y, 'outside');
            const yPos =
              vId === 'boat'
                ? -0.2 + Math.sin(timeSec * 2.8) * 0.05
                : getWalkableGroundY(vp.x, vp.z, false);
            rig.root.position.set(vp.x, yPos, vp.z);
          });

          // Roaming Animals
          animals.forEach((animal, idx) => {
            const rig = animalRigs[idx];
            if (!rig) return;
            const ap = gameToWorld(animal.x, animal.y, 'outside');
            const ay = getWalkableGroundY(ap.x, ap.z, false);
            rig.root.position.set(ap.x, ay, ap.z);
            rig.root.rotation.y = animal.yaw;
            const hop = animal.isMoving ? Math.abs(Math.sin(animal.walkPhase)) * 0.08 : 0;
            rig.bodyGroup.position.y = hop;
            rig.legs.forEach((leg, li) => {
              const dir = li % 2 === 0 ? 1 : -1;
              leg.rotation.x = animal.isMoving ? Math.sin(animal.walkPhase) * 0.45 * dir : 0;
            });
          });

          // Outside Pickups bobbing & spinning (driven by worldItems[id].heldByPlayerId === null)
          outsideWorld.pickups.forEach((pv) => {
            const wItem = st.worldItems.find((w) => w.id === pv.worldItemId);
            pv.group.visible = wItem ? wItem.heldByPlayerId === null : pv.itemId !== localPlayer.heldItem;
            if (pv.group.visible) {
              pv.mesh.position.y = pv.baseY + Math.sin(timeSec * 3.5) * 0.14;
              pv.mesh.rotation.y = timeSec * 1.6;
            }
          });

          // Golden Waypoint Arrow toward Active Mission Target (Officer Bob, Mission Door, Item, Vehicle or Animal)
          const wayTargetX =
            activeMissionTarget && activeMissionTarget.zone === 'outside'
              ? activeMissionTarget.x
              : missionNPC.x;
          const wayTargetY =
            activeMissionTarget && activeMissionTarget.zone === 'outside'
              ? activeMissionTarget.y
              : missionNPC.y;
          const distToTarget = Math.hypot(wayTargetX - player.x, wayTargetY - player.y);
          waypointGroup.visible =
            Boolean(activeMissionTarget && activeMissionTarget.zone === 'outside') &&
            distToTarget > 55 &&
            !dialogOpenRef.current;
          if (waypointGroup.visible) {
            waypointGroup.position.set(
              playerWorldPos.x,
              playerGroundY + 0.25 + Math.sin(timeSec * 5) * 0.08,
              playerWorldPos.z,
            );
            waypointGroup.rotation.y = Math.atan2(wayTargetX - player.x, wayTargetY - player.y);
          }
        } else {
          // Interior animations (furniture highlight ring, indoor pickups, indoor waypoint arrow)
          const hasIndoorTarget = Boolean(
            activeMissionTarget && activeMissionTarget.zone === st.currentZone,
          );
          const indoorDist = hasIndoorTarget
            ? Math.hypot(activeMissionTarget!.x - player.x, activeMissionTarget!.y - player.y)
            : 0;
          waypointGroup.visible = hasIndoorTarget && indoorDist > 95 && !dialogOpenRef.current;
          if (waypointGroup.visible && activeMissionTarget) {
            waypointGroup.position.set(
              playerWorldPos.x,
              0.25 + Math.sin(timeSec * 5) * 0.08,
              playerWorldPos.z,
            );
            waypointGroup.rotation.y = Math.atan2(
              activeMissionTarget.x - player.x,
              activeMissionTarget.y - player.y,
            );
          }
          const iWorld = interiorWorlds[st.currentZone];
          iWorld.pickups.forEach((pv) => {
            const wItem = st.worldItems.find((w) => w.id === pv.worldItemId);
            pv.group.visible = wItem ? wItem.heldByPlayerId === null : pv.itemId !== localPlayer.heldItem;
            if (pv.group.visible) {
              pv.mesh.position.y = pv.baseY + Math.sin(timeSec * 3.5) * 0.14;
              pv.mesh.rotation.y = timeSec * 1.6;
            }
          });
          if (iWorld.npcRig?.questMarker) {
            iWorld.npcRig.questMarker.position.y = 3.32 + Math.sin(timeSec * 5) * 0.14;
            iWorld.npcRig.questMarker.rotation.y = timeSec * 2.0;
          }
          // Live animations for Papa (typing at creative computer) and Mama (scrolling smartphone on sofa)
          for (let fi = 0; fi < iWorld.familyRigs.length; fi++) {
            const { rig } = iWorld.familyRigs[fi];
            if (rig.memberId === 'dad') {
              rig.leftArmPivot.rotation.x = 0.08 + Math.sin(timeSec * 12.5) * 0.14;
              rig.rightArmPivot.rotation.x = 0.08 + Math.sin(timeSec * 12.5 + 2.4) * 0.14;
              rig.leftArmPivot.rotation.y = 0.22 + Math.sin(timeSec * 4.2) * 0.05;
              rig.rightArmPivot.rotation.y = -0.22 + Math.cos(timeSec * 4.6) * 0.05;
              rig.headGroup.rotation.y = Math.sin(timeSec * 1.4) * 0.16;
              rig.headGroup.rotation.x = -0.05 + Math.sin(timeSec * 2.6) * 0.04;
              rig.bodyGroup.position.y = Math.sin(timeSec * 2.2) * 0.018;
            } else {
              // Mama relaxing on sofa & smoothly scrolling her glowing smartphone
              rig.bodyGroup.position.y = Math.sin(timeSec * 1.8) * 0.016;
              rig.headGroup.rotation.x = 0.18 + Math.sin(timeSec * 1.3) * 0.045;
              rig.headGroup.rotation.y = Math.sin(timeSec * 0.9) * 0.11;
              rig.leftArmPivot.rotation.x = -0.18 + Math.sin(timeSec * 1.6) * 0.025;
              rig.rightArmPivot.rotation.x = -0.16 + Math.sin(timeSec * 5.2) * 0.12;
              rig.rightArmPivot.rotation.z = Math.sin(timeSec * 2.6) * 0.06;
              if (rig.phoneScreenMat) {
                rig.phoneScreenMat.emissiveIntensity = 0.82 + Math.sin(timeSec * 3.8) * 0.18;
              }
            }
          }
          for (let mi = 0; mi < iWorld.monitorScreenMats.length; mi++) {
            iWorld.monitorScreenMats[mi].emissiveIntensity =
              0.78 + Math.sin(timeSec * 2.9 + mi * 1.4) * 0.15;
          }
          // Gentle clockwise motion for the Living Room wall clock hands
          if (iWorld.clockMinuteHand) {
            iWorld.clockMinuteHand.rotation.z = -(timeSec * 0.14);
          }
          if (iWorld.clockHourHand) {
            iWorld.clockHourHand.rotation.z = -(timeSec * 0.012 + 0.85);
          }
          const hId = highlightedFurnitureRef.current;
          if (hId && iWorld.furnitureCenters.has(hId)) {
            const fc = iWorld.furnitureCenters.get(hId)!;
            iWorld.highlightRing.visible = true;
            iWorld.highlightRing.position.set(fc.x, 0.08, fc.z);
            const pulseScale = 1 + Math.sin(timeSec * 6) * 0.06;
            iWorld.highlightRing.scale.set(fc.rx * pulseScale, fc.rz * pulseScale, 1);
          } else {
            iWorld.highlightRing.visible = false;
          }
        }

        // Update 3D Particle Bursts
        for (let i = particles3D.length - 1; i >= 0; i--) {
          const p = particles3D[i];
          p.life -= dt;
          if (p.life <= 0) {
            scene.remove(p.mesh);
            (p.mesh.material as THREE.Material).dispose();
            particles3D.splice(i, 1);
            continue;
          }
          p.vy -= 9.5 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt);
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += dt * 5;
          p.mesh.rotation.y += dt * 4;
          const ratio = Math.max(0, p.life / p.maxLife);
          p.mesh.scale.setScalar(ratio);
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
        }

        // Keep directional sun shadow frustum, sky dome & afternoon sun disc aligned with Kenzo (including high citadel elevations)
        syncAtmosphereToPlayer(
          atmo,
          playerWorldPos.x,
          playerWorldPos.z,
          st.currentZone === 'outside',
          playerWorldY,
        );

        // Update 3D Third-Person 360° Free-Vertical-Look Spherical Orbit Camera
        // Supports full 360° horizontal orbit AND looking up to ~83° skyward toward tall towers & PRO Golden Citadel
        // while resting safely above ground/terrain so the camera never clips through the floor.
        const targetY = dialogOpenRef.current ? 0.9 : 1.55;
        const pivotX = playerWorldPos.x;
        const pivotY = playerGroundY + targetY;
        const pivotZ = playerWorldPos.z;

        const cosPitch = Math.cos(camCtrl.pitch);
        const sinPitch = Math.sin(camCtrl.pitch);
        const sinYaw = Math.sin(camCtrl.yaw);
        const cosYaw = Math.cos(camCtrl.yaw);

        // True camera gaze unit vector (negative pitch => positive gazeY => looking UP at the sky & citadel!)
        const gazeX = -sinYaw * cosPitch;
        const gazeY = -sinPitch;
        const gazeZ = -cosYaw * cosPitch;

        // When pitching steeply upward, maintain a clean rear horizontal standoff so Kenzo never blocks the sky view
        const minUpHoriz = Math.min(camCtrl.dist, st.currentZone === 'outside' ? 3.2 : 2.6);
        const horizDist =
          camCtrl.pitch < 0
            ? Math.max(minUpHoriz, camCtrl.dist * cosPitch)
            : camCtrl.dist * cosPitch;
        const rawCamY = pivotY + camCtrl.dist * sinPitch;

        _desiredCamPos.set(
          pivotX + sinYaw * horizDist,
          rawCamY,
          pivotZ + cosYaw * horizDist,
        );

        if (st.currentZone !== 'outside') {
          // Smooth 360° indoor orbit bounds — outer walls fade to 25% via surgical raycasting
          const { w: roomW, h: roomH } = getInteriorDimensions(st.currentZone);
          const halfRoomW = (roomW * WORLD_SCALE) / 2;
          const halfRoomD = (roomH * WORLD_SCALE) / 2;
          const isHouse = st.currentZone === 'house';
          const minX = isHouse ? -halfRoomW - 2.6 : -halfRoomW + 1.05;
          const maxX = isHouse ? halfRoomW + 2.6 : halfRoomW - 1.05;
          const minZ = isHouse ? -halfRoomD - 2.6 : -halfRoomD + 1.1;
          const maxZ = isHouse ? halfRoomD + 3.2 : halfRoomD + 2.4;
          const offX = _desiredCamPos.x - pivotX;
          const offY = _desiredCamPos.y - pivotY;
          const offZ = _desiredCamPos.z - pivotZ;
          let tMax = 1.0;
          if (offX < -0.0001 && _desiredCamPos.x < minX) {
            tMax = Math.min(tMax, (minX - pivotX) / offX);
          } else if (offX > 0.0001 && _desiredCamPos.x > maxX) {
            tMax = Math.min(tMax, (maxX - pivotX) / offX);
          }
          if (offZ < -0.0001 && _desiredCamPos.z < minZ) {
            tMax = Math.min(tMax, (minZ - pivotZ) / offZ);
          } else if (offZ > 0.0001 && _desiredCamPos.z > maxZ) {
            tMax = Math.min(tMax, (maxZ - pivotZ) / offZ);
          }
          tMax = THREE.MathUtils.clamp(tMax, 0.24, 1.0);
          _desiredCamPos.set(
            pivotX + offX * tMax,
            THREE.MathUtils.clamp(pivotY + offY * tMax, 0.58, isHouse ? 9.2 : 10.6),
            pivotZ + offZ * tMax,
          );
        } else {
          // Safe ground-clearance floor: camera rests cleanly just above terrain/platform when looking straight up
          const groundUnderCam = Math.max(
            -0.15,
            getWalkableGroundY(_desiredCamPos.x, _desiredCamPos.z, false),
          );
          const safeFloorY = Math.max(playerGroundY + 0.45, groundUnderCam + 0.5);
          if (_desiredCamPos.y < safeFloorY) {
            _desiredCamPos.y = safeFloorY;
          }

          // Keep outdoor camera from ever clipping inside any 3x civic building mesh
          for (const b of BUILDINGS) {
            if (b.id === 'house') continue;
            const pMin = gameToWorld(b.x, b.y, 'outside');
            const pMax = gameToWorld(b.x + b.w, b.y + b.h, 'outside');
            const minX = pMin.x - 1.2;
            const maxX = pMax.x + 1.2;
            const minZ = pMin.z - 1.2;
            const maxZ = pMax.z + 1.4;
            const roofTop = 22.0;
            if (
              _desiredCamPos.x > minX &&
              _desiredCamPos.x < maxX &&
              _desiredCamPos.z > minZ &&
              _desiredCamPos.z < maxZ &&
              _desiredCamPos.y < roofTop
            ) {
              const dLeft = _desiredCamPos.x - minX;
              const dRight = maxX - _desiredCamPos.x;
              const dBack = _desiredCamPos.z - minZ;
              const dFront = maxZ - _desiredCamPos.z;
              const dTop = roofTop - _desiredCamPos.y;
              const best = Math.min(dLeft, dRight, dBack, dFront, dTop);
              if (best === dTop) _desiredCamPos.y = roofTop;
              else if (best === dFront) _desiredCamPos.z = maxZ;
              else if (best === dBack) _desiredCamPos.z = minZ;
              else if (best === dLeft) _desiredCamPos.x = minX;
              else _desiredCamPos.x = maxX;
            }
          }
        }

        // Aim along the true spherical gaze direction from the final camera position:
        // - Looking level/down: aims directly through Kenzo's center.
        // - Looking up (pitch < 0): smoothly tilts gaze up to 83° toward the sky, towers & PRO Golden Citadel!
        if (camCtrl.pitch < 0 && !dialogOpenRef.current) {
          const lookAheadDist = Math.max(16.0, camCtrl.dist);
          _lookTarget.set(
            _desiredCamPos.x + gazeX * lookAheadDist,
            _desiredCamPos.y + gazeY * lookAheadDist,
            _desiredCamPos.z + gazeZ * lookAheadDist,
          );
        } else {
          _lookTarget.set(pivotX, pivotY, pivotZ);
        }

        camera.position.copy(_desiredCamPos);
        camera.lookAt(_lookTarget);
        camera.updateMatrixWorld();

        // Surgical Indoor Raycast Occlusion Fade:
        // Only the exact wall segment(s) or doorframe directly between camera & player fade smoothly to 25% opacity.
        // Every other room wall stays 100% opaque (transparent: false, depthWrite: true) for crisp residential interiors.
        if (st.currentZone !== 'outside') {
          const iWorld = interiorWorlds[st.currentZone];
          if (iWorld.wallFadeSegments.length > 0 && iWorld.wallHitMeshes.length > 0) {
            _occludedWallIndices.clear();
            _rayRight.set(Math.cos(camCtrl.yaw), 0, -Math.sin(camCtrl.yaw));

            const castOcclusionRay = (tx: number, ty: number, tz: number) => {
              _rayTarget.set(tx, ty, tz);
              _rayDir.subVectors(_rayTarget, camera.position);
              const rayDist = _rayDir.length();
              if (rayDist <= 0.45) return;
              _rayDir.multiplyScalar(1 / rayDist);
              _wallRaycaster.set(camera.position, _rayDir);
              _wallRaycaster.near = 0.05;
              _wallRaycaster.far = Math.max(0.1, rayDist - 0.36);
              _wallRayHits.length = 0;
              _wallRaycaster.intersectObjects(iWorld.wallHitMeshes, false, _wallRayHits);
              for (let hi = 0; hi < _wallRayHits.length; hi++) {
                const segIdx = _wallRayHits[hi].object.userData.wallSegIdx;
                if (typeof segIdx === 'number') {
                  _occludedWallIndices.add(segIdx);
                }
              }
            };

            // 4-point silhouette raycast (torso, head, left/right shoulders) so wall behind/around avatar stays solid
            castOcclusionRay(playerWorldPos.x, playerGroundY + 1.15, playerWorldPos.z);
            castOcclusionRay(playerWorldPos.x, playerGroundY + 1.9, playerWorldPos.z);
            castOcclusionRay(
              playerWorldPos.x + _rayRight.x * 0.42,
              playerGroundY + 1.35,
              playerWorldPos.z + _rayRight.z * 0.42,
            );
            castOcclusionRay(
              playerWorldPos.x - _rayRight.x * 0.42,
              playerGroundY + 1.35,
              playerWorldPos.z - _rayRight.z * 0.42,
            );

            for (let si = 0; si < iWorld.wallFadeSegments.length; si++) {
              const seg = iWorld.wallFadeSegments[si];
              const goalOpacity = _occludedWallIndices.has(si) ? 0.25 : 1.0;
              seg.currentOpacity = THREE.MathUtils.damp(seg.currentOpacity, goalOpacity, 11, dt);
              const shouldBeTransparent = seg.currentOpacity < 0.985;
              const appliedOpacity = shouldBeTransparent ? seg.currentOpacity : 1.0;
              for (let mi = 0; mi < seg.materials.length; mi++) {
                const mat = seg.materials[mi];
                mat.opacity = appliedOpacity;
                mat.depthWrite = !shouldBeTransparent;
                if (mat.transparent !== shouldBeTransparent) {
                  mat.transparent = shouldBeTransparent;
                  mat.needsUpdate = true;
                }
              }
            }
          }
        }

        // Project active InteractTarget 3D world position to screen for Contextual Floating Action Button
        const btnEl = floatingBtnRef.current;
        const activeInteract = currentTargetRef.current;
        if (btnEl) {
          if (activeInteract && !dialogOpenRef.current && !pausedRef.current) {
            const anchor = resolveInteractAnchor3D(
              activeInteract,
              st,
              player,
              missionNPC,
              roamingBots,
              animals,
              st.currentZone !== 'outside' ? getActiveInteriorRoom(st.currentZone) : null,
            );
            _projVec.set(anchor.wx, anchor.wy, anchor.wz);
            _projVec.project(camera);

            const cw = Math.max(1, container.clientWidth);
            const ch = Math.max(1, container.clientHeight);
            let sx = (_projVec.x * 0.5 + 0.5) * cw;
            let sy = (-_projVec.y * 0.5 + 0.5) * ch;

            if (_projVec.z > 1) {
              sx = cw * 0.5;
              sy = ch * 0.65;
            }

            const marginX = 82;
            const topSafe = 92;
            const bottomSafe = 74;
            sx = THREE.MathUtils.clamp(sx, marginX, Math.max(marginX, cw - marginX));
            sy = THREE.MathUtils.clamp(sy, topSafe, Math.max(topSafe, ch - bottomSafe));

            // Keep clear of bottom-left joystick & top-right minimap/zoom column
            if (sx < 168 && sy > ch - 168) {
              sy = Math.max(topSafe, ch - 172);
            }
            if (sx > cw - 155 && sy < 325) {
              sx = Math.max(marginX, cw - 165);
            }

            btnEl.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -100%)`;
            btnEl.style.opacity = '1';
          } else {
            btnEl.style.opacity = '0';
          }
        }

        // Project Until's 3D head position to screen for non-blocking Until Speech Bubble (direct tap feedback)
        const uBubbleEl = untilBubbleRef.current;
        if (uBubbleEl) {
          if (untilBubbleDataRef.current && !dialogOpenRef.current && !pausedRef.current) {
            _untilProjVec.set(
              untilHolder.position.x,
              untilHolder.position.y + 2.15,
              untilHolder.position.z,
            );
            _untilProjVec.project(camera);
            const cw = Math.max(1, container.clientWidth);
            const ch = Math.max(1, container.clientHeight);
            let ux = (_untilProjVec.x * 0.5 + 0.5) * cw;
            let uy = (-_untilProjVec.y * 0.5 + 0.5) * ch;
            if (_untilProjVec.z > 1) {
              ux = cw * 0.5;
              uy = ch * 0.34;
            }
            const padX = 138;
            ux = THREE.MathUtils.clamp(ux, padX, Math.max(padX, cw - padX));
            uy = THREE.MathUtils.clamp(uy, 108, Math.max(108, ch - 110));
            uBubbleEl.style.transform = `translate3d(${Math.round(ux)}px, ${Math.round(uy)}px, 0) translate(-50%, -100%)`;
            uBubbleEl.style.opacity = '1';
          } else {
            uBubbleEl.style.opacity = '0';
          }
        }

        // Update 5-second Floating 3D Chat Bubbles above local & remote players' heads
        const nowEpochMs = Date.now();
        const chatMap = chatBubblesOutRef.current.current;

        const localBubbleData = chatMap.get(st.localPlayerId);
        if (localBubbleData) {
          if (localBubbleData.expiresAt <= nowEpochMs) {
            chatMap.delete(st.localPlayerId);
            if (localChatBubble) {
              disposePlayerChatBubble3D(localChatBubble);
              localChatBubble = null;
            }
          } else {
            if (!localChatBubble || localChatBubble.id !== localBubbleData.id) {
              if (localChatBubble) disposePlayerChatBubble3D(localChatBubble);
              localChatBubble = createPlayerChatBubble3D(localBubbleData, nowEpochMs);
              kenzoHolder.add(localChatBubble.sprite);
            }
            const stillAlive = updatePlayerChatBubble3D(
              localChatBubble,
              nowEpochMs,
              camera,
              3.55,
              dialogOpenRef.current,
            );
            if (!stillAlive) {
              disposePlayerChatBubble3D(localChatBubble);
              localChatBubble = null;
              chatMap.delete(st.localPlayerId);
            }
          }
        } else if (localChatBubble) {
          disposePlayerChatBubble3D(localChatBubble);
          localChatBubble = null;
        }

        remotePlayerRigs.forEach((visual, pid) => {
          const rBubbleData = chatMap.get(pid);
          if (rBubbleData) {
            if (rBubbleData.expiresAt <= nowEpochMs) {
              chatMap.delete(pid);
              if (visual.chatBubble) {
                disposePlayerChatBubble3D(visual.chatBubble);
                visual.chatBubble = null;
              }
            } else {
              if (!visual.chatBubble || visual.chatBubble.id !== rBubbleData.id) {
                if (visual.chatBubble) disposePlayerChatBubble3D(visual.chatBubble);
                visual.chatBubble = createPlayerChatBubble3D(rBubbleData, nowEpochMs);
                visual.holder.add(visual.chatBubble.sprite);
              }
              const stillAlive = updatePlayerChatBubble3D(
                visual.chatBubble,
                nowEpochMs,
                camera,
                3.55,
                dialogOpenRef.current,
              );
              if (!stillAlive) {
                disposePlayerChatBubble3D(visual.chatBubble);
                visual.chatBubble = null;
                chatMap.delete(pid);
              }
            }
          } else if (visual.chatBubble) {
            disposePlayerChatBubble3D(visual.chatBubble);
            visual.chatBubble = null;
          }
        });

        // Update ALL 3D nameplates: zoom-locked compact screen scale, proximity fade, hide Until & deduplicate [MISI] target
        const activeMissionOwnerId =
          activeMissionTarget && activeMissionTarget.zone === st.currentZone
            ? activeMissionTarget.ownerId
            : null;
        updateAll3DLabels(
          scene,
          camera,
          playerWorldPos.x,
          playerWorldPos.z,
          activeMissionOwnerId,
          dialogOpenRef.current,
        );

        renderer.render(scene, camera);

        // Update Top-Right 2D Minimap (organic island + pulsing mission radar + multiplayer friend radar dots)
        if (minimapRef.current) {
          const mCtx = minimapRef.current.getContext('2d');
          if (mCtx) {
            minimapRemoteMarkers.length = 0;
            if (st.multiplayer.mode === 'multiplayer' && activeRemoteMap.size > 0) {
              activeRemoteMap.forEach((remote, pid) => {
                if (pid === st.localPlayerId) return;
                const visual = remotePlayerRigs.get(pid);
                const wx = visual ? visual.currX : remote.x;
                const wz = visual ? visual.currZ : remote.z;
                const gPos = worldToGame(wx, wz, st.currentZone);
                minimapRemoteMarkers.push({
                  playerId: pid,
                  displayName: remote.displayName,
                  x: gPos.x,
                  y: gPos.y,
                });
              });
            }
            const showRemoteLabels = minimapRef.current.dataset.showLabels === '1';
            renderMinimapScene(
              mCtx,
              st.currentZone,
              player,
              missionNPC,
              roamingBots,
              st.bridgeRepaired,
              st.currentRegion,
              activeMissionTarget,
              timeSec,
              minimapRemoteMarkers,
              showRemoteLabels,
              st.currentZone === 'house' ? activeHouseInteriorDef : null,
            );
          }
        }

        scheduleNext(tick);
      };

      scheduleNext(tick);

      return () => {
        disposed = true;
        raycastUntilFnRef.current = null;
        localTransformOutRef.current.current.ready = false;
        window.removeEventListener('resize', resize);
        window.removeEventListener('orientationchange', scheduleResize);
        document.removeEventListener('fullscreenchange', scheduleResize);
        document.removeEventListener('webkitfullscreenchange', scheduleResize);
        window.visualViewport?.removeEventListener('resize', resize);
        if (delayedResizeTimer !== null) window.clearTimeout(delayedResizeTimer);
        if (animId) cancelAnimationFrame(animId);
        if (timerId !== null) window.clearTimeout(timerId);

        Array.from(remotePlayerRigs.keys()).forEach(removeRemoteVisual);
        Array.from(dynamicHouses.keys()).forEach(removeDynamicHouse);
        if (localChatBubble) {
          disposePlayerChatBubble3D(localChatBubble);
          localChatBubble = null;
        }
        remoteShadowGeo.dispose();

        particles3D.forEach((p) => {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
        });
        particleGeo.dispose();
        shadowTex.dispose();
        shadowDiscMat.dispose();
        missionBeacon.dispose();
        Object.values(outsideWorld.islandTextures).forEach((t) => t.dispose());
        atmo.dispose();
        envRT.dispose();
        disposeObject3D(scene);
        renderer.dispose();
        if (mount.contains(renderer.domElement)) {
          mount.removeChild(renderer.domElement);
        }
      };
    }, [minimapRef]);

    // ==================== VIRTUAL JOYSTICK POSITION HELPER ====================
    const updateJoystick = (clientX: number, clientY: number) => {
      const zone = joyZoneRef.current;
      const knob = joyKnobRef.current;
      if (!zone || !knob) return;
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = 32;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      joyRef.current.dx = dx / maxR;
      joyRef.current.dy = dy / maxR;
    };

    // ==================== TRUE MULTI-TOUCH (touch.identifier) CAMERA + JOYSTICK ====================
    // Strictly isolates Left Finger (Virtual Joystick touchId) from Right Finger(s) (360° Orbit & Pinch)
    // so players on mobile can walk and spin the camera 360° simultaneously without ever interrupting each other.
    useEffect(() => {
      const mountEl = mountRef.current;
      const joyEl = joyZoneRef.current;

      const onJoyTouchStart = (e: TouchEvent) => {
        if (pausedRef.current || dialogOpenRef.current) return;
        e.preventDefault();
        e.stopPropagation();
        if (joyRef.current.touchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        // Guarantee this finger belongs exclusively to the joystick
        orbitTouchesRef.current.delete(t.identifier);
        joyRef.current.active = true;
        joyRef.current.touchId = t.identifier;
        updateJoystick(t.clientX, t.clientY);
      };

      const onCanvasTouchStart = (e: TouchEvent) => {
        if (pausedRef.current) return;
        let addedOrbitTouch = false;
        const now = performance.now();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === joyRef.current.touchId) continue;
          orbitTouchesRef.current.set(t.identifier, { x: t.clientX, y: t.clientY });
          touchTapStartRef.current.set(t.identifier, {
            x: t.clientX,
            y: t.clientY,
            time: now,
            multiTouched: orbitTouchesRef.current.size >= 2,
          });
          addedOrbitTouch = true;
        }
        if (addedOrbitTouch) {
          e.preventDefault();
        }
        if (orbitTouchesRef.current.size >= 2) {
          touchTapStartRef.current.forEach((entry) => {
            entry.multiTouched = true;
          });
          const pts = Array.from(orbitTouchesRef.current.values());
          lastPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      };

      const onWindowTouchMove = (e: TouchEvent) => {
        let handled = false;
        let orbitMoved = false;
        const touchYawSens = getTouchRotationSensitivity();

        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];

          // 1. Dedicated Left-Finger Joystick tracking by touch.identifier
          if (joyRef.current.active && t.identifier === joyRef.current.touchId) {
            updateJoystick(t.clientX, t.clientY);
            handled = true;
            continue;
          }

          // 2. Dedicated Right-Finger(s) 360° Orbit / 2-Finger Pinch tracking by touch.identifier
          const prev = orbitTouchesRef.current.get(t.identifier);
          if (prev) {
            const dx = t.clientX - prev.x;
            const dy = t.clientY - prev.y;
            orbitTouchesRef.current.set(t.identifier, { x: t.clientX, y: t.clientY });
            handled = true;
            orbitMoved = true;

            if (orbitTouchesRef.current.size === 1) {
              // Unbounded 360° horizontal azimuth + Free Vertical Look (up to ~83° skyward outdoors)
              const minPitch =
                stateRef.current.currentZone === 'outside' ? CAM_MIN_PITCH : CAM_INDOOR_MIN_PITCH;
              cameraCtrlRef.current.targetYaw -= dx * touchYawSens;
              cameraCtrlRef.current.targetPitch = THREE.MathUtils.clamp(
                cameraCtrlRef.current.targetPitch + dy * TOUCH_PITCH_SENSITIVITY,
                minPitch,
                CAM_MAX_PITCH,
              );
            }
          }
        }

        if (orbitMoved && orbitTouchesRef.current.size >= 2) {
          const pts = Array.from(orbitTouchesRef.current.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (lastPinchDistRef.current !== null) {
            const delta = dist - lastPinchDistRef.current;
            const z = stateRef.current.currentZone;
            const minD = z === 'house' ? CAM_HOUSE_MIN_DIST : CAM_MIN_DIST;
            const maxD = z === 'outside' ? CAM_MAX_DIST : z === 'house' ? CAM_HOUSE_MAX_DIST : 12.2;
            cameraCtrlRef.current.targetDist = THREE.MathUtils.clamp(
              cameraCtrlRef.current.targetDist - delta * 0.045,
              minD,
              maxD,
            );
          }
          lastPinchDistRef.current = dist;
        }

        if (handled) {
          e.preventDefault();
        }
      };

      const onWindowTouchEnd = (e: TouchEvent) => {
        const isTouchCancel = e.type === 'touchcancel';
        const now = performance.now();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === joyRef.current.touchId) {
            resetJoystick();
          }
          const tapStart = touchTapStartRef.current.get(t.identifier);
          touchTapStartRef.current.delete(t.identifier);
          if (
            !isTouchCancel &&
            tapStart &&
            !tapStart.multiTouched &&
            now - tapStart.time < 360 &&
            Math.hypot(t.clientX - tapStart.x, t.clientY - tapStart.y) < 16
          ) {
            raycastUntilFnRef.current?.(t.clientX, t.clientY);
          }
          if (orbitTouchesRef.current.has(t.identifier)) {
            orbitTouchesRef.current.delete(t.identifier);
          }
        }
        if (orbitTouchesRef.current.size < 2) {
          lastPinchDistRef.current = null;
        }
      };

      joyEl?.addEventListener('touchstart', onJoyTouchStart, { passive: false });
      mountEl?.addEventListener('touchstart', onCanvasTouchStart, { passive: false });
      window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
      window.addEventListener('touchend', onWindowTouchEnd, { passive: false });
      window.addEventListener('touchcancel', onWindowTouchEnd, { passive: false });

      return () => {
        joyEl?.removeEventListener('touchstart', onJoyTouchStart);
        mountEl?.removeEventListener('touchstart', onCanvasTouchStart);
        window.removeEventListener('touchmove', onWindowTouchMove);
        window.removeEventListener('touchend', onWindowTouchEnd);
        window.removeEventListener('touchcancel', onWindowTouchEnd);
      };
    }, [dialogOpen]);

    // ==================== DESKTOP MOUSE / PEN CAMERA ORBIT & WHEEL HANDLERS ====================
    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') return; // Handled cleanly via dedicated touch.identifier listener
      if (pausedRef.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      mousePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      mouseTapStartRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
      });
    };

    const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') return;
      const prev = mousePointersRef.current.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      mousePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Unbounded 360° horizontal azimuth + Free Vertical Look (up to ~83° skyward outdoors)
      const minPitch =
        stateRef.current.currentZone === 'outside' ? CAM_MIN_PITCH : CAM_INDOOR_MIN_PITCH;
      cameraCtrlRef.current.targetYaw -= dx * MOUSE_ROTATION_SENSITIVITY_X;
      cameraCtrlRef.current.targetPitch = THREE.MathUtils.clamp(
        cameraCtrlRef.current.targetPitch + dy * MOUSE_ROTATION_SENSITIVITY_Y,
        minPitch,
        CAM_MAX_PITCH,
      );
    };

    const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') return;
      mousePointersRef.current.delete(e.pointerId);
      const tapStart = mouseTapStartRef.current.get(e.pointerId);
      mouseTapStartRef.current.delete(e.pointerId);
      if (
        e.type === 'pointerup' &&
        tapStart &&
        performance.now() - tapStart.time < 350 &&
        Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 10
      ) {
        raycastUntilFnRef.current?.(e.clientX, e.clientY);
      }
    };

    // Desktop Mouse Wheel Zoom
    useEffect(() => {
      const el = mountRef.current;
      if (!el) return;
      const onWheel = (e: WheelEvent) => {
        if (pausedRef.current || dialogOpenRef.current) return;
        e.preventDefault();
        const z = stateRef.current.currentZone;
        const minD = z === 'house' ? CAM_HOUSE_MIN_DIST : CAM_MIN_DIST;
        const maxD = z === 'outside' ? CAM_MAX_DIST : z === 'house' ? CAM_HOUSE_MAX_DIST : 12.2;
        cameraCtrlRef.current.targetDist = THREE.MathUtils.clamp(
          cameraCtrlRef.current.targetDist + e.deltaY * 0.012,
          minD,
          maxD,
        );
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const adjustZoom = (delta: number) => {
      AudioMgr.playSFX('click');
      const z = stateRef.current.currentZone;
      const minD = z === 'house' ? CAM_HOUSE_MIN_DIST : CAM_MIN_DIST;
      const maxD = z === 'outside' ? CAM_MAX_DIST : z === 'house' ? CAM_HOUSE_MAX_DIST : 12.2;
      cameraCtrlRef.current.targetDist = THREE.MathUtils.clamp(
        cameraCtrlRef.current.targetDist + delta,
        minD,
        maxD,
      );
    };

    const resetCameraView = () => {
      AudioMgr.playSFX('click');
      const z = stateRef.current.currentZone;
      cameraCtrlRef.current.targetYaw = 0;
      cameraCtrlRef.current.targetPitch =
        z === 'outside' ? CAM_DEFAULT_PITCH : z === 'house' ? CAM_HOUSE_DEFAULT_PITCH : 0.56;
      cameraCtrlRef.current.targetDist =
        z === 'outside' ? CAM_DEFAULT_DIST : z === 'house' ? CAM_HOUSE_DEFAULT_DIST : 10.2;
    };

    // Desktop Mouse / Pen Virtual Joystick handlers (touch handled by touch.identifier above)
    const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') return;
      e.preventDefault();
      e.stopPropagation();
      joyRef.current.active = true;
      joyRef.current.pointerId = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateJoystick(e.clientX, e.clientY);
    };

    const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') return;
      if (!joyRef.current.active || e.pointerId !== joyRef.current.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateJoystick(e.clientX, e.clientY);
    };

    const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch') return;
      if (e.pointerId !== joyRef.current.pointerId) return;
      resetJoystick();
    };

    const renderActionIcon = (target: InteractTarget) => {
      if (target.type === 'enter_building' || target.type === 'exit_building') {
        return <DoorOpen className="h-4 w-4" />;
      }
      if (target.type === 'pickup_item') {
        return <Hand className="h-4 w-4" />;
      }
      if (target.type === 'ride_vehicle') {
        return target.vehicleId === 'boat' ? (
          <Ship className="h-4 w-4" />
        ) : (
          <Bike className="h-4 w-4" />
        );
      }
      if (target.type === 'animal') {
        return <PawPrint className="h-4 w-4" />;
      }
      if (target.type === 'furniture') {
        return <BookOpen className="h-4 w-4" />;
      }
      return <MessageSquare className="h-4 w-4" />;
    };

    return (
      <div ref={containerRef} className="relative h-full w-full overflow-hidden">
        {/* Isolated Three.js 3D WebGL Viewport (infinite 360° orbit, multi-touch pinch/scroll to zoom) */}
        <div
          ref={mountRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
        />

        {/* Compact 3D Camera Quick-Zoom (+ / - / Reset) Controls (Right edge below Minimap) */}
        {!dialogOpen && (
          <div
            className={`absolute right-3 z-20 flex flex-col gap-1.5 sm:right-5 ${
              state.multiplayer.mode === 'multiplayer'
                ? 'top-[234px] sm:top-[226px]'
                : 'top-[200px] sm:top-[192px]'
            }`}
          >
            <button
              type="button"
              onClick={() => adjustZoom(-3.0)}
              aria-label="Zoom In 3D Camera"
              title="Zoom In (+)"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-600/90 bg-slate-900/92 text-slate-100 shadow-lg transition-transform hover:bg-slate-800 active:scale-95"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(3.0)}
              aria-label="Zoom Out 3D Camera"
              title="Zoom Out (-)"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-600/90 bg-slate-900/92 text-slate-100 shadow-lg transition-transform hover:bg-slate-800 active:scale-95"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetCameraView}
              aria-label="Reset 3D Camera View"
              title="Reset Camera"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-600/90 bg-slate-900/92 text-sky-300 shadow-lg transition-transform hover:bg-slate-800 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Virtual Joystick (Bottom-Left, 110px diameter, safe-area inset so 100% intact in Fullscreen) */}
        {!dialogOpen && (
          <div
            ref={joyZoneRef}
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            aria-label="Movement Joystick"
            className="absolute bottom-[calc(28px_+_env(safe-area-inset-bottom,0px))] left-[calc(24px_+_env(safe-area-inset-left,0px))] z-25 flex h-[110px] w-[110px] touch-none items-center justify-center rounded-full border-2 border-white/35 bg-slate-950/65 shadow-lg"
          >
            <div
              ref={joyKnobRef}
              className="pointer-events-none h-11 w-11 rounded-full border-2 border-white bg-gradient-to-br from-sky-400 to-blue-600 shadow-md"
            />
          </div>
        )}

        {/* Unified Non-Overlapping Bottom-Center (Dismount + Chat ID) & Bottom-Right 2x2 Grid (Sprint, Jump, Sit, Speak) */}
        {!dialogOpen && !paused && chatHud && (
          <PlayerChatHud
            {...chatHud}
            emoteControls={
              !state.ridingVehicle ? (
                <>
                  {emoteMenuOpen && (
                    <div className="flex items-center gap-1.5 rounded-2xl border-2 border-amber-300/80 bg-slate-950/95 p-1.5 shadow-xl backdrop-blur-md">
                      <button
                        type="button"
                        onClick={() => {
                          const act = playerActionRef.current;
                          act.isSitting = false;
                          act.sitSeatOffsetY = 0;
                          setIsSittingUi(false);
                          act.emoteType = 'wave';
                          act.emoteTimer = 2.4;
                          setActiveEmoteUi('wave');
                          setEmoteMenuOpen(false);
                          AudioMgr.playSFX('click');
                          onPlayerEmote?.('wave');
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-sky-500/25 px-2.5 py-1.5 text-[11px] font-black text-sky-100 transition-transform hover:bg-sky-500/40 active:scale-95"
                      >
                        <span>👋</span>
                        <span>Wave</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const act = playerActionRef.current;
                          act.isSitting = false;
                          act.sitSeatOffsetY = 0;
                          setIsSittingUi(false);
                          act.emoteType = 'cheer';
                          act.emoteTimer = 2.6;
                          setActiveEmoteUi('cheer');
                          setEmoteMenuOpen(false);
                          AudioMgr.playSFX('correct');
                          onPlayerEmote?.('cheer');
                          const p = playerRef.current;
                          const wp = gameToWorld(p.x, p.y, stateRef.current.currentZone);
                          const gy =
                            stateRef.current.currentZone === 'outside'
                              ? getWalkableGroundY(wp.x, wp.z, false)
                              : 0;
                          pendingBurstsRef.current.push(
                            { wx: wp.x, wy: gy + 2.1, wz: wp.z, color: '#FACC15', count: 10 },
                            { wx: wp.x, wy: gy + 2.3, wz: wp.z, color: '#38BDF8', count: 8 },
                          );
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-amber-400/25 px-2.5 py-1.5 text-[11px] font-black text-amber-100 transition-transform hover:bg-amber-400/40 active:scale-95"
                      >
                        <span>🎉</span>
                        <span>Cheer</span>
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      AudioMgr.playSFX('click');
                      setEmoteMenuOpen((prev) => !prev);
                    }}
                    aria-label="Emote"
                    title="Choose Wave or Cheer Emote"
                    className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border-2 px-2.5 text-[10px] font-black shadow-md transition-transform active:scale-95 ${
                      emoteMenuOpen || activeEmoteUi
                        ? 'border-fuchsia-200 bg-gradient-to-b from-fuchsia-500 to-purple-600 text-white'
                        : 'border-slate-500/85 bg-slate-950/88 text-white hover:bg-slate-900'
                    }`}
                  >
                    <span className="text-xs leading-none">
                      {activeEmoteUi === 'cheer' ? '🎉' : '👋'}
                    </span>
                    <span>Emote</span>
                  </button>
                </>
              ) : null
            }
            sprintButton={
              !state.ridingVehicle ? (
                <button
                  type="button"
                  onClick={() => {
                    const next = !playerActionRef.current.sprintToggle;
                    playerActionRef.current.sprintToggle = next;
                    setSprintActive(next);
                    AudioMgr.playSFX('click');
                  }}
                  aria-label="Sprint"
                  title="Toggle Sprint (1.65x Speed)"
                  className={`flex h-12 w-[58px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-1.5 text-[10px] leading-none font-black shadow-lg transition-transform active:scale-95 sm:w-[66px] ${
                    sprintActive
                      ? 'border-amber-200 bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow-[0_3px_0_#9a3412,0_0_16px_rgba(251,191,36,0.55)]'
                      : 'border-slate-500/85 bg-slate-950/90 text-white shadow-[0_3px_0_#0f172a] hover:bg-slate-900'
                  }`}
                >
                  <span className="text-sm leading-none">🏃</span>
                  <span className="mt-0.5 truncate">{sprintActive ? 'Sprint ON' : 'Sprint'}</span>
                </button>
              ) : null
            }
            jumpButton={
              !state.ridingVehicle ? (
                <button
                  type="button"
                  onClick={() => {
                    const act = playerActionRef.current;
                    if (act.jumpY > 0.05) return;
                    act.isSitting = false;
                    act.sitSeatOffsetY = 0;
                    setIsSittingUi(false);
                    act.emoteType = null;
                    act.emoteTimer = 0;
                    setActiveEmoteUi(null);
                    setEmoteMenuOpen(false);
                    act.jumpVy = 9.8;
                    AudioMgr.playSFX('step');
                  }}
                  aria-label="Jump"
                  title="Jump (Space)"
                  className="flex h-12 w-[58px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-emerald-300/85 bg-gradient-to-b from-emerald-500 to-teal-600 px-1.5 text-[10px] leading-none font-black text-white shadow-[0_3px_0_#065f46] transition-transform hover:brightness-105 active:scale-95 sm:w-[66px]"
                >
                  <span className="text-sm leading-none">⬆️</span>
                  <span className="mt-0.5">Jump</span>
                </button>
              ) : null
            }
            sitButton={
              !state.ridingVehicle ? (() => {
                const activeMainForSit = getNextActiveMission(state.completedMissionIds ?? []);
                const isSitMissionHighlight =
                  !isDailyMainMissionLimitReached(state.dailyCount, state.dailyDate) &&
                  activeMainForSit?.actionKind === 'world_activity' &&
                  activeMainForSit.activityConfig?.activityType === 'sit_bench';
                return (
                  <button
                    type="button"
                    onClick={() => {
                      const act = playerActionRef.current;
                      const nextSit = !act.isSitting;
                      setEmoteMenuOpen(false);
                      if (nextSit) {
                        act.emoteType = null;
                        act.emoteTimer = 0;
                        setActiveEmoteUi(null);
                        const p = playerRef.current;
                        const zone = stateRef.current.currentZone;
                        const wp = gameToWorld(p.x, p.y, zone);
                        const snap = findNearbySeatSpot(zone, wp.x, wp.z, p.x, p.y);
                        if (snap) {
                          p.x = snap.gx;
                          p.y = snap.gy;
                          p.yaw = snap.yaw;
                          act.sitSeatOffsetY = snap.seatHeightOffset;
                        } else {
                          act.sitSeatOffsetY = 0;
                        }
                        act.isSitting = true;
                        setIsSittingUi(true);
                        onPlayerSit?.(snap?.label ?? null);
                      } else {
                        act.isSitting = false;
                        act.sitSeatOffsetY = 0;
                        setIsSittingUi(false);
                      }
                      AudioMgr.playSFX('click');
                    }}
                    aria-label="Sit"
                    title={
                      isSitMissionHighlight
                        ? 'Mission Action: Sit to start the Field Check!'
                        : 'Sit on nearby bench/pier or relax in place'
                    }
                    className={`flex h-12 w-[58px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-1.5 text-[10px] leading-none font-black shadow-lg transition-transform active:scale-95 sm:w-[66px] ${
                      isSitMissionHighlight && !isSittingUi
                        ? 'animate-pulse border-yellow-200 bg-gradient-to-b from-amber-300 via-yellow-400 to-emerald-400 text-slate-950 shadow-[0_3px_0_#047857,0_0_20px_rgba(250,204,21,0.75)]'
                        : isSittingUi
                          ? 'border-sky-200 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-[0_3px_0_#1e3a8a,0_0_16px_rgba(56,189,248,0.55)]'
                          : 'border-slate-500/85 bg-slate-950/90 text-white shadow-[0_3px_0_#0f172a] hover:bg-slate-900'
                    }`}
                  >
                    <span className="text-sm leading-none">🪑</span>
                    <span className="mt-0.5">
                      {isSittingUi ? 'Stand' : isSitMissionHighlight ? 'Sit ★' : 'Sit'}
                    </span>
                  </button>
                );
              })() : null
            }
            dismountButton={
              state.ridingVehicle ? (
                <button
                  type="button"
                  onClick={onExitVehicle}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-2 border-rose-200 bg-gradient-to-b from-rose-500 to-red-600 px-3.5 text-[11px] font-extrabold whitespace-nowrap text-white shadow-[0_3px_0_#991b1b,0_6px_16px_rgba(225,29,72,0.42)] active:scale-95 sm:h-11 sm:px-4 sm:text-xs"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>Dismount · {VEHICLES[state.ridingVehicle].nameEn}</span>
                </button>
              ) : null
            }
          />
        )}

        {/* Contextual World-to-Screen Floating Action Button (Projected directly above the 3D Door / NPC / Item / Vehicle) */}
        <div
          ref={floatingBtnRef}
          style={{ opacity: 0, transform: 'translate3d(-999px, -999px, 0)' }}
          className="pointer-events-none absolute top-0 left-0 z-25 will-change-transform transition-opacity duration-150"
        >
          {!dialogOpen && interactTarget && (
            <div className="pointer-events-auto relative flex flex-col items-center">
              {interactTarget.isMissionAction ? (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      interactTarget.type === 'world_activity_spot' &&
                      interactTarget.activityType === 'sit_bench'
                    ) {
                      const act = playerActionRef.current;
                      const p = playerRef.current;
                      const zone = stateRef.current.currentZone;
                      const wp = gameToWorld(interactTarget.x, interactTarget.y, zone);
                      const snap = findNearbySeatSpot(zone, wp.x, wp.z, interactTarget.x, interactTarget.y);
                      if (snap) {
                        p.x = snap.gx;
                        p.y = snap.gy;
                        p.yaw = snap.yaw;
                        act.sitSeatOffsetY = snap.seatHeightOffset;
                      } else {
                        act.sitSeatOffsetY = 0;
                      }
                      act.isSitting = true;
                      setIsSittingUi(true);
                    }
                    onInteract(interactTarget);
                  }}
                  className="animate-pulse-pop inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-yellow-100 bg-gradient-to-br from-amber-300 via-yellow-400 to-emerald-400 px-4 py-2 text-sm font-black tracking-tight text-slate-950 shadow-[0_4px_0_#047857,0_0_24px_rgba(250,204,21,0.72)] transition-transform active:scale-95"
                >
                  <Sparkles className="h-4 w-4 text-emerald-950" />
                  {renderActionIcon(interactTarget)}
                  <span className="whitespace-nowrap">{getFloatingActionLabel(interactTarget)}</span>
                </button>
              ) : interactTarget.type === 'roaming_npc' || interactTarget.type === 'family_npc' ? (
                <button
                  type="button"
                  onClick={() => onInteract(interactTarget)}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-extrabold text-white transition-transform hover:brightness-105 active:scale-95 ${
                    interactTarget.type === 'family_npc'
                      ? 'border-rose-200 bg-gradient-to-b from-rose-500 to-pink-600 shadow-[0_4px_0_#9f1239,0_8px_18px_rgba(244,63,94,0.45)]'
                      : 'border-sky-200 bg-gradient-to-b from-sky-500 to-blue-600 shadow-[0_4px_0_#1e3a8a,0_8px_18px_rgba(37,99,235,0.45)]'
                  }`}
                >
                  <span className={interactTarget.type === 'family_npc' ? 'text-rose-100' : 'text-sky-100'}>
                    {renderActionIcon(interactTarget)}
                  </span>
                  <span className="whitespace-nowrap">{getFloatingActionLabel(interactTarget)}</span>
                </button>
              ) : interactTarget.type === 'exit_building' ? (
                <button
                  type="button"
                  onClick={() => onInteract(interactTarget)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-emerald-200 bg-gradient-to-b from-emerald-500 to-teal-600 px-4 py-2 text-sm font-black text-white shadow-[0_4px_0_#065f46,0_8px_18px_rgba(16,185,129,0.45)] transition-transform hover:brightness-105 active:scale-95"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="whitespace-nowrap">{getFloatingActionLabel(interactTarget)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onInteract(interactTarget)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-white/80 bg-slate-900/95 px-4 py-2 text-sm font-extrabold text-white shadow-[0_4px_0_#0f172a,0_8px_18px_rgba(15,23,42,0.5)] transition-transform hover:bg-slate-800 active:scale-95"
                >
                  <span className="text-sky-300">{renderActionIcon(interactTarget)}</span>
                  <span className="whitespace-nowrap">{getFloatingActionLabel(interactTarget)}</span>
                </button>
              )}
              {/* Downward pointer caret anchoring the pill directly to the 3D object */}
              <div
                className={`-mt-1 h-2.5 w-2.5 rotate-45 ${
                  interactTarget.isMissionAction
                    ? 'bg-emerald-400'
                    : interactTarget.type === 'family_npc'
                      ? 'bg-pink-600'
                      : interactTarget.type === 'roaming_npc'
                        ? 'bg-blue-600'
                        : interactTarget.type === 'exit_building'
                          ? 'bg-teal-600'
                          : 'bg-slate-900'
                }`}
              />
            </div>
          )}
        </div>

        {/* Direct-Tap Until Speech Bubble (Projected above Until's 3D head; ZERO floating action button) */}
        <div
          ref={untilBubbleRef}
          style={{ opacity: 0, transform: 'translate3d(-999px, -999px, 0)' }}
          className="pointer-events-none absolute top-0 left-0 z-25 max-w-[268px] will-change-transform transition-opacity duration-200"
        >
          {!dialogOpen && untilBubble && (
            <div className="relative flex flex-col items-center">
              <div className="rounded-2xl border-2 border-sky-300/90 bg-slate-950/95 px-3.5 py-2.5 text-left shadow-[0_8px_24px_rgba(14,165,233,0.38)]">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wide text-sky-300 uppercase">
                    <span aria-hidden="true">{untilBubble.emoji}</span>
                    <span>Until · {untilBubble.tag}</span>
                  </span>
                  <span className="text-[10px] font-extrabold text-amber-300">
                    ♥ #{untilBubble.touchCount}
                  </span>
                </div>
                <p className="text-xs leading-snug font-extrabold text-white">{untilBubble.en}</p>
                <p className="mt-1 text-[10.5px] leading-snug font-semibold text-sky-200/90">
                  {untilBubble.id}
                </p>
              </div>
              <div className="-mt-1.5 h-3 w-3 rotate-45 border-r-2 border-b-2 border-sky-300/90 bg-slate-950" />
            </div>
          )}
        </div>

      </div>
    );
  },
);

WorldViewport.displayName = 'WorldViewport';
