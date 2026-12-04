import * as THREE from 'three';
import { RIVER, WORLD_H, WORLD_W, ZoneId } from '../types/game';
import { INTERIOR_H, INTERIOR_W } from '../data/world';

export const WORLD_SCALE = 0.05;

// Expanded 2.7x organic island semi-axes in 3D world units
// Original rectangular island was 70 x 55 (area 3850).
// Organic ellipse 64 x 52 gives area ~10,455 (~2.71x larger!)
export const ISLAND_RX = 64;
export const ISLAND_RZ = 52;

export const RIVER_CENTER_WX = (RIVER.x + RIVER.w / 2 - WORLD_W / 2) * WORLD_SCALE; // +14.5
export const RIVER_HALF_W = (RIVER.w / 2) * WORLD_SCALE; // 3.0

export function gameToWorld(gx: number, gy: number, zone: ZoneId): { x: number; z: number } {
  if (zone === 'outside') {
    return {
      x: (gx - WORLD_W / 2) * WORLD_SCALE,
      z: (gy - WORLD_H / 2) * WORLD_SCALE,
    };
  }
  return {
    x: (gx - INTERIOR_W / 2) * WORLD_SCALE,
    z: (gy - INTERIOR_H / 2) * WORLD_SCALE,
  };
}

/** Smooth organic coastline radius multiplier (non-rectangular bays & headlands) */
export function getOrganicCoastFactor(angle: number): number {
  return (
    1.0 +
    0.085 * Math.cos(2 * angle - 0.35) +
    0.055 * Math.sin(3 * angle + 0.65) +
    0.035 * Math.cos(5 * angle - 1.1)
  );
}

/** Normalized radial distance from island center (1.0 = organic shoreline) */
export function getNormalizedIslandRadius(wx: number, wz: number): number {
  const angle = Math.atan2(wz, wx);
  const factor = getOrganicCoastFactor(angle);
  const rx = ISLAND_RX * factor;
  const rz = ISLAND_RZ * factor;
  return Math.hypot(wx / rx, wz / rz);
}

/** True when (gx, gy) is safely on walkable land inside the expanded organic island */
export function isInsideOrganicIsland(gx: number, gy: number): boolean {
  const { x: wx, z: wz } = gameToWorld(gx, gy, 'outside');
  return getNormalizedIslandRadius(wx, wz) <= 0.935;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Global ground height function for the organic island.
 * - Keeps the core village/town/buildings/roads flat at y = 0 so doorways & roads sit cleanly.
 * - Carves a smooth river channel at RIVER_CENTER_WX.
 * - Rises gently into walkable low rolling hills (+0.5..+3.5 units) across the expanded outer ring!
 */
export function getGroundHeight(wx: number, wz: number): number {
  const rNorm = getNormalizedIslandRadius(wx, wz);

  // Smooth river channel carve
  const distFromRiver = Math.abs(wx - RIVER_CENTER_WX);
  const riverMask = smoothstep(RIVER_HALF_W + 0.4, RIVER_HALF_W + 4.8, distFromRiver);

  // Taper down smoothly to beach & ocean near shoreline
  if (rNorm >= 1.04) return -2.2;
  const coastDrop = smoothstep(0.91, 1.03, rNorm);

  // Flat inner plateau covering all core buildings, roads, piers & NPCs
  const outerHillBlend = smoothstep(0.56, 0.74, rNorm) * (1 - smoothstep(0.84, 0.94, rNorm));

  // Gentle organic hill undulation in the expanded ring
  const hillWave =
    0.55 +
    0.45 * Math.sin(wx * 0.085 + 0.6) * Math.cos(wz * 0.095 - 0.4) +
    0.25 * Math.sin((wx + wz) * 0.06);
  const hillH = Math.max(0, hillWave) * 2.65 * outerHillBlend * riverMask;

  // River trough depth
  const riverCarve = (1 - smoothstep(RIVER_HALF_W - 0.6, RIVER_HALF_W + 1.2, distFromRiver)) * 0.85;

  return hillH - riverCarve - coastDrop * 2.1;
}

/**
 * Walkable height for characters/vehicles (clamped >= 0 on land, water level when on boat)
 */
export function getWalkableGroundY(wx: number, wz: number, isBoat = false): number {
  if (isBoat) return -0.18;
  return Math.max(0, getGroundHeight(wx, wz));
}

/**
 * Generates an organic subdivided island BufferGeometry with low hills,
 * smooth sandy shoreline falloff, and carved river trench.
 */
export function createOrganicIslandGeometry(
  radialSegments = 56,
  ringSegments = 22,
  radiusScale = 1.0,
  yOffset = 0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Center vertex (index 0)
  positions.push(0, getGroundHeight(0, 0) + yOffset, 0);
  uvs.push(0.5, 0.5);

  for (let ring = 1; ring <= ringSegments; ring++) {
    const t = ring / ringSegments;
    // Denser rings near outer hills & coast for smooth contours
    const rFrac = Math.pow(t, 0.92) * radiusScale;
    for (let seg = 0; seg < radialSegments; seg++) {
      const angle = (seg / radialSegments) * Math.PI * 2;
      const coast = getOrganicCoastFactor(angle);
      const wx = Math.cos(angle) * ISLAND_RX * coast * rFrac;
      const wz = Math.sin(angle) * ISLAND_RZ * coast * rFrac;
      const wy = getGroundHeight(wx, wz) + yOffset;
      positions.push(wx, wy, wz);
      uvs.push(wx / 140 + 0.5, wz / 115 + 0.5);
    }
  }

  // Center fan
  for (let seg = 0; seg < radialSegments; seg++) {
    const next = (seg + 1) % radialSegments;
    indices.push(0, 1 + next, 1 + seg);
  }

  // Rings
  for (let ring = 1; ring < ringSegments; ring++) {
    const rowStart = 1 + (ring - 1) * radialSegments;
    const nextRowStart = 1 + ring * radialSegments;
    for (let seg = 0; seg < radialSegments; seg++) {
      const next = (seg + 1) % radialSegments;
      const a = rowStart + seg;
      const b = rowStart + next;
      const c = nextRowStart + seg;
      const d = nextRowStart + next;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an organic coastal sand / highland rim ring beneath the island
 */
export function createOrganicRimGeometry(
  innerScale = 0.88,
  outerScale = 1.07,
  topY = -0.32,
  bottomY = -2.4,
  radialSegments = 56,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let seg = 0; seg < radialSegments; seg++) {
    const angle = (seg / radialSegments) * Math.PI * 2;
    const coast = getOrganicCoastFactor(angle);
    const ix = Math.cos(angle) * ISLAND_RX * coast * innerScale;
    const iz = Math.sin(angle) * ISLAND_RZ * coast * innerScale;
    const ox = Math.cos(angle) * ISLAND_RX * coast * outerScale;
    const oz = Math.sin(angle) * ISLAND_RZ * coast * outerScale;

    positions.push(ix, topY, iz);
    uvs.push(seg / radialSegments, 0);
    positions.push(ox, bottomY, oz);
    uvs.push(seg / radialSegments, 1);
  }

  for (let seg = 0; seg < radialSegments; seg++) {
    const next = (seg + 1) % radialSegments;
    const a = seg * 2;
    const b = seg * 2 + 1;
    const c = next * 2;
    const d = next * 2 + 1;
    indices.push(a, c, d);
    indices.push(a, d, b);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
