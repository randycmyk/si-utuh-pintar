import * as THREE from 'three';
import { RANKS, WORLD_H, WorldRegionId } from '../types/game';
import { createNameplateSprite } from './textures';

/**
 * Grand Unified 4-Tier Open-World Layout (>1,400 units long) & Translucent Rank Forcefield Gate System
 *
 * All 4 Rank Zones exist simultaneously in ONE seamless terraced 3D mountain-to-sky world
 * extending northward (-Z) from Spawn Valley:
 *  - Zona 1: Spawn Valley           (NOOB,       0 Misi) -> Y =  0, wz ∈ [ -170,  +246] (416u)
 *  - Zona 2: Explorer Ridge         (EXPLORER,  25 Misi) -> Y = 18, wz ∈ [ -460,  -170] (290u)
 *  - Zona 3: Adventurer Tech Plaza  (ADVENTURER,50 Misi) -> Y = 42, wz ∈ [ -800,  -460] (340u)
 *  - Zona 4: PRO Golden Citadel     (PRO,       75 Misi) -> Y = 75, wz ∈ [-1150,  -800] (350u)
 *
 * Coordinate relation (TIER_WORLD_SCALE = 0.15):
 *   wx = (gx - 1600) * 0.15
 *   wz = (gy - 1600) * 0.15
 */
export const TIER_SCALE = 1.0;
export const TIER_WORLD_SCALE = 0.15;

export interface RankForcefieldGateDef {
  id: 'explorer_gate' | 'adventurer_gate' | 'pro_gate';
  regionId: WorldRegionId;
  zoneName: string;
  rankName: (typeof RANKS)[number];
  requiredMissions: number;
  gateWz: number;
  gateGy: number;
  baseY: number;
  halfWidth: number;
  archHalfWidth: number;
  colorHex: string;
  emissiveHex: string;
  borderHex: string;
}

export const TIER_ELEVATIONS = {
  spawnValley: 0,
  explorerRidge: 18,
  adventurerPlaza: 42,
  proCitadel: 75,
} as const;

export const RANK_FORCEFIELD_GATES: readonly RankForcefieldGateDef[] = [
  {
    id: 'explorer_gate',
    regionId: 'emerald_river',
    zoneName: 'Explorer Ridge',
    rankName: 'EXPLORER',
    requiredMissions: 25,
    gateWz: -170,
    gateGy: Math.round(-170 / TIER_WORLD_SCALE + WORLD_H / 2), // 467
    baseY: TIER_ELEVATIONS.spawnValley,
    halfWidth: 102,
    archHalfWidth: 26,
    colorHex: '#34D399',
    emissiveHex: '#10B981',
    borderHex: '#6EE7B7',
  },
  {
    id: 'adventurer_gate',
    regionId: 'metro_town',
    zoneName: 'Adventurer Tech Plaza',
    rankName: 'ADVENTURER',
    requiredMissions: 50,
    gateWz: -460,
    gateGy: Math.round(-460 / TIER_WORLD_SCALE + WORLD_H / 2), // -1467
    baseY: TIER_ELEVATIONS.explorerRidge,
    halfWidth: 104,
    archHalfWidth: 26,
    colorHex: '#38BDF8',
    emissiveHex: '#06B6D4',
    borderHex: '#67E8F9',
  },
  {
    id: 'pro_gate',
    regionId: 'sky_citadel',
    zoneName: 'PRO Golden Citadel',
    rankName: 'PRO',
    requiredMissions: 75,
    gateWz: -800,
    gateGy: Math.round(-800 / TIER_WORLD_SCALE + WORLD_H / 2), // -3733
    baseY: TIER_ELEVATIONS.adventurerPlaza,
    halfWidth: 100,
    archHalfWidth: 26,
    colorHex: '#FACC15',
    emissiveHex: '#F59E0B',
    borderHex: '#FEF08A',
  },
] as const;

export const UNIFIED_MIN_WZ = -1155;
export const UNIFIED_MAX_WZ = 252;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/**
 * Determines which of the 4 unified Rank Regions a 3D world Z coordinate lies in.
 */
export function getRegionAtWorldZ(wz: number): WorldRegionId {
  if (wz <= -800) return 'sky_citadel';
  if (wz <= -460) return 'metro_town';
  if (wz <= -170) return 'emerald_river';
  return 'spawn_island';
}

/**
 * Checks whether a 3D point (wx, wz) lies on the walkable northern tiered zones
 * (Zona 2 Explorer Ridge, Zona 3 Adventurer Tech Plaza, Zona 4 PRO Golden Citadel)
 * or the Spawn Valley northern approach connector.
 */
export function isInsideNorthernTieredWalkable(wx: number, wz: number): boolean {
  const ax = Math.abs(wx);

  // Connector Ceremonial Avenue from Spawn Valley up to Gate 1 (wz ∈ [-170, -126])
  if (wz <= -126 && wz > -170) {
    return ax <= 36;
  }

  // ===== ZONA 2: EXPLORER RIDGE (wz ∈ [-460, -170], Y = 0 -> 18) =====
  if (wz <= -170 && wz > -240) {
    // Grand Stone Ascent Stairs / Ramp from Y=0 to Y=18
    return ax <= 24;
  }
  if (wz <= -240 && wz > -460) {
    // Highland Blue Stream cuts across wz ∈ [-352, -322]; walkable across the Grand Wooden Bridge (|wx| <= 23)
    if (wz <= -322 && wz >= -352 && ax > 23) {
      return false;
    }
    // Exclude Windmill stone base at (-58, -398)
    if (Math.hypot(wx + 58, wz + 398) < 12) return false;
    // Exclude Lookout Lighthouse base at (+68, -398)
    if (Math.hypot(wx - 68, wz + 398) < 11.5) return false;
    // Exclude Explorer Campfire pit center at (-46, -284)
    if (Math.hypot(wx + 46, wz + 284) < 5.5) return false;
    return ax <= 108;
  }

  // ===== ZONA 3: ADVENTURER TECH PLAZA (wz ∈ [-800, -460], Y = 18 -> 42) =====
  if (wz <= -460 && wz > -550) {
    // Long Illuminated Cyber Ascent Ramp from Y=18 to Y=42
    return ax <= 24;
  }
  if (wz <= -550 && wz > -800) {
    // Exclude Centerpiece Rotating Globe Monument core at (0, -675)
    if (Math.hypot(wx, wz + 675) < 13.5) return false;
    // Exclude 4 Luminous Cyan Reflecting Pools (|wx| ∈ [32, 54], wz ∈ [-638,-572] & [-778,-712])
    if (ax >= 32 && ax <= 54) {
      if ((wz >= -638 && wz <= -572) || (wz >= -778 && wz <= -712)) return false;
    }
    // Exclude 8 Modern Energy Pillar bases at |wx|=66
    if (ax >= 61 && ax <= 71) {
      if (
        Math.abs(wz + 580) < 5.2 ||
        Math.abs(wz + 640) < 5.2 ||
        Math.abs(wz + 710) < 5.2 ||
        Math.abs(wz + 770) < 5.2
      ) {
        return false;
      }
    }
    return ax <= 106;
  }

  // ===== ZONA 4: PRO GOLDEN CITADEL (wz ∈ [-1145, -800], Y = 42 -> 75) =====
  if (wz <= -800 && wz > -815) {
    // Gate 3 Arrival Terrace (Y = 42)
    return ax <= 52;
  }
  if (wz <= -815 && wz > -915) {
    // Twin Grand Golden-Marble Ascent Ramps (|wx| ∈ [28, 48]) ascending Y=42 -> Y=75 through the clouds
    if (ax >= 28 && ax <= 48) return true;
    // Center-front Balkon Istana Megah (Honor Balcony) at Y=75 (wz ∈ [-915, -875], |wx| <= 23.5)
    if (wz <= -875 && ax <= 23.5) return true;
    return false;
  }
  if (wz <= -915 && wz >= -1140) {
    // Exclude Main Palace Sanctuary structure at rear (wz < -1066, |wx| < 42)
    if (wz < -1066 && ax < 42) return false;
    // Exclude Twin Golden Fountains at (±58, -978)
    if (Math.hypot(ax - 58, wz + 978) < 11.5) return false;
    return ax <= 98;
  }

  return false;
}

