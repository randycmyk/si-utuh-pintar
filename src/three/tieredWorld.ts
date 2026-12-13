import * as THREE from 'three';
import { RANKS, WORLD_H, WORLD_W, WorldRegionId } from '../types/game';
import { createNameplateSprite } from './textures';

/**
 * Unified 4-Tier Open-World Layout & Translucent Rank Forcefield Gate System (3x Grand Scale)
 *
 * All 4 Rank Zones exist simultaneously in ONE continuous terraced 3D world
 * extending northward (-Z) from Spawn Valley so lower-rank players can look up
 * and immediately see Explorer Ridge, Adventurer Tech Plaza, and the towering
 * PRO Golden Citadel (with its Honor Balcony facing Spawn Valley!).
 *
 * Coordinate relation (TIER_WORLD_SCALE = 0.15 = 3x base scale):
 *   wx = (gx - 1600) * 0.15
 *   wz = (gy - 1600) * 0.15
 */
export const TIER_SCALE = 3.0;
export const TIER_WORLD_SCALE = 0.05 * TIER_SCALE;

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

const LOCAL_TIER_ELEVATIONS = {
  spawnValley: 0,
  explorerRidge: 6.0,
  adventurerPlaza: 13.0,
  proCitadel: 20.5,
} as const;

export const RANK_FORCEFIELD_GATES: readonly RankForcefieldGateDef[] = [
  {
    id: 'explorer_gate',
    regionId: 'emerald_river',
    zoneName: 'Explorer Ridge',
    rankName: 'EXPLORER',
    requiredMissions: 25,
    gateWz: -54 * TIER_SCALE,
    gateGy: Math.round((-54 * TIER_SCALE) / TIER_WORLD_SCALE + WORLD_H / 2), // 520
    baseY: LOCAL_TIER_ELEVATIONS.spawnValley * TIER_SCALE,
    halfWidth: 34 * TIER_SCALE,
    archHalfWidth: 8.5 * TIER_SCALE,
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
    gateWz: -98 * TIER_SCALE,
    gateGy: Math.round((-98 * TIER_SCALE) / TIER_WORLD_SCALE + WORLD_H / 2), // -360
    baseY: LOCAL_TIER_ELEVATIONS.explorerRidge * TIER_SCALE,
    halfWidth: 34 * TIER_SCALE,
    archHalfWidth: 8.5 * TIER_SCALE,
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
    gateWz: -142 * TIER_SCALE,
    gateGy: Math.round((-142 * TIER_SCALE) / TIER_WORLD_SCALE + WORLD_H / 2), // -1240
    baseY: LOCAL_TIER_ELEVATIONS.adventurerPlaza * TIER_SCALE,
    halfWidth: 31 * TIER_SCALE,
    archHalfWidth: 9.0 * TIER_SCALE,
    colorHex: '#FACC15',
    emissiveHex: '#F59E0B',
    borderHex: '#FEF08A',
  },
] as const;

export const TIER_ELEVATIONS = {
  spawnValley: LOCAL_TIER_ELEVATIONS.spawnValley * TIER_SCALE,
  explorerRidge: LOCAL_TIER_ELEVATIONS.explorerRidge * TIER_SCALE,
  adventurerPlaza: LOCAL_TIER_ELEVATIONS.adventurerPlaza * TIER_SCALE,
  proCitadel: LOCAL_TIER_ELEVATIONS.proCitadel * TIER_SCALE,
} as const;

export const UNIFIED_MIN_WZ = -188 * TIER_SCALE;
export const UNIFIED_MAX_WZ = 84 * TIER_SCALE;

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
  const lwz = wz / TIER_SCALE;
  if (lwz <= -142) return 'sky_citadel';
  if (lwz <= -98) return 'metro_town';
  if (lwz <= -54) return 'emerald_river';
  return 'spawn_island';
}

/**
 * Checks whether a 3D point (wx, wz) lies on the walkable northern tiered zones
 * (Zona 2 Explorer Ridge, Zona 3 Adventurer Tech Plaza, Zona 4 PRO Golden Citadel)
 * or the Spawn Valley northern approach connector.
 */
export function isInsideNorthernTieredWalkable(wx: number, wz: number): boolean {
  const lwx = wx / TIER_SCALE;
  const lwz = wz / TIER_SCALE;
  const ax = Math.abs(lwx);

  // Connector avenue from Spawn Valley Town Square up to Gate 1
  if (lwz <= -44 && lwz > -54) {
    return ax <= 24;
  }

  // Zona 2: Explorer Ridge (lwz ∈ [-98, -54])
  if (lwz <= -54 && lwz > -68) {
    // Grand Wooden Arch Bridge ascending from Y=0 to Y=18.0
    return ax <= 7.2;
  }
  if (lwz <= -68 && lwz > -98) {
    // Explorer Ridge emerald plateau (exclude watchtower timber base)
    if (lwx >= 14.5 && lwx <= 21.5 && lwz >= -85.5 && lwz <= -78.5) return false;
    return ax <= 34.5;
  }

  // Zona 3: Adventurer Tech Plaza (lwz ∈ [-142, -98])
  if (lwz <= -98 && lwz > -110) {
    // Illuminated Cyber Ramp ascending from Y=18.0 to Y=39.0
    return ax <= 7.4;
  }
  if (lwz <= -110 && lwz > -142) {
    // Modern Tech Plaza (exclude 6 neon pillar bases)
    if (ax >= 12.6 && ax <= 16.4) {
      if (Math.abs(lwz + 118) < 1.9 || Math.abs(lwz + 128) < 1.9 || Math.abs(lwz + 136) < 1.9) {
        return false;
      }
    }
    return ax <= 30.5;
  }

  // Zona 4: PRO Golden Citadel (lwz ∈ [-185, -142])
  if (lwz <= -142 && lwz > -145.5) {
    // Gate 3 Arrival Terrace
    return ax <= 17.5;
  }
  if (lwz <= -145.5 && lwz > -156) {
    // Twin Grand Golden Ceremonial Ramps ascending Y=39.0 -> Y=61.5
    if (ax >= 10.0 && ax <= 17.0) return true;
    // Center-front Balkon Kehormatan (Honor Balcony) at Y=61.5
    if (lwz <= -147.8 && ax <= 8.2) return true;
    return false;
  }
  if (lwz <= -156 && lwz >= -184) {
    // PRO Summit Royal Courtyard; exclude rear palace sanctuary core
    if (lwz < -173 && ax < 13.5) return false;
    return ax <= 26.5;
  }

  return false;
}

