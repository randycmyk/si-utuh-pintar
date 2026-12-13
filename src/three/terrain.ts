import * as THREE from 'three';
import { getInteriorDimensions } from '../data/world';
import { BRIDGE, BRIDGE_SOUTH, RANK_GATE, RIVER, SHOP_BUILDING, WORLD_H, WORLD_W, ZoneId } from '../types/game';
import {
  getNorthernTieredElevation,
  isInsideNorthernTieredWalkable,
} from './tieredWorld';

/**
 * Shared Global Terrain & Organic Island Math for all 4 Regions (Zones 1..4)
 * Interior rooms use WORLD_SCALE = 0.05 for cozy human proportions.
 * The Unified 4-Tier Outdoor Open World uses OUTSIDE_WORLD_SCALE = 0.15 (3x wider & grander!),
 * giving a massive ~492 x 492 3D-unit Spawn Valley plus 3 soaring terraced northern zones.
 * Center of Spawn Valley (1600, 1600) maps to 3D origin (0, 0).
 */
export const WORLD_SCALE = 0.05;
export const OUTSIDE_SCALE_FACTOR = 3.0;
export const OUTSIDE_WORLD_SCALE = WORLD_SCALE * OUTSIDE_SCALE_FACTOR; // 0.15
export const ISLAND_RX = 82 * OUTSIDE_SCALE_FACTOR; // 246 3D units (~492 wide!)
export const ISLAND_RZ = 82 * OUTSIDE_SCALE_FACTOR; // 246 3D units (~492 deep!)