/**
 * Returns the exact walkable elevation (Y) for points on the northern tiered zones (wz <= -170),
 * or null if the point belongs to Spawn Valley (handled by the organic island terrain).
 */
export function getNorthernTieredElevation(wx: number, wz: number): number | null {
  if (wz > -170) return null;

  // Zona 2: Explorer Ridge (Y = 0 -> 18)
  if (wz > -240) {
    const t = (-170 - wz) / 70;
    return lerp(TIER_ELEVATIONS.spawnValley, TIER_ELEVATIONS.explorerRidge, t);
  }
  if (wz > -460) {
    // Gentle arch lift on the Grand Wooden Bridge over the Explorer blue stream (wz ∈ [-354, -320])
    if (wz <= -320 && wz >= -354 && Math.abs(wx) <= 24) {
      const bt = (-320 - wz) / 34;
      return TIER_ELEVATIONS.explorerRidge + Math.sin(clamp01(bt) * Math.PI) * 1.45;
    }
    return TIER_ELEVATIONS.explorerRidge;
  }

  // Zona 3: Adventurer Tech Plaza (Y = 18 -> 42)
  if (wz > -550) {
    const t = (-460 - wz) / 90;
    return lerp(TIER_ELEVATIONS.explorerRidge, TIER_ELEVATIONS.adventurerPlaza, t);
  }
  if (wz > -800) {
    return TIER_ELEVATIONS.adventurerPlaza;
  }

  // Zona 4: PRO Golden Citadel (Y = 42 -> 75)
  if (wz > -815) {
    return TIER_ELEVATIONS.adventurerPlaza;
  }
  if (wz > -915) {
    const ax = Math.abs(wx);
    // Center Honor Balcony sits at full summit elevation (Y = 75)
    if (ax <= 25 && wz <= -873) {
      return TIER_ELEVATIONS.proCitadel;
    }
    // Twin Grand Marble-and-Gold Ramps rise smoothly from 42 -> 75
    const t = (-815 - wz) / 100;
    return lerp(TIER_ELEVATIONS.adventurerPlaza, TIER_ELEVATIONS.proCitadel, t);
  }
  return TIER_ELEVATIONS.proCitadel;
}

export interface RankGateBlockResult {
  gate: RankForcefieldGateDef;
  remainingMissions: number;
}

/**
 * Enforces the asymmetric Rank Forcefield Gate collision rule:
 * - Moving DOWN (southward, nextGy >= currGy): ALWAYS FREE (non-solid).
 * - Moving UP (northward, nextGy < currGy):
 *     * If completedMainMissions >= gate.requiredMissions -> NON-SOLID (pass freely).
 *     * If completedMainMissions < gate.requiredMissions  -> SOLID (block + bounce + toast).
 */
export function checkRankGateBlock(
  currGy: number,
  nextGy: number,
  completedMainMissions: number,
): RankGateBlockResult | null {
  if (nextGy >= currGy) return null;

  const safeCompleted =
    typeof completedMainMissions === 'number' && Number.isFinite(completedMainMissions)
      ? Math.max(0, Math.floor(completedMainMissions))
      : 0;

  for (let i = 0; i < RANK_FORCEFIELD_GATES.length; i++) {
    const gate = RANK_FORCEFIELD_GATES[i];
    const barrierGy = gate.gateGy + 12;
    if (safeCompleted < gate.requiredMissions && currGy >= barrierGy - 8 && nextGy < barrierGy) {
      return {
        gate,
        remainingMissions: Math.max(1, gate.requiredMissions - safeCompleted),
      };
    }
  }
  return null;
}

export function getLockedGateMinGy(completedMainMissions: number): number | null {
  const safeCompleted =
    typeof completedMainMissions === 'number' && Number.isFinite(completedMainMissions)
      ? Math.max(0, Math.floor(completedMainMissions))
      : 0;
  for (let i = 0; i < RANK_FORCEFIELD_GATES.length; i++) {
    const gate = RANK_FORCEFIELD_GATES[i];
    if (safeCompleted < gate.requiredMissions) {
      return gate.gateGy + 12;
    }
  }
  return null;
}

/* ==================== PROCEDURAL TEXTURES ==================== */

function makeStdMat(
  color: string | number,
  roughness = 0.72,
  metalness = 0.05,
  extras?: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras });
}

function createGeometricTechPlazaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 512, 512);

  // Clean geometric diamond & grid tile inlays
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 128) {
    for (let y = 0; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(x + 64, y + 10);
      ctx.lineTo(x + 118, y + 64);
      ctx.lineTo(x + 64, y + 118);
      ctx.lineTo(x + 10, y + 64);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(x + 58, y + 58, 12, 12);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 18);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createForcefieldEnergyTexture(
  primaryHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1, 'rgba(255,255,255,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 2;
  const step = 32;
  for (let y = 0; y <= 256; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.lineWidth = 1.6;
  for (let x = -256; x <= 768; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 256, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 256, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillRect(0, 246, 512, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGateHoloSignTexture(
  zoneTitle: string,
  requirementLine: string,
  accentHex: string,
  statusBadge: string,
  badgeBg: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 200;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, 768, 200);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 748, 180, 26);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(10, 10, 748, 180, 26);
  ctx.stroke();

  ctx.fillStyle = badgeBg;
  ctx.beginPath();
  ctx.roundRect(224, 22, 320, 34, 14);
  ctx.fill();
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(statusBadge, 384, 39);

  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(zoneTitle.toUpperCase(), 384, 98);

  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = accentHex;
  ctx.fillText(requirementLine, 384, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/* ==================== UNIFIED 4-TIER WORLD BUNDLE ==================== */

export interface AnimatedGateVisual {
  def: RankForcefieldGateDef;
  barrierMat: THREE.MeshBasicMaterial;
  energyTex: THREE.CanvasTexture;
  signMat: THREE.MeshBasicMaterial;
  holoSignMesh: THREE.Mesh;
  lockedSignTex: THREE.CanvasTexture;
  unlockedSignTex: THREE.CanvasTexture;
  isUnlockedVisual: boolean;
  beaconOrbs: THREE.Mesh[];
}

export interface UnifiedTieredWorldBundle {
  group: THREE.Group;
  gates: AnimatedGateVisual[];
  hotAirBalloons: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  explorerWindmillBlades: THREE.Group | null;
  lighthouseBeam: THREE.Group | null;
  campfireFlame: THREE.Mesh | null;
  techGlobe: THREE.Group | null;
  techRings: THREE.Group[];
  citadelCrownHalo: THREE.Group | null;
  citadelCloudDeck: THREE.Group | null;
  goldenFountainSprays: THREE.Group[];
  honorFlames: THREE.Mesh[];
}

export function buildUnifiedTieredWorld(maxAnisotropy: number): UnifiedTieredWorldBundle {
  const group = new THREE.Group();
  const gates: AnimatedGateVisual[] = [];
  const hotAirBalloons: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const techRings: THREE.Group[] = [];
  const goldenFountainSprays: THREE.Group[] = [];
  const honorFlames: THREE.Mesh[] = [];

  // Shared PBR Materials
  const cliffStoneMat = makeStdMat('#64748B', 0.88, 0.04);
  const darkSlateMat = makeStdMat('#1E293B', 0.65, 0.2);
  const emeraldGrassMat = makeStdMat('#22A559', 0.8, 0.02);
  const woodPlankMat = makeStdMat('#92400E', 0.78, 0.04);
  const woodBeamMat = makeStdMat('#78350F', 0.84, 0.03);
  const ropeMat = makeStdMat('#D97706', 0.86, 0.02);
  const stoneStepMat = makeStdMat('#CBD5E1', 0.8, 0.05);
  const lanternWarmMat = makeStdMat('#FEF08A', 0.2, 0.15, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.95,
  });

  const techFloorTex = createGeometricTechPlazaTexture(maxAnisotropy);
  const techFloorMat = new THREE.MeshStandardMaterial({
    map: techFloorTex,
    roughness: 0.36,
    metalness: 0.28,
  });
  const techWhiteMat = makeStdMat('#F1F5F9', 0.32, 0.22);
  const techCyanGlowMat = makeStdMat('#38BDF8', 0.16, 0.35, {
    emissive: '#06B6D4',
    emissiveIntensity: 0.95,
  });
  const techPoolWaterMat = makeStdMat('#22D3EE', 0.08, 0.35, {
    emissive: '#0891B2',
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.88,
  });

  const marbleMat = makeStdMat('#F8FAFC', 0.3, 0.14);
  const marbleCoolMat = makeStdMat('#E2E8F0', 0.38, 0.15);
  const royalGoldMat = makeStdMat('#FACC15', 0.22, 0.86, {
    emissive: '#D97706',
    emissiveIntensity: 0.32,
  });
  const brightGoldGlowMat = makeStdMat('#FEF08A', 0.14, 0.65, {
    emissive: '#F59E0B',
    emissiveIntensity: 1.0,
  });
  const royalCarpetMat = makeStdMat('#BE123C', 0.72, 0.05);

  // =========================================================================
  // 0. SPAWN VALLEY NORTH CEREMONIAL AVENUE -> GATE 1 (wz = -126..-170, Y = 0)
  // =========================================================================
  const northAvenue = new THREE.Mesh(
    new THREE.BoxGeometry(50, 0.32, 46),
    makeStdMat('#CBD5E1', 0.72, 0.05),
  );
  northAvenue.position.set(0, 0.12, -148);
  northAvenue.receiveShadow = true;
  group.add(northAvenue);
  for (const sx of [-25.5, 25.5]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 46), makeStdMat('#94A3B8', 0.78));
    curb.position.set(sx, 0.3, -148);
    group.add(curb);
  }

  // =========================================================================
  // 1. ZONA 2: EXPLORER RIDGE (wz = -170..-460, Y = 0 -> 18) — 290 UNITS LONG
  // =========================================================================
  const ridgeGroup = new THREE.Group();
  const Y2 = TIER_ELEVATIONS.explorerRidge; // 18

  // 1A. GRAND STONE STAIRWAY / RAMP (Tanjakan/Tangga Batu Megah: wz = -170..-240, Y = 0 -> 18)
  const stoneRampSteps = 28;
  for (let i = 0; i < stoneRampSteps; i++) {
    const tm = (i + 0.5) / stoneRampSteps;
    const wz = -170 - tm * 70;
    const wy = lerp(0, Y2, tm);
    const step = new THREE.Mesh(new THREE.BoxGeometry(48, 0.9, 2.8), stoneStepMat);
    step.position.set(0, wy - 0.45, wz);
    step.receiveShadow = true;
    step.castShadow = true;
    ridgeGroup.add(step);

    if (i % 4 === 0 || i === stoneRampSteps - 1) {
      for (const sx of [-24.6, 24.6]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 1.6), cliffStoneMat);
        post.position.set(sx, wy + 1.8, wz);
        post.castShadow = true;
        const torch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 1.0), lanternWarmMat);
        torch.position.set(sx, wy + 4.3, wz);
        ridgeGroup.add(post, torch);
      }
    }
  }
  // Solid stone retaining walls under the grand stone ascent
  for (const sx of [-24.8, 24.8]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 74), cliffStoneMat);
    parapet.position.set(sx, Y2 * 0.5 + 1.1, -205);
    parapet.rotation.x = Math.atan2(Y2, 70);
    ridgeGroup.add(parapet);
  }
  const rampUnder = new THREE.Mesh(new THREE.BoxGeometry(47.2, Y2, 70), cliffStoneMat);
  rampUnder.position.set(0, Y2 * 0.5 - 4.2, -214);
  rampUnder.rotation.x = Math.atan2(Y2, 70);
  ridgeGroup.add(rampUnder);

  // 1B. EXPLORER RIDGE EMERALD HIGHLAND PLATEAU (wx ∈ [-116, +116], wz ∈ [-460, -240], Y = 18)
  // Split cleanly around the highland blue stream at wz ∈ [-352, -322]
  const ridgeSouthCliff = new THREE.Mesh(new THREE.BoxGeometry(232, 20, 82), cliffStoneMat);
  ridgeSouthCliff.position.set(0, 7.7, -281);
  ridgeSouthCliff.receiveShadow = true;
  const ridgeSouthGrass = new THREE.Mesh(new THREE.BoxGeometry(234, 1.2, 82.6), emeraldGrassMat);
  ridgeSouthGrass.position.set(0, Y2 - 0.6, -281);
  ridgeSouthGrass.receiveShadow = true;

  const ridgeNorthCliff = new THREE.Mesh(new THREE.BoxGeometry(232, 20, 108), cliffStoneMat);
  ridgeNorthCliff.position.set(0, 7.7, -406);
  ridgeNorthCliff.receiveShadow = true;
  const ridgeNorthGrass = new THREE.Mesh(new THREE.BoxGeometry(234, 1.2, 108.6), emeraldGrassMat);
  ridgeNorthGrass.position.set(0, Y2 - 0.6, -406);
  ridgeNorthGrass.receiveShadow = true;

  // Riverbed & Shimmering Blue Highland Stream (Aliran Sungai Biru: wz ∈ [-352, -322])
  const streamBed = new THREE.Mesh(new THREE.BoxGeometry(232, 18.2, 32), cliffStoneMat);
  streamBed.position.set(0, 7.2, -337);
  const streamWater = new THREE.Mesh(
    new THREE.PlaneGeometry(234, 30.6),
    makeStdMat('#0EA5E9', 0.12, 0.22, {
      emissive: '#0284C7',
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 0.9,
    }),
  );
  streamWater.rotation.x = -Math.PI / 2;
  streamWater.position.set(0, Y2 - 0.95, -337);
  ridgeGroup.add(ridgeSouthCliff, ridgeSouthGrass, ridgeNorthCliff, ridgeNorthGrass, streamBed, streamWater);

  // Scenic Stone Trail connecting Ramp -> Bridge -> Gate 2
  const trailS = new THREE.Mesh(new THREE.BoxGeometry(36, 0.25, 81), makeStdMat('#D6D3D1', 0.84));
  trailS.position.set(0, Y2 + 0.08, -281);
  trailS.receiveShadow = true;
  const trailN = new THREE.Mesh(new THREE.BoxGeometry(36, 0.25, 107), makeStdMat('#D6D3D1', 0.84));
  trailN.position.set(0, Y2 + 0.08, -406);
  trailN.receiveShadow = true;
  ridgeGroup.add(trailS, trailN);

  // 1C. JEMBATAN KAYU MELINTASI ALIRAN SUNGAI BIRU (Arched Wooden Bridge: wz = -320..-354)
  const wBridgeSteps = 16;
  for (let i = 0; i < wBridgeSteps; i++) {
    const tm = (i + 0.5) / wBridgeSteps;
    const wz = -320 - tm * 34;
    const wy = Y2 + Math.sin(tm * Math.PI) * 1.45;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(46, 0.65, 2.35), woodPlankMat);
    plank.position.set(0, wy - 0.25, wz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    ridgeGroup.add(plank);

    if (i % 3 === 0 || i === wBridgeSteps - 1) {
      for (const sx of [-22.6, 22.6]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.6, 0.8), woodBeamMat);
        post.position.set(sx, wy + 1.5, wz);
        post.castShadow = true;
        ridgeGroup.add(post);
        if (i === 0 || i === 6 || i === 12 || i === wBridgeSteps - 1) {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.9), lanternWarmMat);
          lamp.position.set(sx, wy + 3.6, wz);
          ridgeGroup.add(lamp);
        }
      }
    }
  }
  for (const sx of [-22.6, 22.6]) {
    const bridgeRail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 34.5), ropeMat);
    bridgeRail.position.set(sx, Y2 + 3.2, -337);
    ridgeGroup.add(bridgeRail);
  }
  const ridgeBridgeLabel = createNameplateSprite(
    'JEMBATAN SUNGAI EXPLORER',
    '#A7F3D0',
    'rgba(6, 78, 59, 0.9)',
    2.4,
    { kind: 'landmark', showRadius: 115 },
  );
  ridgeBridgeLabel.position.set(0, Y2 + 9.2, -337);
  ridgeGroup.add(ridgeBridgeLabel);

  // 1D. KINCIR ANGIN BERPUTAR (Spinning Highland Windmill at wx = -58, wz = -398, Y = 18)
  const millGroup = new THREE.Group();
  millGroup.position.set(-58, Y2, -398);
  const millStoneBase = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 9.2, 9.0, 10), cliffStoneMat);
  millStoneBase.position.y = 4.5;
  millStoneBase.castShadow = true;
  const millTower = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 7.0, 21.0, 10),
    makeStdMat('#FEF3C7', 0.72),
  );
  millTower.position.y = 18.8;
  millTower.castShadow = true;
  const millBalcony = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 7.8, 1.1, 10), woodBeamMat);
  millBalcony.position.y = 9.2;
  const millDoor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.4, 1.0), woodBeamMat);
  millDoor.position.set(0, 2.7, 8.4);
  const millCap = new THREE.Mesh(new THREE.ConeGeometry(5.8, 7.2, 10), makeStdMat('#B45309', 0.72));
  millCap.position.y = 32.8;
  millCap.castShadow = true;

  const explorerWindmillBlades = new THREE.Group();
  explorerWindmillBlades.position.set(0, 25.4, 5.4);
  const sailMat = makeStdMat('#F8FAFC', 0.6);
  const millHub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 10), woodBeamMat);
  millHub.rotation.x = Math.PI / 2;
  explorerWindmillBlades.add(millHub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 16.5, 0.45), woodBeamMat);
    spar.position.y = 8.2;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 12.6, 0.22), sailMat);
    sail.position.set(2.0, 9.6, 0.16);
    sail.castShadow = true;
    blade.add(spar, sail);
    explorerWindmillBlades.add(blade);
  }
  const millLabel = createNameplateSprite(
    'KINCIR ANGIN EXPLORER',
    '#FEF08A',
    'rgba(120, 53, 15, 0.9)',
    2.4,
    { kind: 'landmark', showRadius: 115 },
  );
  millLabel.position.set(0, 39.2, 0);
  millGroup.add(millStoneBase, millTower, millBalcony, millDoor, millCap, explorerWindmillBlades, millLabel);
  ridgeGroup.add(millGroup);

  // 1E. TENDA EKSPEDISI PENJELAJAH (Explorer Expedition Camp at wx = -54, wz = -284, Y = 18)
  const campGroup = new THREE.Group();
  campGroup.position.set(-54, Y2, -284);
  const tentCanvasMat = makeStdMat('#FEF3C7', 0.78);
  const tentStripeMat = makeStdMat('#059669', 0.72);
  const addExpeditionTent = (tx: number, tz: number, rotY: number, sc: number) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.rotation.y = rotY;
    tg.scale.setScalar(sc);
    const body = new THREE.Mesh(new THREE.ConeGeometry(5.4, 5.8, 4), tentCanvasMat);
    body.position.y = 2.9;
    body.rotation.y = Math.PI / 4;
    body.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 4), tentStripeMat);
    cap.position.y = 4.9;
    cap.rotation.y = Math.PI / 4;
    const doorway = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 0.3), makeStdMat('#1E293B', 0.9));
    doorway.position.set(0, 1.5, 3.5);
    tg.add(body, cap, doorway);
    campGroup.add(tg);
  };
  addExpeditionTent(-10, -8, 0.5, 1.35);
  addExpeditionTent(-14, 11, 1.15, 1.1);
  addExpeditionTent(10, -14, -0.65, 1.05);

  // Warm Campfire ring + animated flame + wooden supply crates
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), cliffStoneMat);
    stone.position.set(8 + Math.cos(a) * 3.0, 0.5, Math.sin(a) * 3.0);
    campGroup.add(stone);
  }
  const campfireFlame = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 3.2, 6),
    makeStdMat('#FB923C', 0.2, 0.1, { emissive: '#F97316', emissiveIntensity: 1.35 }),
  );
  campfireFlame.position.set(8, 1.7, 0);
  campGroup.add(campfireFlame);

  // Two rustic wooden campfire log benches right beside the warm campfire (world coords: (-39.5, -284.5) and (-46, -276.8))
  const benchLogMat = makeStdMat('#92400E', 0.82);
  const benchSupportMat = makeStdMat('#78350F', 0.88);
  const addCampfireLogBench = (bx: number, bz: number, rotY: number) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rotY;
    const logMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.62, 5.2, 10),
      benchLogMat,
    );
    logMesh.rotation.z = Math.PI / 2;
    logMesh.position.y = 0.72;
    logMesh.castShadow = true;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.75, 8), benchSupportMat);
    legL.position.set(-1.7, 0.36, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.75, 8), benchSupportMat);
    legR.position.set(1.7, 0.36, 0);
    bg.add(logMesh, legL, legR);
    campGroup.add(bg);
  };
  // East campfire log bench (wx = -39.5, wz = -284.5) facing west toward fire
  addCampfireLogBench(14.5, -0.5, Math.PI / 2);
  // South campfire log bench (wx = -46, wz = -276.8) facing north toward fire
  addCampfireLogBench(8, 7.2, 0);

  for (const [cx, cz] of [
    [-2, 10],
    [1.8, 11.4],
    [15, 6],
  ]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), woodPlankMat);
    crate.position.set(cx, 1.1, cz);
    crate.castShadow = true;
    campGroup.add(crate);
  }
  const campLabel = createNameplateSprite(
    'KEMAH EKSPEDISI',
    '#A7F3D0',
    'rgba(6, 78, 59, 0.9)',
    2.2,
    { kind: 'landmark', showRadius: 110 },
  );
  campLabel.position.set(0, 11.5, 0);
  campGroup.add(campLabel);
  ridgeGroup.add(campGroup);

  // 1F. MERCUSUAR PANDANG (Tall Lookout Lighthouse with Rotating Beacon at wx = +68, wz = -398, Y = 18)
  const lhGroup = new THREE.Group();
  lhGroup.position.set(68, Y2, -398);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 10.2, 5.0, 12), cliffStoneMat);
  lhBase.position.y = 2.5;
  lhBase.castShadow = true;
  lhGroup.add(lhBase);

  const lhRedMat = makeStdMat('#DC2626', 0.58, 0.08);
  const lhWhiteMat = makeStdMat('#F8FAFC', 0.55, 0.08);
  for (let band = 0; band < 6; band++) {
    const rBot = 7.8 - band * 0.55;
    const rTop = 7.8 - (band + 1) * 0.55;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 5.4, 14),
      band % 2 === 0 ? lhWhiteMat : lhRedMat,
    );
    seg.position.y = 7.7 + band * 5.4;
    seg.castShadow = true;
    lhGroup.add(seg);
  }
  const lhDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 5.6, 1.2, 14), darkSlateMat);
  lhDeck.position.y = 37.8;
  const lhGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.2, 5.6, 14),
    makeStdMat('#FEF08A', 0.12, 0.25, { emissive: '#FACC15', emissiveIntensity: 0.95 }),
  );
  lhGlass.position.y = 41.2;
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 5.8, 14), makeStdMat('#059669', 0.52));
  lhRoof.position.y = 46.8;

  // Rotating Lighthouse Golden Searchlight Beam
  const lighthouseBeam = new THREE.Group();
  lighthouseBeam.position.y = 41.2;
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#FEF08A',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(8.5, 48, 12, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 24;
    lighthouseBeam.add(cone);
  }
  const lhLabel = createNameplateSprite(
    'MERCUSUAR PANDANG',
    '#FEF08A',
    'rgba(153, 27, 27, 0.92)',
    2.4,
    { kind: 'landmark', showRadius: 120 },
  );
  lhLabel.position.set(0, 53.5, 0);
  lhGroup.add(lhDeck, lhGlass, lhRoof, lighthouseBeam, lhLabel);
  ridgeGroup.add(lhGroup);

  // 1G. BEBATUAN BUKIT + SPARSE OUTER-EDGE PINES ONLY (Never in center fields!)
  const ridgeRocks: Array<[number, number, number]> = [
    [-92, -264, 5.2],
    [-86, -314, 4.6],
    [-96, -365, 5.8],
    [-88, -436, 4.9],
    [82, -268, 5.4],
    [94, -312, 4.8],
    [92, -364, 5.6],
    [88, -438, 5.0],
    [44, -278, 3.8],
    [-38, -428, 3.6],
  ];
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const ridgeRockInst = new THREE.InstancedMesh(rockGeo, cliffStoneMat, ridgeRocks.length);
  ridgeRockInst.castShadow = true;
  ridgeRockInst.receiveShadow = true;
  const rDummy = new THREE.Object3D();
  ridgeRocks.forEach(([rx, rz, sc], i) => {
    rDummy.position.set(rx, Y2 + sc * 0.42, rz);
    rDummy.rotation.set(i * 0.4, i * 1.2, 0.2);
    rDummy.scale.set(sc * 1.25, sc * 0.8, sc);
    rDummy.updateMatrix();
    ridgeRockInst.setMatrixAt(i, rDummy.matrix);
  });
  ridgeRockInst.instanceMatrix.needsUpdate = true;
  ridgeGroup.add(ridgeRockInst);

  // Only 12 outer-cliff rim pine trees (varied light green, emerald & deep pine)
  const rimPines: Array<[number, number, number]> = [
    [-100, -256, 2.3],
    [-102, -296, 2.7],
    [-100, -372, 2.5],
    [-102, -418, 2.9],
    [-94, -448, 2.2],
    [98, -258, 2.6],
    [102, -298, 2.2],
    [100, -368, 2.8],
    [102, -420, 2.4],
    [94, -448, 2.6],
    [-76, -252, 2.1],
    [76, -252, 2.3],
  ];
  const pinePal = [
    makeStdMat('#4ADE80', 0.74),
    makeStdMat('#10B981', 0.76),
    makeStdMat('#065F46', 0.8),
  ];
  rimPines.forEach(([px, pz, sc], idx) => {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * sc, 0.62 * sc, 3.6 * sc, 7), woodBeamMat);
    tr.position.set(px, Y2 + 1.8 * sc, pz);
    tr.castShadow = true;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.7 * sc, 4.2 * sc, 7), pinePal[idx % 3]);
    c1.position.set(px, Y2 + 4.8 * sc, pz);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.9 * sc, 3.2 * sc, 7), pinePal[(idx + 1) % 3]);
    c2.position.set(px, Y2 + 7.2 * sc, pz);
    ridgeGroup.add(tr, c1, c2);
  });

  // 3 Colorful Floating Hot-Air Balloons high above Explorer Ridge
  const balloonSpecs = [
    { x: -72, y: Y2 + 48, z: -310, scale: 3.1, primary: '#EF4444', stripe: '#FACC15', phase: 0.4 },
    { x: 76, y: Y2 + 54, z: -292, scale: 2.8, primary: '#0EA5E9', stripe: '#F8FAFC', phase: 2.1 },
    { x: -16, y: Y2 + 60, z: -418, scale: 2.6, primary: '#10B981', stripe: '#FDE047', phase: 4.0 },
  ];
  for (const bSpec of balloonSpecs) {
    const bg = new THREE.Group();
    bg.position.set(bSpec.x, bSpec.y, bSpec.z);
    bg.scale.setScalar(bSpec.scale);
    const env = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 14), makeStdMat(bSpec.primary, 0.55));
    env.scale.set(1, 1.18, 1);
    env.position.y = 3.2;
    const band = new THREE.Mesh(new THREE.TorusGeometry(3.38, 0.45, 8, 20), makeStdMat(bSpec.stripe, 0.48));
    band.rotation.x = Math.PI / 2;
    band.position.y = 3.3;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), woodPlankMat);
    basket.position.y = -2.4;
    bg.add(env, band, basket);
    ridgeGroup.add(bg);
    hotAirBalloons.push({ group: bg, baseY: bSpec.y, phase: bSpec.phase });
  }
  group.add(ridgeGroup);

  // =========================================================================
  // 2. ZONA 3: ADVENTURER TECH PLAZA (wz = -460..-800, Y = 18 -> 42) — ZERO FOREST TREES!
  // =========================================================================
  const techGroup = new THREE.Group();
  const Y3 = TIER_ELEVATIONS.adventurerPlaza; // 42

  // 2A. JALUR TANJAKAN PANJANG (Long Sleek Cyber Ramp: wz = -460..-550, Y = 18 -> 42)
  const techRampSteps = 30;
  for (let i = 0; i < techRampSteps; i++) {
    const tm = (i + 0.5) / techRampSteps;
    const wz = -460 - tm * 90;
    const wy = lerp(Y2, Y3, tm);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(48, 1.0, 3.2), darkSlateMat);
    tread.position.set(0, wy - 0.5, wz);
    tread.receiveShadow = true;
    techGroup.add(tread);

    if (i % 3 === 0) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(42, 0.16, 0.45), techCyanGlowMat);
      strip.position.set(0, wy + 0.04, wz);
      techGroup.add(strip);
    }
  }
  const techRampLen = Math.hypot(90, Y3 - Y2);
  const techRampPitch = Math.atan2(Y3 - Y2, 90);
  for (const sx of [-24.6, 24.6]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.0, techRampLen), techWhiteMat);
    wall.position.set(sx, (Y2 + Y3) * 0.5 + 1.2, -505);
    wall.rotation.x = techRampPitch;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, techRampLen), techCyanGlowMat);
    rail.position.set(sx, (Y2 + Y3) * 0.5 + 2.9, -505);
    rail.rotation.x = techRampPitch;
    techGroup.add(wall, rail);
  }

  // 2B. PLAZA LANTAI GEOMETRIS BERSIH (wx ∈ [-112, +112], wz ∈ [-800, -550], Y = 42)
  const techCliff = new THREE.Mesh(new THREE.BoxGeometry(224, Y3 + 4, 252), darkSlateMat);
  techCliff.position.set(0, Y3 * 0.5 - 2.4, -675);
  techCliff.receiveShadow = true;
  const techDeck = new THREE.Mesh(new THREE.BoxGeometry(226, 1.4, 254), techFloorMat);
  techDeck.position.set(0, Y3 - 0.7, -675);
  techDeck.receiveShadow = true;
  const techBoulevard = new THREE.Mesh(new THREE.BoxGeometry(44, 0.25, 250), techWhiteMat);
  techBoulevard.position.set(0, Y3 + 0.1, -675);
  techBoulevard.receiveShadow = true;
  const techSouthNeon = new THREE.Mesh(new THREE.BoxGeometry(226.4, 0.85, 1.2), techCyanGlowMat);
  techSouthNeon.position.set(0, Y3 - 0.1, -548.2);
  techGroup.add(techCliff, techDeck, techBoulevard, techSouthNeon);

  // 2C. KOLAM REFLEKSI CAHAYA CYAN (4 Luminous Cyan Reflecting Pools flanking the Boulevard)
  for (const side of [-1, 1]) {
    for (const pz of [-605, -745]) {
      const poolRim = new THREE.Mesh(new THREE.BoxGeometry(22, 0.85, 64), techWhiteMat);
      poolRim.position.set(side * 43, Y3 + 0.42, pz);
      poolRim.receiveShadow = true;
      const poolWater = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.22, 61.6), techPoolWaterMat);
      poolWater.position.set(side * 43, Y3 + 0.82, pz);
      const neonBorder = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.28, 62.4), techCyanGlowMat);
      neonBorder.position.set(side * 43, Y3 + 0.88, pz);
      techGroup.add(poolRim, poolWater, neonBorder);
    }
  }

  // 2D. MONUMEN BOLA DUNIA BERPUTAR (Grand Rotating Holographic Globe Monument at (0, 42, -675))
  const globeMonument = new THREE.Group();
  globeMonument.position.set(0, Y3, -675);
  const gBase1 = new THREE.Mesh(new THREE.CylinderGeometry(16, 18, 1.6, 24), techWhiteMat);
  gBase1.position.y = 0.8;
  gBase1.receiveShadow = true;
  const gBase2 = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 13.5, 2.2, 24), darkSlateMat);
  gBase2.position.y = 2.6;
  const gGlowRing = new THREE.Mesh(new THREE.TorusGeometry(13.0, 0.45, 10, 36), techCyanGlowMat);
  gGlowRing.rotation.x = Math.PI / 2;
  gGlowRing.position.y = 3.85;
  const gPylon = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.6, 9.5, 12), techWhiteMat);
  gPylon.position.y = 8.4;

  const techGlobe = new THREE.Group();
  techGlobe.position.y = 21.5;
  const globeSphere = new THREE.Mesh(
    new THREE.SphereGeometry(9.6, 24, 18),
    makeStdMat('#0284C7', 0.14, 0.35, {
      emissive: '#0EA5E9',
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.84,
    }),
  );
  const globeWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(10.05, 1),
    new THREE.MeshBasicMaterial({ color: '#67E8F9', wireframe: true }),
  );
  const eqRing = new THREE.Mesh(new THREE.TorusGeometry(12.6, 0.42, 10, 36), techCyanGlowMat);
  eqRing.rotation.x = Math.PI / 2.6;
  const merRing = new THREE.Mesh(new THREE.TorusGeometry(14.2, 0.32, 10, 36), royalGoldMat);
  merRing.rotation.y = Math.PI / 3;
  merRing.rotation.x = Math.PI / 4;
  techGlobe.add(globeSphere, globeWire, eqRing, merRing);

  const globeLabel = createNameplateSprite(
    'MONUMEN BOLA DUNIA · TECH PLAZA',
    '#67E8F9',
    'rgba(15, 23, 42, 0.92)',
    2.6,
    { kind: 'landmark', showRadius: 145 },
  );
  globeLabel.position.set(0, 37.5, 0);
  globeMonument.add(gBase1, gBase2, gGlowRing, gPylon, techGlobe, globeLabel);
  techGroup.add(globeMonument);

  // 2E. PILAR ENERGI MODERN (8 Soaring Futuristic Energy Pylons)
  for (const pz of [-580, -640, -710, -770]) {
    for (const sx of [-66, 66]) {
      const pg = new THREE.Group();
      pg.position.set(sx, Y3, pz);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 7.2), techWhiteMat);
      ped.position.y = 1.4;
      ped.castShadow = true;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.1, 29.0, 8), techCyanGlowMat);
      core.position.y = 16.0;
      const finA = new THREE.Mesh(new THREE.BoxGeometry(5.2, 25.0, 1.0), techWhiteMat);
      finA.position.y = 14.5;
      finA.castShadow = true;
      const finB = new THREE.Mesh(new THREE.BoxGeometry(1.0, 25.0, 5.2), techWhiteMat);
      finB.position.y = 14.5;
      const haloPivot = new THREE.Group();
      haloPivot.position.y = 31.5;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.42, 10, 24), techCyanGlowMat);
      halo.rotation.x = Math.PI / 2.5;
      haloPivot.add(halo);
      techRings.push(haloPivot);
      pg.add(ped, core, finA, finB, haloPivot);
      techGroup.add(pg);
    }
  }

  // 2F. TAMAN KRISTAL (4 Luminous Crystal Gardens on the Outer Wings — Zero Forest Trees!)
  const crystalMats = [
    makeStdMat('#38BDF8', 0.12, 0.4, { emissive: '#06B6D4', emissiveIntensity: 0.78 }),
    makeStdMat('#818CF8', 0.12, 0.4, { emissive: '#6366F1', emissiveIntensity: 0.72 }),
    makeStdMat('#2DD4BF', 0.12, 0.4, { emissive: '#14B8A6', emissiveIntensity: 0.75 }),
  ];
  for (const side of [-1, 1]) {
    for (const cz of [-610, -740]) {
      const cg = new THREE.Group();
      cg.position.set(side * 88, Y3, cz);
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 15.0, 1.6, 8), darkSlateMat);
      planter.position.y = 0.8;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(13.8, 0.38, 8, 24), techCyanGlowMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.65;
      cg.add(planter, rim);

      const spikes: Array<[number, number, number, number, number]> = [
        [0, 0, 3.2, 16.5, 0],
        [-4.5, 3.2, 2.2, 11.2, 0.2],
        [4.8, -2.5, 2.4, 12.6, -0.18],
        [2.2, 5.4, 1.9, 9.5, 0.24],
        [-5.2, -4.4, 2.1, 10.4, -0.22],
      ];
      spikes.forEach(([kx, kz, rad, h, tilt], ki) => {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 5), crystalMats[ki % 3]);
        shard.position.set(kx, 1.4 + h * 0.46, kz);
        shard.rotation.set(tilt, ki * 1.1, -tilt * 0.8);
        shard.castShadow = true;
        cg.add(shard);
      });
      techGroup.add(cg);
    }
  }
  group.add(techGroup);

  // =========================================================================
  // 3. ZONA 4: PRO GOLDEN CITADEL (wz = -800..-1150, Y = 42 -> 75 ABOVE THE CLOUDS!)
  // =========================================================================
  const citadelGroup = new THREE.Group();
  const Y4 = TIER_ELEVATIONS.proCitadel; // 75

  // 3A. LAPISAN AWAN TIPIS (Ethereal Thin Cloud Layer floating at Y = 56..67 below the Summit!)
  const citadelCloudDeck = new THREE.Group();
  const cloudGeo = new THREE.SphereGeometry(1.0, 10, 8);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#F8FAFC',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const cloudCount = 56;
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  const cDummy = new THREE.Object3D();
  for (let i = 0; i < cloudCount; i++) {
    const a = (i / cloudCount) * Math.PI * 2;
    const ring = i % 2 === 0 ? 155 : 235;
    const cx = Math.cos(a) * ring * (0.9 + ((i * 19) % 10) * 0.03);
    const cz = -980 + Math.sin(a) * (ring * 0.92);
    const cy = 57 + ((i * 13) % 11);
    cDummy.position.set(cx, cy, cz);
    cDummy.scale.set(28 + (i % 5) * 8, 4.2 + (i % 3) * 1.4, 22 + (i % 4) * 7);
    cDummy.rotation.set(0, a, 0);
    cDummy.updateMatrix();
    cloudInst.setMatrixAt(i, cDummy.matrix);
  }
  cloudInst.instanceMatrix.needsUpdate = true;
  citadelCloudDeck.add(cloudInst);
  citadelGroup.add(citadelCloudDeck);

  // 3B. Gate 3 Arrival Terrace (wz = -800..-815, Y = 42)
  const gate3Landing = new THREE.Mesh(new THREE.BoxGeometry(108, 1.4, 18), marbleMat);
  gate3Landing.position.set(0, Y3 - 0.7, -808);
  gate3Landing.receiveShadow = true;
  citadelGroup.add(gate3Landing);

  // 3C. TWIN GRAND MARBLE-AND-GOLD CEREMONIAL STAIRWAYS (wz = -815..-915, Y = 42 -> 75)
  const ramp4Len = Math.hypot(100, Y4 - Y3);
  const ramp4Pitch = Math.atan2(Y4 - Y3, 100);
  for (const side of [-1, 1]) {
    const steps4 = 32;
    for (let i = 0; i < steps4; i++) {
      const tm = (i + 0.5) / steps4;
      const wz = -815 - tm * 100;
      const wy = lerp(Y3, Y4, tm);
      const step = new THREE.Mesh(new THREE.BoxGeometry(20.5, 1.5, 3.4), marbleMat);
      step.position.set(side * 38, wy - 0.75, wz);
      step.receiveShadow = true;
      step.castShadow = true;
      const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(20.7, 0.22, 0.45), royalGoldMat);
      goldEdge.position.set(side * 38, wy + 0.04, wz + 1.5);
      citadelGroup.add(step, goldEdge);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, ramp4Len), royalGoldMat);
    rail.position.set(side * 48.2, (Y3 + Y4) * 0.5 + 2.4, -865);
    rail.rotation.x = ramp4Pitch;
    citadelGroup.add(rail);
  }

  // 3D. SUMMIT MOUNTAIN PEDESTAL & GRAND ROYAL COURTYARD (wx ∈ [-102, +102], wz ∈ [-1150, -915], Y = 75)
  const summitMountain = new THREE.Mesh(new THREE.BoxGeometry(204, Y4 + 4, 236), marbleCoolMat);
  summitMountain.position.set(0, Y4 * 0.5 - 2.6, -1033);
  summitMountain.receiveShadow = true;
  const summitFloor = new THREE.Mesh(new THREE.BoxGeometry(208, 1.8, 240), marbleMat);
  summitFloor.position.set(0, Y4 - 0.9, -1033);
  summitFloor.receiveShadow = true;
  const summitGoldBand = new THREE.Mesh(new THREE.BoxGeometry(210, 1.2, 242), royalGoldMat);
  summitGoldBand.position.set(0, Y4 - 1.9, -1033);
  citadelGroup.add(summitMountain, summitFloor, summitGoldBand);

  // 3E. BALKON ISTANA MEGAH (Honor Balcony cantilevered over the clouds at Y = 75, wz = -915..-874)
  const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(50, 2.0, 42), marbleMat);
  balconyDeck.position.set(0, Y4 - 1.0, -895);
  balconyDeck.castShadow = true;
  balconyDeck.receiveShadow = true;
  const balconyCorbel = new THREE.Mesh(new THREE.CylinderGeometry(22, 10, 16, 8), royalGoldMat);
  balconyCorbel.position.set(0, Y4 - 10, -895);
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(50, 0.7, 0.9), royalGoldMat);
  frontRail.position.set(0, Y4 + 2.8, -874.5);
  citadelGroup.add(balconyDeck, balconyCorbel, frontRail);

  for (let bx = -24; bx <= 24; bx += 6) {
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 2.8, 8), marbleMat);
    bal.position.set(bx, Y4 + 1.4, -874.5);
    citadelGroup.add(bal);
  }
  for (const sx of [-24.5, 24.5]) {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 41), royalGoldMat);
    sideRail.position.set(sx, Y4 + 2.8, -895);
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.9, 4.6, 8), royalGoldMat);
    brazier.position.set(sx, Y4 + 2.3, -875);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), brightGoldGlowMat);
    flame.position.set(sx, Y4 + 5.8, -875);
    honorFlames.push(flame);
    citadelGroup.add(sideRail, brazier, flame);
  }
  const balconyLabel = createNameplateSprite(
    'BALKON KEHORMATAN · PRO',
    '#FEF08A',
    'rgba(120, 53, 15, 0.92)',
    2.6,
    { kind: 'landmark', showRadius: 155 },
  );
  balconyLabel.position.set(0, Y4 + 8.5, -876);
  citadelGroup.add(balconyLabel);

  // 3F. KARPET MERAH PANJANG (Long Royal Red Carpet with Gold Borders: wz = -878..-1065)
  const royalCarpet = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.2, 188), royalCarpetMat);
  royalCarpet.position.set(0, Y4 + 0.1, -971);
  royalCarpet.receiveShadow = true;
  citadelGroup.add(royalCarpet);
  for (const sx of [-8.2, 8.2]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 188), royalGoldMat);
    trim.position.set(sx, Y4 + 0.11, -971);
    citadelGroup.add(trim);
  }

  // 3G. PILAR MARMER BERJAJAR (14 Towering Fluted Marble-and-Gold Royal Columns along the Carpet)
  for (const pz of [-930, -952, -974, -996, -1018, -1040, -1062]) {
    for (const sx of [-26, 26]) {
      const colPed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.0, 4.4), marbleCoolMat);
      colPed.position.set(sx, Y4 + 1.0, pz);
      const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.6, 17.5, 12), marbleMat);
      colShaft.position.set(sx, Y4 + 10.6, pz);
      colShaft.castShadow = true;
      const colCap = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 4.2), royalGoldMat);
      colCap.position.set(sx, Y4 + 19.8, pz);
      const colOrb = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), brightGoldGlowMat);
      colOrb.position.set(sx, Y4 + 21.6, pz);
      citadelGroup.add(colPed, colShaft, colCap, colOrb);
    }
  }

  // 3H. AIR MANCUR EMAS (Twin Ornate Multi-Tier Golden Royal Fountains at (±58, 75, -978))
  for (const sx of [-58, 58]) {
    const fg = new THREE.Group();
    fg.position.set(sx, Y4, -978);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 11.2, 1.9, 20), royalGoldMat);
    rim.position.y = 0.95;
    rim.castShadow = true;
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(9.2, 9.2, 0.35, 20),
      makeStdMat('#38BDF8', 0.1, 0.25, { emissive: '#0EA5E9', emissiveIntensity: 0.45 }),
    );
    pool.position.y = 1.85;
    const stem1 = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.8, 5.2, 14), marbleMat);
    stem1.position.y = 4.2;
    const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 2.8, 1.2, 18), royalGoldMat);
    bowl1.position.y = 6.8;
    const stem2 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, 4.0, 12), marbleMat);
    stem2.position.y = 9.0;
    const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 1.4, 0.9, 16), royalGoldMat);
    bowl2.position.y = 11.1;
    const crownOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), brightGoldGlowMat);
    crownOrb.position.y = 13.0;

    const spray = new THREE.Group();
    spray.position.y = 13.8;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), brightGoldGlowMat);
      drop.position.set(Math.cos(a) * 2.1, k % 2 === 0 ? 0.6 : -0.4, Math.sin(a) * 2.1);
      spray.add(drop);
    }
    goldenFountainSprays.push(spray);
    fg.add(rim, pool, stem1, bowl1, stem2, bowl2, crownOrb, spray);
    citadelGroup.add(fg);
  }

  // 3I. KOMPLEKS ISTANA EMAS-PUTIH MEGAH (Monumental Royal Palace at (0, 75, -1104))
  const palaceGroup = new THREE.Group();
  palaceGroup.position.set(0, Y4, -1104);

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(74, 34, 38), marbleMat);
  mainHall.position.y = 17;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  const goldCornice = new THREE.Mesh(new THREE.BoxGeometry(78, 2.8, 41), royalGoldMat);
  goldCornice.position.y = 35.0;
  palaceGroup.add(mainHall, goldCornice);

  // Grand Glowing Golden Palace Portal
  const portal = new THREE.Mesh(
    new THREE.BoxGeometry(17.5, 22, 1.5),
    makeStdMat('#FEF08A', 0.16, 0.25, { emissive: '#F59E0B', emissiveIntensity: 0.72 }),
  );
  portal.position.set(0, 11, 19.2);
  palaceGroup.add(portal);

  // Classical Palace Facade Columns
  for (const cx of [-30, -20, -11.5, 11.5, 20, 30]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.95, 33, 12), marbleCoolMat);
    col.position.set(cx, 16.5, 20.6);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.8, 4.5), royalGoldMat);
    cap.position.set(cx, 33.4, 20.6);
    palaceGroup.add(col, cap);
  }

  // Colossal Central Golden Dome + Spire (reaches Y ≈ 162 — gloriously visible from Spawn Valley!)
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 21.0, 10.5, 20), marbleMat);
  domeDrum.position.y = 41.2;
  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(19.2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    royalGoldMat,
  );
  mainDome.position.y = 46.0;
  mainDome.castShadow = true;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 18.5, 10), brightGoldGlowMat);
  spire.position.y = 74.0;
  palaceGroup.add(domeDrum, mainDome, spire);

  // Twin Flanking Golden Wing Towers
  for (const sx of [-48, 48]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.6, 44, 14), marbleMat);
    tower.position.set(sx, 22, 4);
    tower.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(10.2, 18, 10), royalGoldMat);
    cap.position.set(sx, 53, 4);
    cap.castShadow = true;
    palaceGroup.add(tower, cap);
  }

  // Giant Rotating Celestial Halo crowning the Citadel Summit high in the sky!
  const citadelCrownHalo = new THREE.Group();
  citadelCrownHalo.position.set(0, 72, 0);
  const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(28, 1.25, 12, 42), brightGoldGlowMat);
  outerHalo.rotation.x = Math.PI / 2.25;
  citadelCrownHalo.add(outerHalo);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), brightGoldGlowMat);
    star.position.set(Math.cos(a) * 28, Math.sin(a) * 4.2, Math.sin(a) * 28);
    citadelCrownHalo.add(star);
  }
  palaceGroup.add(citadelCrownHalo);

  // Single grand distant sky-crown banner visible cleanly high above the clouds from Spawn Valley
  const citadelTitleTag = createNameplateSprite(
    'PRO GOLDEN CITADEL',
    '#FEF08A',
    'rgba(120, 53, 15, 0.94)',
    4.2,
    { kind: 'landmark', showRadius: 1550, screenSize: 0.036 },
  );
  citadelTitleTag.position.set(0, 96, 8);
  palaceGroup.add(citadelTitleTag);

  citadelGroup.add(palaceGroup);
  group.add(citadelGroup);

  // =========================================================================
  // 4. THREE TRANSLUCENT RANK FORCEFIELD ENERGY GATES (WITH DISTANCE SIGN FADE)
  // =========================================================================
  for (const def of RANK_FORCEFIELD_GATES) {
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, def.baseY, def.gateWz);

    const pylonMat =
      def.id === 'pro_gate'
        ? marbleMat
        : def.id === 'adventurer_gate'
          ? techWhiteMat
          : cliffStoneMat;
    const accentMat = makeStdMat(def.colorHex, 0.2, 0.65, {
      emissive: def.emissiveHex,
      emissiveIntensity: 0.85,
    });

    const gateHeight = 20.5;
    const archSpan = def.archHalfWidth * 2;
    const fullSpan = def.halfWidth * 2;

    const beaconOrbs: THREE.Mesh[] = [];
    for (const sx of [-def.archHalfWidth, def.archHalfWidth]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.8, gateHeight + 2.4, 3.8), pylonMat);
      pylon.position.set(sx, (gateHeight + 2.4) / 2, 0);
      pylon.castShadow = true;

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.9, gateHeight + 0.6, 4.1), accentMat);
      strip.position.set(sx, gateHeight / 2, 0);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), accentMat);
      orb.position.set(sx, gateHeight + 4.2, 0);
      beaconOrbs.push(orb);

      gateGroup.add(pylon, strip, orb);
    }

    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 7.2, 2.6, 4.2), pylonMat);
    archBeam.position.set(0, gateHeight + 1.5, 0);
    archBeam.castShadow = true;
    const archNeon = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 5.2, 0.72, 4.5), accentMat);
    archNeon.position.set(0, gateHeight + 0.3, 0);
    gateGroup.add(archBeam, archNeon);

    for (const sx of [-def.halfWidth, def.halfWidth]) {
      const edgePost = new THREE.Mesh(new THREE.BoxGeometry(2.6, gateHeight - 2.0, 2.6), pylonMat);
      edgePost.position.set(sx, (gateHeight - 2.0) / 2, 0);
      const edgeCap = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 8), accentMat);
      edgeCap.position.set(sx, gateHeight - 1.0, 0);
      gateGroup.add(edgePost, edgeCap);
    }

    const energyTex = createForcefieldEnergyTexture(def.colorHex, def.borderHex, maxAnisotropy);
    const barrierMat = new THREE.MeshBasicMaterial({
      map: energyTex,
      color: def.colorHex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const energyWall = new THREE.Mesh(new THREE.PlaneGeometry(fullSpan, gateHeight), barrierMat);
    energyWall.position.set(0, gateHeight / 2, 0);
    energyWall.renderOrder = 3;
    gateGroup.add(energyWall);

    const floorStrip = new THREE.Mesh(new THREE.BoxGeometry(archSpan, 0.35, 2.1), accentMat);
    floorStrip.position.set(0, 0.2, 0);
    gateGroup.add(floorStrip);

    const reqLine = `SYARAT: ${def.requiredMissions} MISI · RANK ${def.rankName}`;
    const lockedSignTex = createGateHoloSignTexture(
      def.zoneName,
      reqLine,
      def.colorHex,
      'GERBANG ENERGI TERKUNCI',
      'rgba(180, 83, 9, 0.92)',
      maxAnisotropy,
    );
    const unlockedSignTex = createGateHoloSignTexture(
      def.zoneName,
      reqLine,
      def.colorHex,
      'GERBANG TERBUKA · BEBAS LEWAT',
      'rgba(5, 150, 105, 0.92)',
      maxAnisotropy,
    );

    const signMat = new THREE.MeshBasicMaterial({
      map: lockedSignTex,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    const holoSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 8.6), signMat);
    holoSignMesh.position.set(0, gateHeight + 8.2, 0);
    holoSignMesh.renderOrder = 4;
    gateGroup.add(holoSignMesh);

    group.add(gateGroup);
    gates.push({
      def,
      barrierMat,
      energyTex,
      signMat,
      holoSignMesh,
      lockedSignTex,
      unlockedSignTex,
      isUnlockedVisual: false,
      beaconOrbs,
    });
  }

  return {
    group,
    gates,
    hotAirBalloons,
    explorerWindmillBlades,
    lighthouseBeam,
    campfireFlame,
    techGlobe,
    techRings,
    citadelCrownHalo,
    citadelCloudDeck,
    goldenFountainSprays,
    honorFlames,
  };
}