/**
 * Returns the exact walkable elevation (Y) for points on the northern tiered zones (wz <= -162),
 * or null if the point belongs to Spawn Valley (handled by the organic island terrain).
 */
export function getNorthernTieredElevation(wx: number, wz: number): number | null {
  const lwx = wx / TIER_SCALE;
  const lwz = wz / TIER_SCALE;
  if (lwz > -54) return null;

  // Zona 2: Explorer Ridge
  if (lwz > -68) {
    const t = (-54 - lwz) / 14;
    const archLift = Math.sin(clamp01(t) * Math.PI) * 0.45;
    return (
      (lerp(LOCAL_TIER_ELEVATIONS.spawnValley, LOCAL_TIER_ELEVATIONS.explorerRidge, t) + archLift) *
      TIER_SCALE
    );
  }
  if (lwz > -98) {
    return TIER_ELEVATIONS.explorerRidge;
  }

  // Zona 3: Adventurer Tech Plaza
  if (lwz > -110) {
    const t = (-98 - lwz) / 12;
    return lerp(TIER_ELEVATIONS.explorerRidge, TIER_ELEVATIONS.adventurerPlaza, t);
  }
  if (lwz > -142) {
    return TIER_ELEVATIONS.adventurerPlaza;
  }

  // Zona 4: PRO Golden Citadel
  if (lwz > -145.5) {
    return TIER_ELEVATIONS.adventurerPlaza;
  }
  if (lwz > -156) {
    const ax = Math.abs(lwx);
    // Central Honor Balcony sits at full summit elevation
    if (ax <= 9.2 && lwz <= -147.0) {
      return TIER_ELEVATIONS.proCitadel;
    }
    // Twin side Golden Ramps rise smoothly from Adventurer Plaza to PRO Citadel
    const t = (-145.5 - lwz) / 10.5;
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
  // Moving southward (down to lower tiers) is ALWAYS unrestricted!
  if (nextGy >= currGy) return null;

  const safeCompleted =
    typeof completedMainMissions === 'number' && Number.isFinite(completedMainMissions)
      ? Math.max(0, Math.floor(completedMainMissions))
      : 0;

  for (let i = 0; i < RANK_FORCEFIELD_GATES.length; i++) {
    const gate = RANK_FORCEFIELD_GATES[i];
    const barrierGy = gate.gateGy + 10;
    if (safeCompleted < gate.requiredMissions && currGy >= barrierGy - 6 && nextGy < barrierGy) {
      return {
        gate,
        remainingMissions: Math.max(1, gate.requiredMissions - safeCompleted),
      };
    }
  }
  return null;
}

/**
 * Ensures a player moving north along a lower tier can never clip past a locked gate
 * even during diagonal movement or fast vehicles.
 */
export function getLockedGateMinGy(completedMainMissions: number): number | null {
  const safeCompleted =
    typeof completedMainMissions === 'number' && Number.isFinite(completedMainMissions)
      ? Math.max(0, Math.floor(completedMainMissions))
      : 0;
  for (let i = 0; i < RANK_FORCEFIELD_GATES.length; i++) {
    const gate = RANK_FORCEFIELD_GATES[i];
    if (safeCompleted < gate.requiredMissions) {
      return gate.gateGy + 10;
    }
  }
  return null;
}

/* ==================== PROCEDURAL FORCEFIELD & SIGN TEXTURES ==================== */

function makeStdMat(
  color: string | number,
  roughness = 0.65,
  metalness = 0.08,
  extras?: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras });
}