export const RIVER_CENTER_WX = (RIVER.x + RIVER.w / 2 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE; // +93.0
export const RIVER_HALF_W = (RIVER.w / 2) * OUTSIDE_WORLD_SCALE; // 13.5

export function gameToWorld(gx: number, gy: number, zone: ZoneId): { x: number; z: number } {
  if (zone === 'outside') {
    return {
      x: (gx - WORLD_W / 2) * OUTSIDE_WORLD_SCALE,
      z: (gy - WORLD_H / 2) * OUTSIDE_WORLD_SCALE,
    };
  }
  const { w, h } = getInteriorDimensions(zone);
  return {
    x: (gx - w / 2) * WORLD_SCALE,
    z: (gy - h / 2) * WORLD_SCALE,
  };
}

export function worldToGame(wx: number, wz: number, zone: ZoneId): { x: number; y: number } {
  if (zone === 'outside') {
    return {
      x: wx / OUTSIDE_WORLD_SCALE + WORLD_W / 2,
      y: wz / OUTSIDE_WORLD_SCALE + WORLD_H / 2,
    };
  }
  const { w, h } = getInteriorDimensions(zone);
  return {
    x: wx / WORLD_SCALE + w / 2,
    y: wz / WORLD_SCALE + h / 2,
  };
}

/**
 * Organic island coastline radius multiplier around angle theta (0..2PI).
 * Produces natural bays, coves, and headlands instead of a rigid rectangle.
 */
export function getOrganicCoastFactor(angle: number): number {
  return (
    1.0 +
    0.068 * Math.sin(angle * 3 + 0.55) +
    0.044 * Math.cos(angle * 5 - 0.85) +
    0.024 * Math.sin(angle * 7 + 1.35)
  );
}

/**
 * Normalized radial distance (0 at center, 1.0 at organic shoreline)
 */
export function getIslandNormalizedRadius(wx: number, wz: number): number {
  const angle = Math.atan2(wz, wx);
  const factor = getOrganicCoastFactor(angle);
  const rx = ISLAND_RX * factor;
  const rz = ISLAND_RZ * factor;
  return Math.hypot(wx / rx, wz / rz);
}

export function isInsideOrganicIsland(wx: number, wz: number, marginRatio = 0.94): boolean {
  return getIslandNormalizedRadius(wx, wz) <= marginRatio;
}

/**
 * Unified 4-Tier Outdoor World walkable containment check:
 * Covers both Spawn Valley (organic island) and the 3 ascending northern tiers
 * (Explorer Ridge, Adventurer Tech Plaza, PRO Golden Citadel & Honor Balcony).
 */
export function isInsideUnifiedOutsideWorld(wx: number, wz: number): boolean {
  if (wz <= -170) {
    return isInsideNorthernTieredWalkable(wx, wz);
  }
  if (isInsideNorthernTieredWalkable(wx, wz)) {
    return true;
  }
  return isInsideOrganicIsland(wx, wz, 0.94);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const S = OUTSIDE_SCALE_FACTOR;

// Precomputed 3D centers for flat district pads so buildings, doors, piers, and bridges sit 100% flush
const FLAT_PADS: Array<{ x: number; z: number; innerR: number; outerR: number }> = [
  // Southwest District: Kenzo's House, Bicycle Garage & Flower Garden
  { x: (705 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE, z: (2310 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 13.5 * S, outerR: 22.0 * S },
  // Spawn Crossroads Plaza
  { x: (960 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE, z: (2160 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 9.0 * S, outerR: 15.0 * S },
  // North-Center District: Smart School, Town Market & Central Plaza
  { x: (1415 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE, z: (735 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 12.0 * S, outerR: 19.5 * S },
  {
    x: (SHOP_BUILDING.x + SHOP_BUILDING.w / 2 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE,
    z: (SHOP_BUILDING.y + SHOP_BUILDING.h / 2 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE,
    innerR: 11.5 * S,
    outerR: 18.5 * S,
  },
  { x: (1600 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE, z: (890 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 11.0 * S, outerR: 17.5 * S },
  // Grand Central Open Plaza & Fountain (Alun-alun Spawn Valley)
  { x: 0, z: (1440 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 16.5 * S, outerR: 25.0 * S },
  // Scenic West Park Lawn & Wooden Gazebo
  { x: (1190 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE, z: (1690 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 9.0 * S, outerR: 15.0 * S },
  // River Bridges & Boat Piers
  {
    x: (BRIDGE.x + BRIDGE.w / 2 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE,
    z: (BRIDGE.y + BRIDGE.h / 2 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE,
    innerR: 9.5 * S,
    outerR: 15.5 * S,
  },
  {
    x: (BRIDGE_SOUTH.x + BRIDGE_SOUTH.w / 2 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE,
    z: (BRIDGE_SOUTH.y + BRIDGE_SOUTH.h / 2 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE,
    innerR: 9.5 * S,
    outerR: 15.5 * S,
  },
  { x: RIVER_CENTER_WX, z: (1800 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 10.5 * S, outerR: 16.5 * S },
  // East Island District: Officer Bob & Outpost Plaza
  { x: (2550 - WORLD_W / 2) * OUTSIDE_WORLD_SCALE, z: (1800 - WORLD_H / 2) * OUTSIDE_WORLD_SCALE, innerR: 12.5 * S, outerR: 20.0 * S },
  // North Ceremonial Approach to Explorer Ridge Forcefield Gate 1 (wx=0, wz=-155)
  { x: 0, z: -155, innerR: 38, outerR: 56 },
  // South Adventure Hills: Next-Rank Gate Outpost Pad
  {
    x: (RANK_GATE.x - WORLD_W / 2) * OUTSIDE_WORLD_SCALE,
    z: (RANK_GATE.y - WORLD_H / 2) * OUTSIDE_WORLD_SCALE,
    innerR: 8.5 * S,
    outerR: 14.5 * S,
  },
];

/**
 * Computes terrain surface elevation (Y) at any outside 3D world position (wx, wz).
 * - Flat around buildings, roads, bridges, piers, and district plazas so props never clip or float
 * - Smoothly rises into grand rolling Adventure Hills in the South District and lush perimeter hillocks
 * - Carves a clean river channel through RIVER_CENTER_WX
 * - Slopes smoothly down into the coastal beach rim near rNorm >= 0.94
 */
export function getGroundHeight(wx: number, wz: number): number {
  const tieredY = getNorthernTieredElevation(wx, wz);
  if (tieredY !== null) {
    return tieredY;
  }
  const rNorm = getIslandNormalizedRadius(wx, wz);

  // River depression mask (0 inside river bed, 1 outside river banks)
  const distToRiver = Math.abs(wx - RIVER_CENTER_WX);
  const riverBankMask = smoothstep(RIVER_HALF_W + 1.5, RIVER_HALF_W + 11.0, distToRiver);
  const riverCarve = (1 - smoothstep(RIVER_HALF_W - 2.4, RIVER_HALF_W + 3.0, distToRiver)) * -1.35;

  // District flat-pad mask (0 inside flat plaza/building footprint, 1 away from pads)
  let padMask = 1.0;
  for (let i = 0; i < FLAT_PADS.length; i++) {
    const p = FLAT_PADS[i];
    const d = Math.hypot(wx - p.x, wz - p.z);
    if (d < p.outerR) {
      const m = smoothstep(p.innerR, p.outerR, d);
      if (m < padMask) padMask = m;
    }
  }

  // Rolling hills scaled gracefully across the 3x wider Spawn Valley
  const outerRingMask = smoothstep(0.68, 0.84, rNorm) * (1 - smoothstep(0.91, 0.99, rNorm));
  const midMeadowMask = smoothstep(0.18, 0.42, rNorm) * (1 - smoothstep(0.86, 0.97, rNorm));

  const lx = wx / S;
  const lz = wz / S;
  const hillWaveA = Math.sin(lx * 0.085 + 0.6) * Math.cos(lz * 0.082 - 0.4);
  const hillWaveB = Math.sin(lx * 0.052 - lz * 0.064 + 1.2);
  const perimeterHills =
    (Math.max(0, hillWaveA * 0.55 + 0.48) * 3.1 + Math.max(0, hillWaveB * 0.45 + 0.35) * 1.9) *
    outerRingMask;
  const gentleRolls = Math.max(0, hillWaveA * 0.45 + 0.32) * 1.15 * midMeadowMask;

  // Dedicated South Adventure Hills scenic contour
  const southDist = Math.hypot(lx - 12, lz - 50);
  const southHillMask = (1 - smoothstep(14, 30, southDist)) * (1 - smoothstep(0.9, 0.98, rNorm));
  const southHills = (1.35 + Math.max(0, Math.sin(lx * 0.14) * Math.cos(lz * 0.13)) * 2.1) * southHillMask;

  const hillHeight = (perimeterHills + gentleRolls + southHills) * riverBankMask * padMask;

  // Gentle coastal drop-off into beach & shallow ocean
  const coastDrop = smoothstep(0.92, 1.03, rNorm) * -1.8;

  return hillHeight + riverCarve + coastDrop;
}

/**
 * Walkable elevation for characters, animals, vehicles, and props on the outside map.
 * Keeps feet on top of the bridge decks when crossing either river bridge, or on water when boating.
 */
export function getWalkableGroundY(wx: number, wz: number, isBoat = false): number {
  if (isBoat) return -0.22;
  const tieredY = getNorthernTieredElevation(wx, wz);
  if (tieredY !== null) {
    return tieredY;
  }
  const gx = wx / OUTSIDE_WORLD_SCALE + WORLD_W / 2;
  const gy = wz / OUTSIDE_WORLD_SCALE + WORLD_H / 2;
  const onMainBridge =
    gx >= BRIDGE.x - 10 &&
    gx <= BRIDGE.x + BRIDGE.w + 10 &&
    gy >= BRIDGE.y - 6 &&
    gy <= BRIDGE.y + BRIDGE.h + 6;
  const onSouthBridge =
    gx >= BRIDGE_SOUTH.x - 10 &&
    gx <= BRIDGE_SOUTH.x + BRIDGE_SOUTH.w + 10 &&
    gy >= BRIDGE_SOUTH.y - 6 &&
    gy <= BRIDGE_SOUTH.y + BRIDGE_SOUTH.h + 6;
  if (onMainBridge || onSouthBridge) {
    return 0.56;
  }
  return Math.max(-0.2, getGroundHeight(wx, wz));
}

/**
 * Builds an organic island BufferGeometry with contoured hills, river channel, and smooth beach slope.
 */
export function createOrganicIslandGeometry(angleSegs = 76, radialSegs = 32): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Center vertex (index 0)
  const centerY = getGroundHeight(0, 0);
  positions.push(0, centerY, 0);
  uvs.push(0.5, 0.5);

  for (let r = 1; r <= radialSegs; r++) {
    const rFrac = (r / radialSegs) * 1.045;
    for (let a = 0; a <= angleSegs; a++) {
      const angle = (a / angleSegs) * Math.PI * 2;
      const coast = getOrganicCoastFactor(angle);
      const wx = Math.cos(angle) * ISLAND_RX * coast * rFrac;
      const wz = Math.sin(angle) * ISLAND_RZ * coast * rFrac;
      const wy = getGroundHeight(wx, wz);
      positions.push(wx, wy, wz);
      uvs.push(wx / 172 + 0.5, wz / 172 + 0.5);
    }
  }

  const ringStride = angleSegs + 1;

  // Inner fan triangles (center to ring 1)
  for (let a = 0; a < angleSegs; a++) {
    const curr = 1 + a;
    const next = 1 + a + 1;
    indices.push(0, next, curr);
  }

  // Outer quad rings
  for (let r = 1; r < radialSegs; r++) {
    const ringStart = 1 + (r - 1) * ringStride;
    const nextRingStart = 1 + r * ringStride;
    for (let a = 0; a < angleSegs; a++) {
      const i0 = ringStart + a;
      const i1 = ringStart + a + 1;
      const i2 = nextRingStart + a;
      const i3 = nextRingStart + a + 1;
      indices.push(i0, i1, i2);
      indices.push(i1, i3, i2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds an organic sandy beach / cloud rim ring hugging the outside of the organic island.
 */
export function createOrganicRimGeometry(
  innerScale = 0.93,
  outerScale = 1.11,
  yInner = -0.35,
  yOuter = -1.25,
  angleSegs = 76,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let a = 0; a <= angleSegs; a++) {
    const angle = (a / angleSegs) * Math.PI * 2;
    const coast = getOrganicCoastFactor(angle);
    const ix = Math.cos(angle) * ISLAND_RX * coast * innerScale;
    const iz = Math.sin(angle) * ISLAND_RZ * coast * innerScale;
    const ox = Math.cos(angle) * ISLAND_RX * coast * outerScale;
    const oz = Math.sin(angle) * ISLAND_RZ * coast * outerScale;

    positions.push(ix, yInner, iz);
    uvs.push(a / angleSegs, 0);
    positions.push(ox, yOuter, oz);
    uvs.push(a / angleSegs, 1);
  }

  for (let a = 0; a < angleSegs; a++) {
    const i0 = a * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    indices.push(i0, i2, i1);
    indices.push(i1, i2, i3);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