/**
 * Animates all 4-tier landmarks, gates, windmill, lighthouse beam, rotating globe,
 * golden fountains, cloud deck, and proximity-faded gate signboards (zero GC allocations).
 */
export function updateUnifiedTieredWorld(
  bundle: UnifiedTieredWorldBundle,
  timeSec: number,
  dt: number,
  completedMainMissions: number,
  playerWz = 0,
): void {
  // 1. Scroll & pulse all 3 Forcefield Gates + distance-fade signboards so upper gates NEVER overlap from below!
  for (let i = 0; i < bundle.gates.length; i++) {
    const g = bundle.gates[i];
    const unlocked = completedMainMissions >= g.def.requiredMissions;

    g.energyTex.offset.y = (timeSec * (unlocked ? 0.22 : 0.42)) % 1;
    g.energyTex.offset.x = Math.sin(timeSec * 0.6 + i) * 0.08;

    g.barrierMat.opacity = unlocked
      ? 0.14 + Math.sin(timeSec * 2.4 + i) * 0.04
      : 0.48 + Math.sin(timeSec * 3.8 + i) * 0.1;

    if (g.isUnlockedVisual !== unlocked) {
      g.isUnlockedVisual = unlocked;
      g.signMat.map = unlocked ? g.unlockedSignTex : g.lockedSignTex;
      g.signMat.needsUpdate = true;
    }

    // Distance-fade gate signboard cleanly so lower-tier players only see the next gate ahead
    const distZ = Math.abs(playerWz - g.def.gateWz);
    const signAlpha =
      distZ <= 215 ? 1.0 : distZ >= 295 ? 0.0 : 1.0 - (distZ - 215) / 80;
    g.signMat.opacity = signAlpha;
    g.holoSignMesh.visible = signAlpha > 0.02;

    for (let j = 0; j < g.beaconOrbs.length; j++) {
      g.beaconOrbs[j].rotation.y = timeSec * 1.8 + i + j;
    }
  }

  // 2. Explorer Ridge animations: Windmill blades, Lighthouse rotating beam, Campfire flicker, Balloons
  if (bundle.explorerWindmillBlades) {
    bundle.explorerWindmillBlades.rotation.z -= dt * 1.05;
  }
  if (bundle.lighthouseBeam) {
    bundle.lighthouseBeam.rotation.y = timeSec * 0.75;
  }
  if (bundle.campfireFlame) {
    const flick = 0.88 + Math.sin(timeSec * 14) * 0.18;
    bundle.campfireFlame.scale.set(1, flick, 1);
  }
  for (let i = 0; i < bundle.hotAirBalloons.length; i++) {
    const b = bundle.hotAirBalloons[i];
    b.group.position.y = b.baseY + Math.sin(timeSec * 0.9 + b.phase) * 2.4;
    b.group.rotation.y = Math.sin(timeSec * 0.45 + b.phase) * 0.25;
  }

  // 3. Adventurer Tech Plaza animations: Rotating Globe Monument & Energy Pillar rings
  if (bundle.techGlobe) {
    bundle.techGlobe.rotation.y = timeSec * 0.55;
  }
  for (let i = 0; i < bundle.techRings.length; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    bundle.techRings[i].rotation.y = timeSec * 1.25 * dir;
    bundle.techRings[i].rotation.z = Math.sin(timeSec * 1.4 + i) * 0.22;
  }

  // 4. PRO Golden Citadel animations: Celestial Halo, Cloud Deck drift, Golden Fountains, Honor Flames
  if (bundle.citadelCrownHalo) {
    bundle.citadelCrownHalo.rotation.y = timeSec * 0.48;
    bundle.citadelCrownHalo.position.y = 72 + Math.sin(timeSec * 1.5) * 1.2;
  }
  if (bundle.citadelCloudDeck) {
    bundle.citadelCloudDeck.rotation.y = Math.sin(timeSec * 0.08) * 0.08;
  }
  for (let i = 0; i < bundle.goldenFountainSprays.length; i++) {
    bundle.goldenFountainSprays[i].rotation.y = timeSec * (i % 2 === 0 ? 1.8 : -1.8);
    bundle.goldenFountainSprays[i].position.y = 13.8 + Math.sin(timeSec * 5.2 + i) * 0.4;
  }
  for (let i = 0; i < bundle.honorFlames.length; i++) {
    const f = bundle.honorFlames[i];
    f.rotation.y = timeSec * 2.6 + i;
    f.scale.setScalar(0.92 + Math.sin(timeSec * 7.5 + i * 2) * 0.15);
  }
}