function createForcefieldEnergyTexture(
  colorHex: string,
  borderHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);

  // Soft translucent luminous base fill
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, `${colorHex}55`);
  grad.addColorStop(0.5, `${colorHex}26`);
  grad.addColorStop(1, `${colorHex}66`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle futuristic hexagonal / diamond forcefield grid lines
  ctx.strokeStyle = `${borderHex}AA`;
  ctx.lineWidth = 2;
  const step = 32;
  for (let y = -256; y <= 512; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(256, y);
    ctx.lineTo(0, y + 128);
    ctx.stroke();
  }

  // Horizontal pulsing energy scanlines
  ctx.fillStyle = `${borderHex}66`;
  for (let y = 0; y < 256; y += 16) {
    ctx.fillRect(0, y, 256, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.5);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createGateHoloSignTexture(
  zoneTitle: string,
  requirementText: string,
  accentHex: string,
  statusText: string,
  statusBg: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  // Translucent dark holo panel
  ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 748, 172, 24);
  ctx.fill();

  // Glowing holographic border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(10, 10, 748, 172, 24);
  ctx.stroke();

  // Status pill top-center
  ctx.fillStyle = statusBg;
  ctx.beginPath();
  ctx.roundRect(234, 22, 300, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 20px "Fredoka", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(statusText, 384, 39);

  // Main Zone Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Fredoka", Arial, sans-serif';
  ctx.fillText(zoneTitle.toUpperCase(), 384, 96);

  // Rank Requirement subtitle
  ctx.fillStyle = accentHex;
  ctx.font = '700 26px "Fredoka", Arial, sans-serif';
  ctx.fillText(requirementText, 384, 148);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/* ==================== 3D TIERED WORLD + FORCEFIELD GATES BUILDER ==================== */

export interface GateVisualRuntime {
  def: RankForcefieldGateDef;
  barrierMat: THREE.MeshBasicMaterial;
  energyTex: THREE.CanvasTexture;
  signMat: THREE.MeshBasicMaterial;
  lockedSignTex: THREE.CanvasTexture;
  unlockedSignTex: THREE.CanvasTexture;
  isUnlockedVisual: boolean;
  beaconOrbs: THREE.Mesh[];
}

export interface UnifiedTieredWorldBundle {
  group: THREE.Group;
  gates: GateVisualRuntime[];
  hotAirBalloons: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  techRings: THREE.Group[];
  citadelCrownHalo: THREE.Group;
  honorFlames: THREE.Mesh[];
}

/**
 * Builds the entire 3 upper terraced zones (Explorer Ridge, Adventurer Tech Plaza,
 * PRO Golden Citadel + Honor Balcony) AND all 3 Translucent Rank Forcefield Energy Gates
 * seamlessly joined to Spawn Valley in ONE continuous open 3D world.
 */
export function buildUnifiedTieredWorld(maxAnisotropy: number): UnifiedTieredWorldBundle {
  const group = new THREE.Group();
  const gates: GateVisualRuntime[] = [];
  const hotAirBalloons: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const techRings: THREE.Group[] = [];
  const honorFlames: THREE.Mesh[] = [];

  // Shared PBR Materials
  const cliffStoneMat = makeStdMat('#64748B', 0.88, 0.04);
  const darkSlateMat = makeStdMat('#334155', 0.78, 0.14);
  const emeraldGrassMat = makeStdMat('#16A34A', 0.84, 0.02);
  const darkPineMat = makeStdMat('#15803D', 0.78, 0.02);
  const brightPineMat = makeStdMat('#22C55E', 0.74, 0.02);
  const woodBeamMat = makeStdMat('#78350F', 0.82, 0.04);
  const woodPlankMat = makeStdMat('#B45309', 0.75, 0.04);
  const ropeMat = makeStdMat('#D97706', 0.85, 0.02);
  const techWhiteMat = makeStdMat('#F1F5F9', 0.28, 0.25);
  const techFloorMat = makeStdMat('#1E293B', 0.42, 0.35);
  const techCyanGlowMat = makeStdMat('#38BDF8', 0.14, 0.28, {
    emissive: '#06B6D4',
    emissiveIntensity: 1.1,
  });
  const techGlassMat = makeStdMat('#BAE6FD', 0.12, 0.2, {
    emissive: '#0EA5E9',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.68,
  });
  const marbleMat = makeStdMat('#FFFBEB', 0.28, 0.14);
  const marbleCoolMat = makeStdMat('#F8FAFC', 0.32, 0.18);
  const royalGoldMat = makeStdMat('#FACC15', 0.18, 0.88, {
    emissive: '#D97706',
    emissiveIntensity: 0.28,
  });
  const brightGoldGlowMat = makeStdMat('#FEF08A', 0.14, 0.82, {
    emissive: '#FACC15',
    emissiveIntensity: 0.95,
  });
  const royalCarpetMat = makeStdMat('#DC2626', 0.74, 0.04);
  const lanternWarmMat = makeStdMat('#FEF08A', 0.18, 0.1, {
    emissive: '#F59E0B',
    emissiveIntensity: 1.0,
  });

  // =========================================================================
  // 0. SPAWN VALLEY NORTH CEREMONIAL AVENUE -> GATE 1 (wz = -40..-54, Y = 0)
  // =========================================================================
  const northAvenue = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 0.14, 16),
    makeStdMat('#CBD5E1', 0.72, 0.05),
  );
  northAvenue.position.set(0, 0.05, -46.5);
  northAvenue.receiveShadow = true;
  group.add(northAvenue);

  for (const sx of [-7.9, 7.9]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 15.6), makeStdMat('#94A3B8', 0.78));
    curb.position.set(sx, 0.13, -46.5);
    group.add(curb);
  }

  // =========================================================================
  // 1. ZONA 2: EXPLORER RIDGE (wz = -54..-98, Y = 0 -> 6.0)
  // =========================================================================
  const ridgeGroup = new THREE.Group();

  // Grand Wooden Arch / Suspension Bridge ascending from wz=-54 (Y=0) to wz=-68 (Y=6.0)
  const bridgeSteps = 16;
  for (let i = 0; i < bridgeSteps; i++) {
    const t0 = i / bridgeSteps;
    const t1 = (i + 1) / bridgeSteps;
    const tm = (t0 + t1) * 0.5;
    const wz = -54 - tm * 14;
    const archLift = Math.sin(tm * Math.PI) * 0.45;
    const wy = lerp(0, LOCAL_TIER_ELEVATIONS.explorerRidge, tm) + archLift;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.36, 1.05), woodPlankMat);
    plank.position.set(0, wy - 0.18, wz);
    plank.rotation.x = 0.39;
    plank.castShadow = true;
    plank.receiveShadow = true;
    ridgeGroup.add(plank);

    // Bridge side railing posts every 2 planks
    if (i % 2 === 0 || i === bridgeSteps - 1) {
      for (const sx of [-7.2, 7.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.65, 0.32), woodBeamMat);
        post.position.set(sx, wy + 0.72, wz);
        post.castShadow = true;
        ridgeGroup.add(post);

        if (i === 0 || i === 8 || i === bridgeSteps - 1) {
          const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), lanternWarmMat);
          lantern.position.set(sx, wy + 1.68, wz);
          ridgeGroup.add(lantern);
        }
      }
    }
  }
  // Wooden suspension arch towers + cables flanking the bridge
  for (const sx of [-7.3, 7.3]) {
    const midTower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 10.2, 0.62), woodBeamMat);
    midTower.position.set(sx, 3.8, -61);
    midTower.castShadow = true;
    ridgeGroup.add(midTower);

    // Sweeping timber arch beam under bridge
    const supportPillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.2, 0.85), woodBeamMat);
    supportPillar.position.set(sx * 0.72, 2.2, -64.5);
    ridgeGroup.add(supportPillar);

    // Angled wooden handrail beam
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 15.6), ropeMat);
    rail.position.set(sx, 4.15, -61);
    rail.rotation.x = 0.41;
    ridgeGroup.add(rail);
  }
  const bridgeBanner = createNameplateSprite(
    'GRAND EXPLORER BRIDGE',
    '#A7F3D0',
    'rgba(6, 78, 59, 0.9)',
    2.4,
    { kind: 'landmark', showRadius: 72 },
  );
  bridgeBanner.position.set(0, 8.6, -61);
  ridgeGroup.add(bridgeBanner);

  // Explorer Ridge Lush Highland Plateau (wx ∈ [-38, +38], wz ∈ [-98, -68], top at Y = 6.0)
  const ridgeBaseCliff = new THREE.Mesh(new THREE.BoxGeometry(76, 7.2, 32), cliffStoneMat);
  ridgeBaseCliff.position.set(0, 2.2, -83);
  ridgeBaseCliff.receiveShadow = true;
  const ridgeGrassTop = new THREE.Mesh(new THREE.BoxGeometry(77, 0.6, 32.6), emeraldGrassMat);
  ridgeGrassTop.position.set(0, 5.7, -83);
  ridgeGrassTop.receiveShadow = true;
  ridgeGroup.add(ridgeBaseCliff, ridgeGrassTop);

  // Scenic stone & timber trail through Explorer Ridge leading to Gate 2
  const ridgeTrail = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 0.14, 31.2),
    makeStdMat('#D6D3D1', 0.82),
  );
  ridgeTrail.position.set(0, 6.04, -83);
  ridgeTrail.receiveShadow = true;
  ridgeGroup.add(ridgeTrail);

  // Protective wooden cliffside railings along South edge of Explorer Ridge (leaving bridge opening clear)
  for (const seg of [
    { x: -22.5, w: 29 },
    { x: 22.5, w: 29 },
  ]) {
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.2, 0.22), woodBeamMat);
    railBar.position.set(seg.x, 7.05, -67.3);
    ridgeGroup.add(railBar);
    for (let rx = seg.x - seg.w / 2 + 1.5; rx <= seg.x + seg.w / 2 - 1.5; rx += 5.5) {
      const rp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.24), woodBeamMat);
      rp.position.set(rx, 6.6, -67.3);
      ridgeGroup.add(rp);
    }
  }

  // Tall Timber Lookout Watchtower (Menara Pandang) at wx=+18, wz=-82, Y=6.0
  const watchtower = new THREE.Group();
  watchtower.position.set(18, 6.0, -82);
  for (const px of [-2.4, 2.4]) {
    for (const pz of [-2.4, 2.4]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.52, 11.2, 0.52), woodBeamMat);
      leg.position.set(px, 5.6, pz);
      leg.castShadow = true;
      watchtower.add(leg);
    }
  }
  const deckMid = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.35, 6.2), woodPlankMat);
  deckMid.position.y = 5.4;
  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 7.2), woodPlankMat);
  deckTop.position.y = 10.8;
  deckTop.castShadow = true;
  const towerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(5.6, 3.6, 4),
    makeStdMat('#059669', 0.62, 0.08),
  );
  towerRoof.position.y = 15.2;
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.castShadow = true;
  for (const px of [-2.9, 2.9]) {
    for (const pz of [-2.9, 2.9]) {
      const upperPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.0, 0.32), woodBeamMat);
      upperPost.position.set(px, 12.3, pz);
      watchtower.add(upperPost);
    }
  }
  const towerFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 6), woodBeamMat);
  towerFlagPole.position.set(0, 17.8, 0);
  const towerFlag = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.0, 0.08),
    makeStdMat('#FACC15', 0.45, 0.15, { emissive: '#D97706', emissiveIntensity: 0.25 }),
  );
  towerFlag.position.set(1.1, 18.5, 0);
  const towerSign = createNameplateSprite(
    'MENARA PANDANG · EXPLORER',
    '#FEF08A',
    'rgba(6, 78, 59, 0.92)',
    2.4,
    { kind: 'landmark', showRadius: 110 },
  );
  towerSign.position.set(0, 19.9, 0);
  watchtower.add(deckMid, deckTop, towerRoof, towerFlagPole, towerFlag, towerSign);
  ridgeGroup.add(watchtower);

  // Highland Pines & Explorer Campsite on the West Side of Explorer Ridge
  const pineCoords: Array<[number, number, number]> = [
    [-26, -74, 1.15],
    [-31, -82, 1.3],
    [-22, -88, 1.0],
    [-14, -76, 0.95],
    [-29, -92, 1.2],
    [28, -74, 1.1],
    [30, -90, 1.25],
    [13, -91, 1.0],
  ];
  for (const [px, pz, sc] of pineCoords) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * sc, 0.5 * sc, 3.2 * sc, 6), woodBeamMat);
    trunk.position.set(px, 6.0 + 1.6 * sc, pz);
    trunk.castShadow = true;
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(2.4 * sc, 3.4 * sc, 7), darkPineMat);
    cone1.position.set(px, 6.0 + 4.0 * sc, pz);
    cone1.castShadow = true;
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.75 * sc, 2.8 * sc, 7), brightPineMat);
    cone2.position.set(px, 6.0 + 6.0 * sc, pz);
    ridgeGroup.add(trunk, cone1, cone2);
  }

  // 3 Colorful Floating Hot-Air Balloons (Balon Udara) towering visibly over Explorer Ridge!
  const balloonSpecs: Array<{
    x: number;
    y: number;
    z: number;
    scale: number;
    primary: string;
    stripe: string;
    phase: number;
  }> = [
    { x: -24, y: 21.5, z: -80, scale: 1.25, primary: '#EF4444', stripe: '#FACC15', phase: 0.4 },
    { x: 25, y: 24.0, z: -72, scale: 1.1, primary: '#0EA5E9', stripe: '#F8FAFC', phase: 2.1 },
    { x: -12, y: 26.5, z: -92, scale: 1.0, primary: '#10B981', stripe: '#FDE047', phase: 4.0 },
  ];
  for (const bSpec of balloonSpecs) {
    const bg = new THREE.Group();
    bg.position.set(bSpec.x, bSpec.y, bSpec.z);
    bg.scale.setScalar(bSpec.scale);

    const envelope = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 16, 14),
      makeStdMat(bSpec.primary, 0.55, 0.05),
    );
    envelope.scale.set(1, 1.18, 1);
    envelope.position.y = 3.2;
    envelope.castShadow = true;

    const bellyBand = new THREE.Mesh(
      new THREE.TorusGeometry(3.38, 0.45, 8, 20),
      makeStdMat(bSpec.stripe, 0.48, 0.08),
    );
    bellyBand.rotation.x = Math.PI / 2;
    bellyBand.position.y = 3.3;

    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 0.9, 1.3, 12),
      makeStdMat(bSpec.stripe, 0.55),
    );
    skirt.position.y = -0.3;

    const burnerGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      makeStdMat('#FB923C', 0.2, 0.1, { emissive: '#F97316', emissiveIntensity: 1.3 }),
    );
    burnerGlow.position.y = -1.1;

    const basket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), woodPlankMat);
    basket.position.y = -2.4;

    for (const rx of [-0.55, 0.55]) {
      for (const rz of [-0.55, 0.55]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5), ropeMat);
        rope.position.set(rx, -1.35, rz);
        bg.add(rope);
      }
    }
    bg.add(envelope, bellyBand, skirt, burnerGlow, basket);
    ridgeGroup.add(bg);
    hotAirBalloons.push({ group: bg, baseY: bSpec.y, phase: bSpec.phase });
  }
  group.add(ridgeGroup);

  // =========================================================================
  // 2. ZONA 3: ADVENTURER TECH PLAZA (wz = -98..-142, Y = 6.0 -> 13.0)
  // =========================================================================
  const techGroup = new THREE.Group();

  // Illuminated Cyber Ramp ascending from wz=-98 (Y=6.0) to wz=-110 (Y=13.0)
  const techRampSteps = 14;
  for (let i = 0; i < techRampSteps; i++) {
    const tm = (i + 0.5) / techRampSteps;
    const wz = -98 - tm * 12;
    const wy = lerp(LOCAL_TIER_ELEVATIONS.explorerRidge, LOCAL_TIER_ELEVATIONS.adventurerPlaza, tm);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.42, 1.05), techFloorMat);
    tread.position.set(0, wy - 0.21, wz);
    tread.receiveShadow = true;
    techGroup.add(tread);

    if (i % 2 === 0) {
      const glowBar = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.08, 0.18), techCyanGlowMat);
      glowBar.position.set(0, wy + 0.02, wz);
      techGroup.add(glowBar);
    }
  }
  for (const sx of [-7.7, 7.7]) {
    const rampWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 13.9), techWhiteMat);
    rampWall.position.set(sx, 10.0, -104);
    rampWall.rotation.x = 0.53;
    const neonRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 14.0), techCyanGlowMat);
    neonRail.position.set(sx, 10.75, -104);
    neonRail.rotation.x = 0.53;
    techGroup.add(rampWall, neonRail);
  }

  // Adventurer Tech Plaza Platform (wx ∈ [-34, +34], wz ∈ [-142, -110], top at Y = 13.0)
  const techCliff = new THREE.Mesh(new THREE.BoxGeometry(68, 14.0, 34), darkSlateMat);
  techCliff.position.set(0, 5.7, -126);
  techCliff.receiveShadow = true;
  const techDeck = new THREE.Mesh(new THREE.BoxGeometry(69, 0.65, 34.4), techFloorMat);
  techDeck.position.set(0, 12.68, -126);
  techDeck.receiveShadow = true;
  const techAvenue = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 33.4), techWhiteMat);
  techAvenue.position.set(0, 13.05, -126);
  techAvenue.receiveShadow = true;
  techGroup.add(techCliff, techDeck, techAvenue);

  // Glowing Neon-Cyan Plaza Rim Trim along South overlook
  const southNeonEdge = new THREE.Mesh(new THREE.BoxGeometry(69.2, 0.32, 0.45), techCyanGlowMat);
  southNeonEdge.position.set(0, 12.95, -108.9);
  techGroup.add(southNeonEdge);

  // 6 Towering Neon-Cyan Energy Pillars (Pilar Neon Cyan) flanking the boulevard
  for (const pz of [-118, -128, -136]) {
    for (const sx of [-14.5, 14.5]) {
      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(sx, 13.0, pz);

      const basePedestal = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.1, 3.0), techWhiteMat);
      basePedestal.position.y = 0.55;
      basePedestal.castShadow = true;
      const coreShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 11.2, 8), techCyanGlowMat);
      coreShaft.position.y = 6.2;
      const outerCageA = new THREE.Mesh(new THREE.BoxGeometry(2.1, 9.6, 0.38), techWhiteMat);
      outerCageA.position.y = 5.8;
      outerCageA.castShadow = true;
      const outerCageB = new THREE.Mesh(new THREE.BoxGeometry(0.38, 9.6, 2.1), techWhiteMat);
      outerCageB.position.y = 5.8;
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 10, 20), techCyanGlowMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 11.8;

      pillarGroup.add(basePedestal, coreShaft, outerCageA, outerCageB, crownRing);
      techGroup.add(pillarGroup);
    }
  }

  // Futuristic Tech Gardens (Taman Teknologi) on East & West wings
  for (const side of [-1, 1]) {
    const gardenBase = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.2, 0.35, 16),
      makeStdMat('#0F766E', 0.45, 0.2),
    );
    gardenBase.position.set(side * 24, 13.18, -126);
    const gardenRim = new THREE.Mesh(new THREE.TorusGeometry(7.0, 0.18, 8, 28), techCyanGlowMat);
    gardenRim.rotation.x = Math.PI / 2;
    gardenRim.position.set(side * 24, 13.4, -126);
    techGroup.add(gardenBase, gardenRim);

    // Holographic Cyber Tree + Rotating Kinetic Tech Ring
    const cyberTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, 4.4, 8), techWhiteMat);
    cyberTrunk.position.set(side * 24, 15.4, -126);
    const holoCanopy = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 1), techGlassMat);
    holoCanopy.position.set(side * 24, 18.8, -126);
    techGroup.add(cyberTrunk, holoCanopy);

    const ringPivot = new THREE.Group();
    ringPivot.position.set(side * 24, 18.8, -126);
    const tRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 10, 28), techCyanGlowMat);
    tRing.rotation.x = Math.PI / 3;
    ringPivot.add(tRing);
    techGroup.add(ringPivot);
    techRings.push(ringPivot);
  }
  const techPlazaSign = createNameplateSprite(
    'ADVENTURER TECH PLAZA',
    '#67E8F9',
    'rgba(15, 23, 42, 0.92)',
    2.6,
    { kind: 'landmark', showRadius: 150 },
  );
  techPlazaSign.position.set(0, 22.8, -126);
  techGroup.add(techPlazaSign);
  group.add(techGroup);

  // =========================================================================
  // 3. ZONA 4: PRO GOLDEN CITADEL & HONOR BALCONY (wz = -142..-188, Y = 13 -> 20.5)
  // =========================================================================
  const citadelGroup = new THREE.Group();

  // Gate 3 Arrival Terrace (wz = -142..-145.5, Y = 13.0)
  const gate3Landing = new THREE.Mesh(new THREE.BoxGeometry(38, 0.55, 4.2), marbleMat);
  gate3Landing.position.set(0, 12.75, -143.8);
  gate3Landing.receiveShadow = true;
  citadelGroup.add(gate3Landing);

  // Twin Grand White-Marble & Gold Ceremonial Ramps (|wx| ∈ [10, 17], wz = -145.5 -> -156, Y = 13.0 -> 20.5)
  for (const side of [-1, 1]) {
    const rampSteps = 12;
    for (let i = 0; i < rampSteps; i++) {
      const tm = (i + 0.5) / rampSteps;
      const wz = -145.5 - tm * 10.5;
      const wy = lerp(LOCAL_TIER_ELEVATIONS.adventurerPlaza, LOCAL_TIER_ELEVATIONS.proCitadel, tm);
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.65, 1.08), marbleMat);
      stepMesh.position.set(side * 13.5, wy - 0.32, wz);
      stepMesh.receiveShadow = true;
      stepMesh.castShadow = true;
      const goldNose = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.1, 0.16), royalGoldMat);
      goldNose.position.set(side * 13.5, wy + 0.02, wz + 0.48);
      citadelGroup.add(stepMesh, goldNose);
    }
    // Outer golden handrail along each ramp
    const rampRail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 13.2), royalGoldMat);
    rampRail.position.set(side * 17.0, 17.5, -150.75);
    rampRail.rotation.x = 0.62;
    citadelGroup.add(rampRail);
  }

  // Citadel Mountain Summit Pedestal & Grand Courtyard (wx ∈ [-29, +29], wz ∈ [-188, -156], top at Y = 20.5)
  const summitCliff = new THREE.Mesh(new THREE.BoxGeometry(58, 21.0, 34), marbleCoolMat);
  summitCliff.position.set(0, 9.7, -172);
  summitCliff.receiveShadow = true;
  const summitDeck = new THREE.Mesh(new THREE.BoxGeometry(60, 0.72, 34.8), marbleMat);
  summitDeck.position.set(0, 20.14, -172);
  summitDeck.receiveShadow = true;
  const summitGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(60.6, 0.42, 35.4), royalGoldMat);
  summitGoldTrim.position.set(0, 19.75, -172);
  citadelGroup.add(summitCliff, summitDeck, summitGoldTrim);

  // ===== BALKON KEHORMATAN PRO (HONOR BALCONY) =====
  // Cantilevered straight south (wx ∈ [-9, +9], wz ∈ [-156, -147.2], Y = 20.5) facing Spawn Valley!
  const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.75, 9.2), marbleMat);
  balconyDeck.position.set(0, 20.13, -151.6);
  balconyDeck.castShadow = true;
  balconyDeck.receiveShadow = true;

  // Ornate gilded underside corbel supporting the Honor Balcony visibly from below
  const balconyCorbel = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 4.2, 6.2, 8), royalGoldMat);
  balconyCorbel.position.set(0, 16.7, -151.6);
  balconyCorbel.castShadow = true;

  // Royal Red-and-Gold Carpet stretching from Palace Gate out onto the Honor Balcony
  const royalCarpet = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 26.0), royalCarpetMat);
  royalCarpet.position.set(0, 20.54, -160.2);
  royalCarpet.receiveShadow = true;
  for (const sx of [-2.75, 2.75]) {
    const carpetTrim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 26.0), royalGoldMat);
    carpetTrim.position.set(sx, 20.54, -160.2);
    citadelGroup.add(carpetTrim);
  }

  // Golden Balustrades guarding South, West, and East edges of the Honor Balcony
  const frontBalustrade = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.24, 0.34), royalGoldMat);
  frontBalustrade.position.set(0, 21.65, -147.2);
  citadelGroup.add(balconyDeck, balconyCorbel, royalCarpet, frontBalustrade);

  for (let bx = -8.6; bx <= 8.6; bx += 2.15) {
    const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.15, 8), marbleMat);
    baluster.position.set(bx, 21.08, -147.2);
    citadelGroup.add(baluster);
  }
  for (const sx of [-8.8, 8.8]) {
    const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 8.8), royalGoldMat);
    sideBar.position.set(sx, 21.65, -151.6);
    citadelGroup.add(sideBar);

    // Corner Golden Beacon Braziers framing the Honor Balcony (gleaming visibly from Spawn Valley!)
    const brazierStand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.85, 8), royalGoldMat);
    brazierStand.position.set(sx, 21.42, -147.4);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), brightGoldGlowMat);
    flame.position.set(sx, 22.85, -147.4);
    citadelGroup.add(brazierStand, flame);
    honorFlames.push(flame);
  }

  const balconyTag = createNameplateSprite(
    'BALKON KEHORMATAN · PRO',
    '#FEF08A',
    'rgba(120, 53, 15, 0.92)',
    2.6,
    { kind: 'landmark', showRadius: 220 },
  );
  balconyTag.position.set(0, 23.6, -147.4);
  citadelGroup.add(balconyTag);

  // ===== MAJESTIC WHITE-AND-GOLD ROYAL PALACE (ISTANA EMAS-PUTIH MEGAH) =====
  const palaceGroup = new THREE.Group();
  palaceGroup.position.set(0, 20.5, -177);

  // Main Palatial Hall
  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(24, 11.5, 12), marbleMat);
  mainHall.position.y = 5.75;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  const goldCornice = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.95, 13.0), royalGoldMat);
  goldCornice.position.y = 11.75;
  palaceGroup.add(mainHall, goldCornice);

  // Grand Golden Portal Archway on front facade
  const palaceDoorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 7.2, 0.5),
    makeStdMat('#FEF08A', 0.18, 0.25, { emissive: '#F59E0B', emissiveIntensity: 0.68 }),
  );
  palaceDoorGlow.position.set(0, 3.6, 6.08);
  palaceGroup.add(palaceDoorGlow);

  // Classical White-and-Gold Front Colonnade (6 tall columns)
  for (const cx of [-9.5, -6.2, -3.5, 3.5, 6.2, 9.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 11.2, 10), marbleCoolMat);
    col.position.set(cx, 5.6, 6.6);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.5), royalGoldMat);
    cap.position.set(cx, 11.3, 6.6);
    palaceGroup.add(col, cap);
  }

  // Towering Central Golden Dome + Spire (reaches Y ≈ 42 in world space — visible from ALL of Spawn Valley!)
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.8, 3.2, 16), marbleMat);
  domeDrum.position.y = 13.6;
  const mainGoldDome = new THREE.Mesh(
    new THREE.SphereGeometry(6.2, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    royalGoldMat,
  );
  mainGoldDome.position.y = 15.0;
  mainGoldDome.castShadow = true;
  const centralSpire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.6, 8), brightGoldGlowMat);
  centralSpire.position.y = 23.6;
  palaceGroup.add(domeDrum, mainGoldDome, centralSpire);

  // Flanking Twin Golden Wing Towers
  for (const sx of [-15.2, 15.2]) {
    const wingTower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 14.5, 12), marbleMat);
    wingTower.position.set(sx, 7.25, 1.5);
    wingTower.castShadow = true;
    const wingCap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 5.4, 8), royalGoldMat);
    wingCap.position.set(sx, 17.2, 1.5);
    wingCap.castShadow = true;
    palaceGroup.add(wingTower, wingCap);
  }

  // Giant Rotating Golden Celestial Halo crowning the Citadel Summit
  const citadelCrownHalo = new THREE.Group();
  citadelCrownHalo.position.set(0, 21.5, 0);
  const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.42, 12, 36), brightGoldGlowMat);
  outerHalo.rotation.x = Math.PI / 2.25;
  citadelCrownHalo.add(outerHalo);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), brightGoldGlowMat);
    star.position.set(Math.cos(a) * 9.6, Math.sin(a) * 1.4, Math.sin(a) * 9.6);
    citadelCrownHalo.add(star);
  }
  palaceGroup.add(citadelCrownHalo);

  const citadelTitleTag = createNameplateSprite(
    'PRO GOLDEN CITADEL',
    '#FEF08A',
    'rgba(120, 53, 15, 0.94)',
    3.6,
    { kind: 'landmark', showRadius: 720, screenSize: 0.036 },
  );
  citadelTitleTag.position.set(0, 28.0, 4.0);
  palaceGroup.add(citadelTitleTag);

  citadelGroup.add(palaceGroup);
  group.add(citadelGroup);

  // =========================================================================
  // 4. THREE TRANSLUCENT RANK FORCEFIELD ENERGY GATES (BEBAS TURUN, TERKUNCI KE ATAS)
  // =========================================================================
  for (const def of RANK_FORCEFIELD_GATES) {
    const localBaseY = def.baseY / TIER_SCALE;
    const localGateWz = def.gateWz / TIER_SCALE;
    const localHalfWidth = def.halfWidth / TIER_SCALE;
    const localArchHalfWidth = def.archHalfWidth / TIER_SCALE;

    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, localBaseY, localGateWz);

    const pylonMat =
      def.id === 'pro_gate'
        ? marbleMat
        : def.id === 'adventurer_gate'
          ? techWhiteMat
          : woodBeamMat;
    const accentMat = makeStdMat(def.colorHex, 0.2, 0.65, {
      emissive: def.emissiveHex,
      emissiveIntensity: 0.85,
    });

    const gateHeight = 7.4;
    const archSpan = localArchHalfWidth * 2;
    const fullSpan = localHalfWidth * 2;

    // Central Gateway Archway Pylons + Top Beam
    const beaconOrbs: THREE.Mesh[] = [];
    for (const sx of [-localArchHalfWidth, localArchHalfWidth]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.35, gateHeight + 0.8, 1.35), pylonMat);
      pylon.position.set(sx, (gateHeight + 0.8) / 2, 0);
      pylon.castShadow = true;

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, gateHeight + 0.2, 1.46), accentMat);
      strip.position.set(sx, gateHeight / 2, 0);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), accentMat);
      orb.position.set(sx, gateHeight + 1.45, 0);
      beaconOrbs.push(orb);

      gateGroup.add(pylon, strip, orb);
    }

    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 2.4, 0.92, 1.5), pylonMat);
    archBeam.position.set(0, gateHeight + 0.5, 0);
    archBeam.castShadow = true;
    const archNeon = new THREE.Mesh(new THREE.BoxGeometry(archSpan + 1.8, 0.24, 1.62), accentMat);
    archNeon.position.set(0, gateHeight + 0.1, 0);
    gateGroup.add(archBeam, archNeon);

    // Outer perimeter emitter posts anchoring the full-width translucent forcefield wall
    for (const sx of [-localHalfWidth, localHalfWidth]) {
      const edgePost = new THREE.Mesh(new THREE.BoxGeometry(0.95, gateHeight - 0.8, 0.95), pylonMat);
      edgePost.position.set(sx, (gateHeight - 0.8) / 2, 0);
      const edgeCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), accentMat);
      edgeCap.position.set(sx, gateHeight - 0.4, 0);
      gateGroup.add(edgePost, edgeCap);
    }

    // Full-width Translucent Shimmering Energy Forcefield Wall
    const energyTex = createForcefieldEnergyTexture(def.colorHex, def.borderHex, maxAnisotropy);
    const barrierMat = new THREE.MeshBasicMaterial({
      map: energyTex,
      color: def.colorHex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const energyWall = new THREE.Mesh(new THREE.PlaneGeometry(fullSpan, gateHeight), barrierMat);
    energyWall.position.set(0, gateHeight / 2, 0);
    energyWall.renderOrder = 3;
    gateGroup.add(energyWall);

    // Glowing Energy Floor Threshold Strip
    const floorStrip = new THREE.Mesh(new THREE.BoxGeometry(archSpan, 0.12, 0.72), accentMat);
    floorStrip.position.set(0, 0.08, 0);
    gateGroup.add(floorStrip);

    // Floating Holographic Rank Signboard above the Gate Arch
    const reqLine = `SYARAT: ${def.requiredMissions} MISI · RANK ${def.rankName}`;
    const lockedSignTex = createGateHoloSignTexture(
      def.zoneName,
      reqLine,
      def.colorHex,
      `GERBANG ENERGI TERKUNCI`,
      'rgba(180, 83, 9, 0.92)',
      maxAnisotropy,
    );
    const unlockedSignTex = createGateHoloSignTexture(
      def.zoneName,
      reqLine,
      def.colorHex,
      `GERBANG TERBUKA · BEBAS LEWAT`,
      'rgba(5, 150, 105, 0.92)',
      maxAnisotropy,
    );

    const signMat = new THREE.MeshBasicMaterial({
      map: lockedSignTex,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const holoSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 2.9), signMat);
    holoSignMesh.position.set(0, gateHeight + 2.85, 0);
    holoSignMesh.renderOrder = 4;
    gateGroup.add(holoSignMesh);

    group.add(gateGroup);
    gates.push({
      def,
      barrierMat,
      energyTex,
      signMat,
      lockedSignTex,
      unlockedSignTex,
      isUnlockedVisual: false,
      beaconOrbs,
    });
  }

  // Uniform 3.0x monumental world expansion for all 3 northern tiers & gates
  group.scale.setScalar(TIER_SCALE);

  return {
    group,
    gates,
    hotAirBalloons,
    techRings,
    citadelCrownHalo,
    honorFlames,
  };
}

