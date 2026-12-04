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
import { renderMinimapScene } from '../canvas/renderers';
import {
  BUILDINGS,
  CARRY_ITEMS,
  createInitialAnimals,
  EAST_PIER,
  INTERIOR_H,
  INTERIOR_ROOMS,
  INTERIOR_W,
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
  VehicleRig,
} from '../three/models';
import { getWalkableGroundY, isInsideOrganicIsland } from '../three/terrain';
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
import {
  AnimalEntity,
  BRIDGE,
  BRIDGE_SOUTH,
  CHEST,
  FacingDirection,
  InteractTarget,
  NPCEntity,
  PersistedGameState,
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
import { getLocalPlayer } from '../utils/storage';

const CAM_MIN_DIST = 6.2;
const CAM_MAX_DIST = 26.0;
const CAM_DEFAULT_DIST = 14.5;
const CAM_MIN_PITCH = 0.25;
const CAM_MAX_PITCH = 1.18;
const CAM_DEFAULT_PITCH = 0.56;

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Module-scope reusable vectors (zero per-frame allocations)
const _lookTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function getFloatingActionLabel(target: InteractTarget): string {
  switch (target.type) {
    case 'enter_building':
      return target.isMissionAction ? 'Open (Misi)' : 'Open';
    case 'exit_building':
      return 'Exit';
    case 'pickup_item':
      return target.isMissionAction ? 'Take (Misi)' : 'Take';
    case 'ride_vehicle':
      return target.isMissionAction ? 'Ride (Misi)' : 'Ride';
    case 'mission_npc':
      return 'Talk (Misi)';
    case 'roaming_npc':
      return 'Talk';
    case 'interior_npc':
      if (target.isMissionAction) return 'Talk (Misi)';
      return target.npcId === 'shopkeeper' ? 'Shop' : 'Talk';
    case 'animal':
      return target.isMissionAction ? 'Feed (Misi)' : 'Greet';
    case 'furniture':
      return 'Learn';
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
): { wx: number; wy: number; wz: number } {
  if (target.type === 'enter_building') {
    const b = BUILDINGS.find((item) => item.id === target.zone);
    if (b) {
      const p = gameToWorld(b.doorX, b.doorY, 'outside');
      return { wx: p.x, wy: getWalkableGroundY(p.x, p.z, false) + 2.5, wz: p.z };
    }
  } else if (target.type === 'exit_building' && st.currentZone !== 'outside') {
    const room = INTERIOR_ROOMS[st.currentZone];
    const p = gameToWorld(room.exitX, room.exitY, st.currentZone);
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
  } else if (target.type === 'interior_npc' && st.currentZone !== 'outside') {
    const room = INTERIOR_ROOMS[st.currentZone];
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
    const room = INTERIOR_ROOMS[st.currentZone];
    const furn = room.furniture.find((f) => f.id === target.furnitureId);
    if (furn) {
      const p = gameToWorld(furn.x + furn.w / 2, furn.y + furn.h / 2, st.currentZone);
      return { wx: p.x, wy: 2.25, wz: p.z };
    }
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

interface WorldViewportProps {
  state: PersistedGameState;
  paused: boolean;
  dialogOpen: boolean;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onInteract: (target: InteractTarget) => void;
  onPositionChange: (x: number, y: number) => void;
  onExitVehicle: () => void;
  onVehicleMove: (vehicleId: VehicleId, x: number, y: number) => void;
  onTriggerVehicleMilestone: (milestone: 'bike_to_school' | 'boat_to_east_island') => void;
}

export const WorldViewport = React.forwardRef<WorldViewportHandle, WorldViewportProps>(
  (
    {
      state,
      paused,
      dialogOpen,
      minimapRef,
      onInteract,
      onPositionChange,
      onExitVehicle,
      onVehicleMove,
      onTriggerVehicleMilestone,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mountRef = useRef<HTMLDivElement | null>(null);
    const joyZoneRef = useRef<HTMLDivElement | null>(null);
    const joyKnobRef = useRef<HTMLDivElement | null>(null);
    const floatingBtnRef = useRef<HTMLDivElement | null>(null);

    const [interactTarget, setInteractTarget] = useState<InteractTarget | null>(null);

    // Keep fresh props in refs for the 3D render loop
    const stateRef = useRef(state);
    const pausedRef = useRef(paused);
    const dialogOpenRef = useRef(dialogOpen);
    const onInteractRef = useRef(onInteract);
    const onPositionChangeRef = useRef(onPositionChange);
    const onVehicleMoveRef = useRef(onVehicleMove);
    const onTriggerVehicleMilestoneRef = useRef(onTriggerVehicleMilestone);
    const currentTargetRef = useRef<InteractTarget | null>(null);
    const highlightedFurnitureRef = useRef<string | null>(null);

    stateRef.current = state;
    pausedRef.current = paused;
    dialogOpenRef.current = dialogOpen;
    onInteractRef.current = onInteract;
    onPositionChangeRef.current = onPositionChange;
    onVehicleMoveRef.current = onVehicleMove;
    onTriggerVehicleMilestoneRef.current = onTriggerVehicleMilestone;

    // 3D Orbit & Zoom Camera state (mutated directly in pointer/wheel/button handlers and damped in loop)
    const cameraCtrlRef = useRef({
      yaw: 0,
      targetYaw: 0,
      pitch: CAM_DEFAULT_PITCH,
      targetPitch: CAM_DEFAULT_PITCH,
      dist: CAM_DEFAULT_DIST,
      targetDist: CAM_DEFAULT_DIST,
    });

    // Multi-touch pointer tracking for canvas orbit + 2-finger pinch-to-zoom
    const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const lastPinchDistRef = useRef<number | null>(null);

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
        name: 'Bot Rafi',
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
    ]);

    const animalsRef = useRef<(AnimalEntity & { yaw: number })[]>(
      createInitialAnimals().map((a) => ({ ...a, yaw: 0 })),
    );

    const pendingBurstsRef = useRef<Array<{ wx: number; wy: number; wz: number; color: string; count: number }>>([]);
    const keysRef = useRef<Record<string, boolean>>({});
    const joyRef = useRef({ active: false, dx: 0, dy: 0, pointerId: null as number | null });

    const resetJoystick = () => {
      joyRef.current.active = false;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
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
      untilBotRef.current.x = stateRef.current.currentZone === 'outside' ? x - 36 : Math.max(40, x - 36);
      untilBotRef.current.y = stateRef.current.currentZone === 'outside' ? y - 6 : Math.max(70, y - 6);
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

    // Reset joystick and flush unsaved position when dialog opens or paused
    useEffect(() => {
      if (paused || dialogOpen) {
        resetJoystick();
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
          !dialogOpenRef.current &&
          currentTargetRef.current
        ) {
          e.preventDefault();
          onInteractRef.current(currentTargetRef.current);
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

      // Perspective Camera (near=0.1 prevents close-range wall/furniture near-plane clipping)
      const camera = new THREE.PerspectiveCamera(
        52,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        560,
      );

      // Unified Global Lighting & Sky Atmosphere Engine (shared across all 4 Rank Regions)
      const atmo = createGlobalAtmosphere(scene, isSoftwareGl);

      // Build Outside 3D World + All 3 Enterable Interior Rooms
      const outsideWorld: OutsideWorldRefs = buildOutsideWorld(maxAnisotropy);
      scene.add(outsideWorld.group);

      const interiorWorlds: Record<Exclude<ZoneId, 'outside'>, InteriorWorldRefs> = {
        house: buildInteriorRoom('house', maxAnisotropy),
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
        const sig = `${localPlayer.displayName}|${eq.face ?? ''}|${eq.body ?? ''}|${eq.hair ?? ''}|${eq.hat ?? ''}|${eq.outfit ?? ''}|${eq.pants ?? ''}|${eq.shoes ?? ''}|${eq.accessory ?? ''}|${eq.backVfx ?? ''}|${eq.auraVfx ?? ''}|${localPlayer.heldItem ?? ''}`;
        if (sig !== kenzoSig || !kenzoRig) {
          if (kenzoRig) {
            kenzoHolder.remove(kenzoRig.root);
            disposeObject3D(kenzoRig.root);
          }
          kenzoRig = createKenzoModel(
            eq,
            localPlayer.heldItem,
            maxAnisotropy,
            true,
            localPlayer.displayName,
          );
          kenzoHolder.add(kenzoRig.root);
          const shadowScale =
            eq.body === 'body_mini'
              ? 0.78
              : eq.body === 'body_slim'
                ? 0.88
                : eq.body === 'body_chubby'
                  ? 1.24
                  : eq.body === 'body_giant'
                    ? 1.3
                    : 1.0;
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

      const syncUntilRig = () => {
        const rIdx = stateRef.current.rankIndex;
        if (rIdx !== untilRankBuilt || !untilRig) {
          if (untilRig) {
            untilHolder.remove(untilRig.root);
            disposeObject3D(untilRig.root);
          }
          untilRig = createUntilModel(rIdx, maxAnisotropy);
          untilHolder.add(untilRig.root);
          untilRankBuilt = rIdx;
        }
      };

      syncKenzoRig();
      syncUntilRig();

      // Resize Handling
      const resize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      resize();
      window.addEventListener('resize', resize);

      // Collision Logic (identical canonical 2D map bounds so saves & gameplay stay 100% consistent)
      const isBlocked = (nx: number, ny: number): boolean => {
        const st = stateRef.current;

        if (st.currentZone !== 'outside') {
          const room = INTERIOR_ROOMS[st.currentZone];
          // >=0.6-unit collision padding from interior walls so Kenzo & camera never press into walls
          if (nx < 48 || nx > INTERIOR_W - 48 || ny < 78 || ny > INTERIOR_H - 34) return true;
          for (const f of room.furniture) {
            if (!f.solid) continue;
            if (nx > f.x - 16 && nx < f.x + f.w + 16 && ny > f.y - 14 && ny < f.y + f.h + 15) {
              return true;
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
        if (!isInsideOrganicIsland(worldCoord.x, worldCoord.z, 0.94)) return true;

        // >=0.63-unit collision padding around all outdoor buildings while keeping door mat reachable
        for (const b of BUILDINGS) {
          if (nx > b.x - 20 && nx < b.x + b.w + 20 && ny > b.y - 18 && ny < b.y + b.h + 14) {
            return true;
          }
        }

        if (nx > RIVER.x - 10 && nx < RIVER.x + RIVER.w + 10) {
          const onMainBridgeY = ny > BRIDGE.y + 10 && ny < BRIDGE.y + BRIDGE.h - 10;
          const onSouthBridgeY = ny > BRIDGE_SOUTH.y + 10 && ny < BRIDGE_SOUTH.y + BRIDGE_SOUTH.h - 10;
          const onCitadelLightBridge =
            st.currentRegion === 'sky_citadel' &&
            (Math.abs(ny - 1000) < 36 || Math.abs(ny - 2560) < 36);
          if (!onSouthBridgeY && !onCitadelLightBridge && (!onMainBridgeY || !st.bridgeRepaired)) {
            return true;
          }
        }

        for (const tr of TREES) {
          if (Math.hypot(nx - tr.x, ny - tr.y) < 25) return true;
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

          if (zoneChanged && st.currentZone !== 'outside') {
            // Clamp Kenzo strictly inside interior room with >=0.6-unit wall padding and snap cozy indoor framing
            player.x = Math.max(50, Math.min(INTERIOR_W - 50, player.x));
            player.y = Math.max(80, Math.min(INTERIOR_H - 36, player.y));
            camCtrl.targetYaw = 0;
            camCtrl.yaw = 0;
            camCtrl.targetPitch = 0.62;
            camCtrl.pitch = 0.62;
            camCtrl.targetDist = 10.6;
            camCtrl.dist = 10.6;
          }
        }

        // Flush any queued 3D particle bursts from imperative API
        while (pendingBurstsRef.current.length > 0) {
          const b = pendingBurstsRef.current.shift()!;
          spawnParticles3D(b.wx, b.wy, b.wz, b.color, b.count);
        }

        // Optional desktop Q/E keyboard camera orbit
        if (!pausedRef.current && !dialogOpenRef.current) {
          if (keysRef.current['KeyQ']) camCtrl.targetYaw += 1.9 * dt;
          if (keysRef.current['KeyE']) camCtrl.targetYaw -= 1.9 * dt;
        }

        // Smooth camera damping (indoors stays in front hemisphere looking over permanent waist-high South wall)
        if (st.currentZone !== 'outside') {
          camCtrl.targetYaw = THREE.MathUtils.clamp(camCtrl.targetYaw, -0.95, 0.95);
        }
        camCtrl.yaw = THREE.MathUtils.damp(camCtrl.yaw, camCtrl.targetYaw, 9, dt);
        const rawPitch = dialogOpenRef.current ? 0.34 : camCtrl.targetPitch;
        const goalPitch =
          st.currentZone === 'outside'
            ? rawPitch
            : THREE.MathUtils.clamp(rawPitch, 0.44, 0.86);
        const maxZoneDist = st.currentZone === 'outside' ? CAM_MAX_DIST : 11.4;
        const clampedTargetDist = Math.max(CAM_MIN_DIST, Math.min(maxZoneDist, camCtrl.targetDist));
        const goalDist = dialogOpenRef.current ? 9.4 : clampedTargetDist;
        camCtrl.pitch = THREE.MathUtils.damp(camCtrl.pitch, goalPitch, 8, dt);
        camCtrl.dist = THREE.MathUtils.damp(camCtrl.dist, goalDist, 8, dt);

        // ==================== PLAYER & WORLD SIMULATION ====================
        let isPlayerMoving = false;
        if (!pausedRef.current && !dialogOpenRef.current) {
          let ix = joyRef.current.dx;
          let iy = joyRef.current.dy;
          const k = keysRef.current;
          if (k['ArrowLeft'] || k['KeyA']) ix -= 1;
          if (k['ArrowRight'] || k['KeyD']) ix += 1;
          if (k['ArrowUp'] || k['KeyW']) iy -= 1;
          if (k['ArrowDown'] || k['KeyS']) iy += 1;

          const mag = Math.hypot(ix, iy);
          if (mag > 0.08) {
            isPlayerMoving = true;
            const norm = mag > 1 ? 1 / mag : 1;
            const inX = ix * norm;
            const inY = iy * norm;

            // Rotate screen-relative joystick/keyboard vector by current 3D camera yaw!
            const cosY = Math.cos(camCtrl.yaw);
            const sinY = Math.sin(camCtrl.yaw);
            const worldMoveX = inX * cosY + inY * sinY;
            const worldMoveY = -inX * sinY + inY * cosY;

            const activeBuffs = computeActiveBuffs(st.equippedLoadout, st.rankIndex);
            const vehicleBonus = st.ridingVehicle ? VEHICLES[st.ridingVehicle].speedBonusPct : 0;
            const totalSpeedBonus = st.ridingVehicle
              ? vehicleBonus + activeBuffs.speedBonusPct * 0.35
              : activeBuffs.speedBonusPct;
            const effectiveSpeed = player.speed * (1 + totalSpeedBonus / 100);

            const vx = worldMoveX * effectiveSpeed;
            const vy = worldMoveY * effectiveSpeed;
            const nx = player.x + vx * dt;
            const ny = player.y + vy * dt;

            if (!isBlocked(nx, player.y)) player.x = nx;
            if (!isBlocked(player.x, ny)) player.y = ny;

            player.facing = resolveFacingDirection(worldMoveX, worldMoveY, player.facing);
            const targetPlayerYaw = Math.atan2(worldMoveX, worldMoveY);
            player.yaw += shortestAngleDiff(player.yaw, targetPlayerYaw) * Math.min(1, dt * 14);

            player.walkPhase += dt * (11 * (1 + totalSpeedBonus / 200));
            player.stepTimer += dt;
            wasMovingRef.current = true;

            const rx = Math.round(player.x);
            const ry = Math.round(player.y);
            if (
              Math.hypot(rx - lastSavedPosRef.current.x, ry - lastSavedPosRef.current.y) >= 28 &&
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
                Math.hypot(player.x - school.doorX, player.y - school.doorY) < 95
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

            if (player.stepTimer > 0.32 / (1 + totalSpeedBonus / 180)) {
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

          // Until smoothly follows behind Kenzo based on Kenzo's 3D yaw
          const backX = -Math.sin(player.yaw) * 40 - Math.cos(player.yaw) * 22;
          const backY = -Math.cos(player.yaw) * 40 + Math.sin(player.yaw) * 22;
          let targetUntilX = player.x + backX;
          let targetUntilY = player.y + backY;
          if (st.currentZone !== 'outside') {
            targetUntilX = Math.max(36, Math.min(INTERIOR_W - 36, targetUntilX));
            targetUntilY = Math.max(72, Math.min(INTERIOR_H - 36, targetUntilY));
          }

          const udx = targetUntilX - untilBot.x;
          const udy = targetUntilY - untilBot.y;
          const uDist = Math.hypot(udx, udy);
          untilBot.x += udx * Math.min(1, dt * 4.5);
          untilBot.y += udy * Math.min(1, dt * 4.5);
          if (uDist > 5) {
            untilBot.walkPhase += dt * 10;
            untilBot.facing = resolveFacingDirection(udx, udy, untilBot.facing);
            const tUntilYaw = Math.atan2(udx, udy);
            untilBot.yaw += shortestAngleDiff(untilBot.yaw, tUntilYaw) * Math.min(1, dt * 10);
          } else {
            untilBot.walkPhase = 0;
            untilBot.yaw += shortestAngleDiff(untilBot.yaw, player.yaw) * Math.min(1, dt * 6);
          }

          // Outside AI updates (Roaming Bots & Animals)
          if (st.currentZone === 'outside') {
            for (const bot of roamingBots) {
              const distToKenzo = Math.hypot(player.x - bot.x, player.y - bot.y);
              if (distToKenzo < 92) {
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
              if (dist < 6) {
                bot.wait = 1.2 + Math.random() * 2.2;
                const homeX = bot.homeX ?? bot.x;
                const homeY = bot.homeY ?? bot.y;
                let nextTx = homeX + (Math.random() - 0.5) * 150;
                const nextTy = Math.max(420, Math.min(WORLD_H - 420, homeY + (Math.random() - 0.5) * 125));
                if (homeX < RIVER.x) {
                  nextTx = Math.min(RIVER.x - 55, Math.max(380, nextTx));
                } else {
                  nextTx = Math.max(RIVER.x + RIVER.w + 55, Math.min(WORLD_W - 380, nextTx));
                }
                bot.tx = nextTx;
                bot.ty = nextTy;
              } else {
                bot.isMoving = true;
                bot.x += (dx / dist) * 42 * dt;
                bot.y += (dy / dist) * 42 * dt;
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
              if (dist < 6) {
                animal.wait = 1.4 + Math.random() * 2.4;
                animal.tx = animal.homeX + (Math.random() * 2 - 1) * animal.roamRadiusX;
                animal.ty = animal.homeY + (Math.random() * 2 - 1) * animal.roamRadiusY;
                if (animal.homeX < RIVER.x) {
                  animal.tx = Math.min(RIVER.x - 28, Math.max(240, animal.tx));
                } else {
                  animal.tx = Math.max(RIVER.x + RIVER.w + 28, Math.min(WORLD_W - 240, animal.tx));
                }
                animal.ty = Math.max(240, Math.min(WORLD_H - 240, animal.ty));
                const awp = gameToWorld(animal.tx, animal.ty, 'outside');
                if (!isInsideOrganicIsland(awp.x, awp.z, 0.88)) {
                  animal.tx = animal.homeX;
                  animal.ty = animal.homeY;
                }
              } else {
                const spd = animal.id === 'horse' ? 52 : animal.id === 'cat' ? 40 : 34;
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
            const room = INTERIOR_ROOMS[st.currentZone];
            if (Math.hypot(player.x - room.exitX, player.y - room.exitY) < 58) {
              nearest = { type: 'exit_building', label: 'Exit to Spawn Island' };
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
                label = 'LexBux Shop (Luna)';
              }
              nearest = { type: 'interior_npc', npcId: room.npc.id, label };
            }

            if (!nearest) {
              let bestDist = 34;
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
            if (Math.hypot(player.x - missionNPC.x, player.y - missionNPC.y) < 88) {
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
                if (Math.hypot(player.x - b.doorX, player.y - b.doorY) < 68) {
                  nearest = {
                    type: 'enter_building',
                    zone: b.id,
                    label: `Enter ${b.nameEn}`,
                  };
                  break;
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

            if (!nearest && !st.ridingVehicle) {
              for (const vId of ['bicycle', 'scooter', 'boat'] as VehicleId[]) {
                const vPos = st.vehiclePositions[vId];
                const dist = Math.hypot(player.x - vPos.x, player.y - vPos.y);
                if (vId === 'boat') {
                  const nearWestPier =
                    Math.hypot(
                      player.x - (WEST_PIER.x + WEST_PIER.w / 2),
                      player.y - (WEST_PIER.y + WEST_PIER.h / 2),
                    ) < 74;
                  const nearEastPier =
                    Math.hypot(
                      player.x - (EAST_PIER.x + EAST_PIER.w / 2),
                      player.y - (EAST_PIER.y + EAST_PIER.h / 2),
                    ) < 74;
                  if (dist < 105 || ((nearWestPier || nearEastPier) && dist < 165)) {
                    nearest = {
                      type: 'ride_vehicle',
                      vehicleId: 'boat',
                      label: 'Ride Wooden Boat',
                    };
                    break;
                  }
                } else if (dist < 66) {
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
                if (Math.hypot(player.x - animal.x, player.y - animal.y) < 68) {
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
                if (Math.hypot(player.x - bot.x, player.y - bot.y) < 76) {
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

            if (!nearest && !st.chestOpened && Math.hypot(player.x - CHEST.x, player.y - CHEST.y) < 65) {
              nearest = { type: 'chest', label: 'Open Explorer Chest' };
            }

            if (
              !nearest &&
              !st.bridgeRepaired &&
              Math.hypot(player.x - (BRIDGE.x + 20), player.y - (BRIDGE.y + BRIDGE.h / 2)) < 75
            ) {
              nearest = { type: 'bridge', label: 'Inspect Bridge' };
            }
          }

          const activeTargetForProximity = resolveActiveMissionTarget(st, missionNPC, animals);
          if (nearest) {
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
        const activeMissionTarget = resolveActiveMissionTarget(st, missionNPC, animals);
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
        kenzoHolder.position.set(playerWorldPos.x, playerGroundY + boatWave, playerWorldPos.z);
        kenzoHolder.rotation.y = player.yaw;
        kenzoShadowDisc.visible = st.ridingVehicle !== 'boat';

        if (kenzoRig) {
          const swing = isPlayerMoving ? Math.sin(player.walkPhase) * 0.65 : 0;
          const bob = isPlayerMoving ? Math.abs(Math.cos(player.walkPhase)) * 0.08 : 0;

          if (st.ridingVehicle === 'bicycle') {
            kenzoRig.bodyGroup.position.set(0, 0.56, -0.14);
            kenzoRig.leftLegPivot.rotation.x = Math.sin(player.walkPhase * 1.4) * 0.55 - 0.3;
            kenzoRig.rightLegPivot.rotation.x = -Math.sin(player.walkPhase * 1.4) * 0.55 - 0.3;
            kenzoRig.leftArmPivot.rotation.x = -0.82;
            kenzoRig.rightArmPivot.rotation.x = -0.82;
          } else if (st.ridingVehicle === 'scooter') {
            kenzoRig.bodyGroup.position.set(0, 0.36, -0.05);
            kenzoRig.leftLegPivot.rotation.x = 0.05;
            kenzoRig.rightLegPivot.rotation.x = -0.08;
            kenzoRig.leftArmPivot.rotation.x = -0.78;
            kenzoRig.rightArmPivot.rotation.x = -0.78;
          } else if (st.ridingVehicle === 'boat') {
            kenzoRig.bodyGroup.position.set(0, 0.16, -0.12);
            kenzoRig.leftLegPivot.rotation.x = -0.95;
            kenzoRig.rightLegPivot.rotation.x = -0.95;
            const rowSwing = isPlayerMoving ? Math.sin(timeSec * 6) * 0.35 : 0;
            kenzoRig.leftArmPivot.rotation.x = -0.55 + rowSwing;
            kenzoRig.rightArmPivot.rotation.x = -0.55 + rowSwing;
          } else {
            kenzoRig.bodyGroup.position.set(0, bob, 0);
            kenzoRig.leftLegPivot.rotation.x = swing;
            kenzoRig.rightLegPivot.rotation.x = -swing;
            kenzoRig.leftArmPivot.rotation.x = -swing * 0.78;
            kenzoRig.rightArmPivot.rotation.x = localPlayer.heldItem ? -0.62 + swing * 0.15 : swing * 0.78;
          }

          updateKenzoVfxAnimations(kenzoRig, timeSec, dt, isPlayerMoving);

          // Lightning & Fire Step Aura running trail particles
          if (st.equippedLoadout.auraVfx === 'vfx_step_aura' && isPlayerMoving && !st.ridingVehicle) {
            stepAuraTimer += dt;
            if (stepAuraTimer >= 0.08) {
              stepAuraTimer = 0;
              stepAuraFlip = !stepAuraFlip;
              const trailColor = stepAuraFlip ? '#38BDF8' : '#F97316';
              const sparkColor = stepAuraFlip ? '#E0F2FE' : '#FACC15';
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

        // Until 3D Position & Floating Animation (smoothly following organic hill contours)
        const untilWorldPos = gameToWorld(untilBot.x, untilBot.y, st.currentZone);
        const untilGroundY =
          st.currentZone === 'outside'
            ? getWalkableGroundY(untilWorldPos.x, untilWorldPos.z, false)
            : 0;
        const untilHoverY = 0.18 + Math.sin(timeSec * 4.2) * 0.14;
        untilHolder.position.set(untilWorldPos.x, untilGroundY + untilHoverY, untilWorldPos.z);
        untilHolder.rotation.y = untilBot.yaw;
        if (untilRig) {
          if (untilRig.leftWing && untilRig.rightWing) {
            const flap = Math.sin(timeSec * 6.5) * 0.22;
            untilRig.leftWing.rotation.y = flap;
            untilRig.rightWing.rotation.y = -flap;
          }
          if (untilRig.orbitRing) {
            untilRig.orbitRing.rotation.y = timeSec * 2.2;
          }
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

          // Region-specific 3D Landmark Animations (Windmill, Traffic Lights, Fountain, Citadel Halo)
          updateBiomeAnimations(outsideWorld.biomes.animated, st.currentRegion, timeSec, dt);

          // Treasure chest lid open/closed
          const targetLidRot = st.chestOpened ? -1.45 : 0;
          outsideWorld.chestLidPivot.rotation.x = THREE.MathUtils.damp(
            outsideWorld.chestLidPivot.rotation.x,
            targetLidRot,
            7,
            dt,
          );

          // Officer Bob quest marker & face player when close
          if (officerBobRig.questMarker) {
            officerBobRig.questMarker.position.y = 3.32 + Math.sin(timeSec * 5) * 0.14;
            officerBobRig.questMarker.rotation.y = timeSec * 2.0;
          }
          const bobDist = Math.hypot(player.x - missionNPC.x, player.y - missionNPC.y);
          if (bobDist < 170) {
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
            distToTarget > 115 &&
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

        // Keep directional sun shadow frustum, sky dome & afternoon sun disc aligned with Kenzo
        syncAtmosphereToPlayer(atmo, playerWorldPos.x, playerWorldPos.z, st.currentZone === 'outside');

        // Update 3D Third-Person Orbit Follow Camera (strictly clamped inside rooms when indoors!)
        const targetY = dialogOpenRef.current ? 0.9 : 1.55;
        _lookTarget.set(playerWorldPos.x, playerGroundY + targetY, playerWorldPos.z);
        const horizDist = camCtrl.dist * Math.cos(camCtrl.pitch);
        const vertDist = camCtrl.dist * Math.sin(camCtrl.pitch);
        _desiredCamPos.set(
          _lookTarget.x + Math.sin(camCtrl.yaw) * horizDist,
          Math.max(playerGroundY + 1.2, _lookTarget.y + vertDist),
          _lookTarget.z + Math.cos(camCtrl.yaw) * horizDist,
        );

        if (st.currentZone !== 'outside') {
          // Keep indoor camera strictly clear of the 3 full opaque walls (North/West/East) with >=1.4-unit margin
          const halfRoomW = (INTERIOR_W * WORLD_SCALE) / 2 - 1.45;
          const halfRoomD = (INTERIOR_H * WORLD_SCALE) / 2;
          _desiredCamPos.x = THREE.MathUtils.clamp(_desiredCamPos.x, -halfRoomW, halfRoomW);
          _desiredCamPos.z = THREE.MathUtils.clamp(_desiredCamPos.z, -halfRoomD + 1.85, halfRoomD + 1.15);
          _desiredCamPos.y = THREE.MathUtils.clamp(_desiredCamPos.y, 3.8, 10.2);
        } else {
          // Keep outdoor camera from ever clipping inside any building mesh (prevents backface blank-white view)
          for (const b of BUILDINGS) {
            const pMin = gameToWorld(b.x, b.y, 'outside');
            const pMax = gameToWorld(b.x + b.w, b.y + b.h, 'outside');
            const minX = pMin.x - 0.85;
            const maxX = pMax.x + 0.85;
            const minZ = pMin.z - 0.85;
            const maxZ = pMax.z + 0.95;
            const roofTop = 7.4;
            if (
              _desiredCamPos.x > minX &&
              _desiredCamPos.x < maxX &&
              _desiredCamPos.z > minZ &&
              _desiredCamPos.z < maxZ &&
              _desiredCamPos.y < roofTop
            ) {
              // Push camera cleanly outside the nearest exterior face or above the roofline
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

        if (zoneChanged) {
          camera.position.copy(_desiredCamPos);
        } else {
          camera.position.lerp(_desiredCamPos, Math.min(1, dt * 11));
        }
        camera.lookAt(_lookTarget);
        camera.updateMatrixWorld();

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

        // Update Top-Right 2D Minimap (organic island + pulsing red/gold mission radar wave)
        if (minimapRef.current) {
          const mCtx = minimapRef.current.getContext('2d');
          if (mCtx) {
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
            );
          }
        }

        scheduleNext(tick);
      };

      scheduleNext(tick);

      return () => {
        disposed = true;
        window.removeEventListener('resize', resize);
        if (animId) cancelAnimationFrame(animId);
        if (timerId !== null) window.clearTimeout(timerId);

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

    // ==================== 3D CAMERA ORBIT & PINCH / WHEEL HANDLERS ====================
    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (pausedRef.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        lastPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };

    const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const prev = pointersRef.current.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 1) {
        // 1-finger / mouse drag -> orbit 3D camera around Kenzo
        cameraCtrlRef.current.targetYaw -= dx * 0.0068;
        cameraCtrlRef.current.targetPitch = Math.max(
          CAM_MIN_PITCH,
          Math.min(CAM_MAX_PITCH, cameraCtrlRef.current.targetPitch + dy * 0.0052),
        );
      } else if (pointersRef.current.size >= 2) {
        // 2-finger pinch -> smooth Zoom In / Zoom Out
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDistRef.current !== null) {
          const delta = dist - lastPinchDistRef.current;
          cameraCtrlRef.current.targetDist = Math.max(
            CAM_MIN_DIST,
            Math.min(CAM_MAX_DIST, cameraCtrlRef.current.targetDist - delta * 0.045),
          );
        }
        lastPinchDistRef.current = dist;
      }
    };

    const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) {
        lastPinchDistRef.current = null;
      }
    };

    // Desktop Mouse Wheel Zoom
    useEffect(() => {
      const el = mountRef.current;
      if (!el) return;
      const onWheel = (e: WheelEvent) => {
        if (pausedRef.current || dialogOpenRef.current) return;
        e.preventDefault();
        cameraCtrlRef.current.targetDist = Math.max(
          CAM_MIN_DIST,
          Math.min(CAM_MAX_DIST, cameraCtrlRef.current.targetDist + e.deltaY * 0.012),
        );
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const adjustZoom = (delta: number) => {
      AudioMgr.playSFX('click');
      cameraCtrlRef.current.targetDist = Math.max(
        CAM_MIN_DIST,
        Math.min(CAM_MAX_DIST, cameraCtrlRef.current.targetDist + delta),
      );
    };

    const resetCameraView = () => {
      AudioMgr.playSFX('click');
      cameraCtrlRef.current.targetYaw = 0;
      cameraCtrlRef.current.targetPitch = stateRef.current.currentZone === 'outside' ? CAM_DEFAULT_PITCH : 0.62;
      cameraCtrlRef.current.targetDist = stateRef.current.currentZone === 'outside' ? CAM_DEFAULT_DIST : 10.6;
    };

    // ==================== VIRTUAL JOYSTICK HANDLERS ====================
    const updateJoystick = (clientX: number, clientY: number) => {
      const zone = joyZoneRef.current;
      const knob = joyKnobRef.current;
      if (!zone || !knob) return;
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = 36;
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

    const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      joyRef.current.active = true;
      joyRef.current.pointerId = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateJoystick(e.clientX, e.clientY);
    };

    const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!joyRef.current.active || e.pointerId !== joyRef.current.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateJoystick(e.clientX, e.clientY);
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
        {/* Isolated Three.js 3D WebGL Viewport (drag to orbit, pinch/scroll to zoom) */}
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
          <div className="absolute top-[200px] right-3 z-20 flex flex-col gap-1.5 sm:top-[192px] sm:right-5">
            <button
              type="button"
              onClick={() => adjustZoom(-3.0)}
              aria-label="Zoom In Kamera 3D"
              title="Zoom In (+)"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-600/90 bg-slate-900/92 text-slate-100 shadow-lg transition-transform hover:bg-slate-800 active:scale-95"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(3.0)}
              aria-label="Zoom Out Kamera 3D"
              title="Zoom Out (-)"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-600/90 bg-slate-900/92 text-slate-100 shadow-lg transition-transform hover:bg-slate-800 active:scale-95"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetCameraView}
              aria-label="Reset Sudut Kamera 3D"
              title="Reset Kamera"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-600/90 bg-slate-900/92 text-sky-300 shadow-lg transition-transform hover:bg-slate-800 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Virtual Joystick (Bottom-Left, Camera-Relative 3D Movement; Hidden when dialog is open) */}
        {!dialogOpen && (
          <div
            ref={joyZoneRef}
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            aria-label="Movement Joystick"
            className="absolute bottom-6 left-5 z-25 flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-white/35 bg-slate-950/65 shadow-lg"
          >
            <div
              ref={joyKnobRef}
              className="pointer-events-none h-12 w-12 rounded-full border-2 border-white bg-gradient-to-br from-sky-400 to-blue-600 shadow-md"
            />
          </div>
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
                  onClick={() => onInteract(interactTarget)}
                  className="animate-pulse-pop inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-yellow-100 bg-gradient-to-br from-amber-300 via-yellow-400 to-emerald-400 px-4 py-2 text-sm font-black tracking-tight text-slate-950 shadow-[0_4px_0_#047857,0_0_24px_rgba(250,204,21,0.72)] transition-transform active:scale-95"
                >
                  <Sparkles className="h-4 w-4 text-emerald-950" />
                  {renderActionIcon(interactTarget)}
                  <span className="whitespace-nowrap">{getFloatingActionLabel(interactTarget)}</span>
                </button>
              ) : interactTarget.type === 'roaming_npc' ? (
                <button
                  type="button"
                  onClick={() => onInteract(interactTarget)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-sky-200 bg-gradient-to-b from-sky-500 to-blue-600 px-4 py-2 text-sm font-extrabold text-white shadow-[0_4px_0_#1e3a8a,0_8px_18px_rgba(37,99,235,0.45)] transition-transform hover:brightness-105 active:scale-95"
                >
                  <span className="text-sky-100">{renderActionIcon(interactTarget)}</span>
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

        {/* Vehicle Dismount Control (Bottom-Center only while riding, leaving bottom-right completely clear) */}
        {!dialogOpen && state.ridingVehicle && (
          <div className="absolute bottom-6 left-1/2 z-25 -translate-x-1/2">
            <button
              type="button"
              onClick={onExitVehicle}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-rose-200 bg-gradient-to-b from-rose-500 to-red-600 px-4 py-2 text-xs font-extrabold text-white shadow-[0_4px_0_#991b1b,0_8px_18px_rgba(225,29,72,0.42)] active:scale-95 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span>Turun · {VEHICLES[state.ridingVehicle].nameEn}</span>
            </button>
          </div>
        )}
      </div>
    );
  },
);

WorldViewport.displayName = 'WorldViewport';