/**
 * Animates the translucent forcefield gates, floating hot-air balloons,
 * cyber tech rings, and PRO Golden Citadel crown halo every frame (zero GC allocations).
 */
export function updateUnifiedTieredWorld(
  bundle: UnifiedTieredWorldBundle,
  timeSec: number,
  dt: number,
  completedMainMissions: number,
): void {
  // 1. Scroll & pulse all 3 Translucent Rank Forcefield Gates
  for (let i = 0; i < bundle.gates.length; i++) {
    const g = bundle.gates[i];
    const unlocked = completedMainMissions >= g.def.requiredMissions;

    g.energyTex.offset.y = (timeSec * (unlocked ? 0.22 : 0.42)) % 1;
    g.energyTex.offset.x = Math.sin(timeSec * 0.6 + i) * 0.08;

    // Unlocked gates stay softly visible as shimmering pass-through veils;
    // Locked gates glow brighter so players immediately read the boundary!
    g.barrierMat.opacity = unlocked
      ? 0.16 + Math.sin(timeSec * 2.4 + i) * 0.04
      : 0.52 + Math.sin(timeSec * 3.8 + i) * 0.1;

    if (g.isUnlockedVisual !== unlocked) {
      g.isUnlockedVisual = unlocked;
      g.signMat.map = unlocked ? g.unlockedSignTex : g.lockedSignTex;
      g.signMat.needsUpdate = true;
    }

    for (let j = 0; j < g.beaconOrbs.length; j++) {
      g.beaconOrbs[j].rotation.y = timeSec * 1.8 + i + j;
    }
  }

  // 2. Float & bob the colorful Explorer Ridge Hot-Air Balloons
  for (let i = 0; i < bundle.hotAirBalloons.length; i++) {
    const b = bundle.hotAirBalloons[i];
    b.group.position.y = b.baseY + Math.sin(timeSec * 0.95 + b.phase) * 1.15;
    b.group.rotation.y = Math.sin(timeSec * 0.45 + b.phase) * 0.28;
  }

  // 3. Spin the futuristic Adventurer Tech Plaza holographic rings
  for (let i = 0; i < bundle.techRings.length; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    bundle.techRings[i].rotation.y += dt * 1.15 * dir;
    bundle.techRings[i].rotation.z = Math.sin(timeSec * 1.4 + i) * 0.18;
  }

  // 4. Rotate PRO Golden Citadel Celestial Halo & flicker Honor Balcony braziers
  bundle.citadelCrownHalo.rotation.y += dt * 0.42;
  for (let i = 0; i < bundle.honorFlames.length; i++) {
    const f = bundle.honorFlames[i];
    f.rotation.y = timeSec * 2.8 + i;
    const s = 0.92 + Math.sin(timeSec * 7.5 + i * 2.1) * 0.14;
    f.scale.set(s, s * 1.15, s);
  }
}
