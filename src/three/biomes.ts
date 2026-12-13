import * as THREE from 'three';
import { WorldRegionId } from '../types/game';
import {
  gameToWorld,
  getGroundHeight,
  getOrganicCoastFactor,
  ISLAND_RX,
  ISLAND_RZ,
  OUTSIDE_SCALE_FACTOR,
  OUTSIDE_WORLD_SCALE,
  RIVER_CENTER_WX,
  RIVER_HALF_W,
} from './terrain';
import {
  createAsphaltRoadTexture,
  createCitadelTileTexture,
  createFarmSoilTexture,
  createNameplateSprite,
  createRoadTexture,
  createWoodPlankTexture,
} from './textures';

function makeStdMat(
  color: string | number,
  roughness = 0.72,
  metalness = 0.05,
  extras?: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras });
}

export interface BiomeAnimatedRefs {
  windmillBlades: THREE.Group | null;
  trafficLights: Array<{
    redMat: THREE.MeshStandardMaterial;
    yellowMat: THREE.MeshStandardMaterial;
    greenMat: THREE.MeshStandardMaterial;
  }>;
  spawnFountainSpray: THREE.Group | null;
  fountainSpray: THREE.Group | null;
  citadelHalo: THREE.Group | null;
  citadelTechRings: THREE.Group[];
  cloudDriftGroup: THREE.Group | null;
}

export interface FourBiomesBundle {
  groups: Record<WorldRegionId, THREE.Group>;
  animated: BiomeAnimatedRefs;
}

/** Deterministic pseudo-random helper for consistent dense foliage/props */
function seeded(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Shared 4-District Highway Network (in 3200 x 3200 game coordinates).
 * Connects Southwest (Kenzo's House), North-Center (School & Market),
 * East Island (Officer Bob via both Bridges & Boat Pier), and South Adventure Hills (Rank Gate).
 */
interface RoadSegmentSpec {
  gx: number;
  gy: number;
  gw: number;
  gh: number;
  horizontal: boolean;
}

const DISTRICT_HIGHWAYS: RoadSegmentSpec[] = [
  // Central North-South Main Boulevard (North Town Square <-> Central Hub <-> South Adventure Hills)
  { gx: 1564, gy: 820, gw: 72, gh: 1790, horizontal: false },
  // North Town Square Plaza Avenue (Smart School <-> Chest <-> Town Market)
  { gx: 1380, gy: 808, gw: 480, gh: 72, horizontal: true },
  // Southwest Highway (Kenzo's House <-> Spawn Pad <-> Central Boulevard)
  { gx: 680, gy: 2135, gw: 930, gh: 72, horizontal: true },
  // Kenzo's House Entrance Spur
  { gx: 675, gy: 2195, gw: 66, gh: 205, horizontal: false },
  // Central Hub -> Signal Bridge (Bridge 1) West Approach
  { gx: 1620, gy: 1405, gw: 505, gh: 70, horizontal: true },
  // Signal Bridge -> East Island Approach
  { gx: 2315, gy: 1405, gw: 270, gh: 70, horizontal: true },
  // East Island North-South Boulevard (Bridge 1 <-> Officer Bob <-> Bridge 2)
  { gx: 2515, gy: 1445, gw: 70, gh: 825, horizontal: false },
  // West Boat Pier Avenue
  { gx: 1620, gy: 1770, gw: 465, gh: 64, horizontal: true },
  // East Boat Pier -> Officer Bob Avenue
  { gx: 2365, gy: 1770, gw: 185, gh: 64, horizontal: true },
  // Central Boulevard -> South Bridge (Bridge 2) West Approach
  { gx: 1620, gy: 2205, gw: 505, gh: 68, horizontal: true },
  // South Bridge -> East Island Approach
  { gx: 2315, gy: 2205, gw: 255, gh: 68, horizontal: true },
  // South Adventure Hills Spur -> Next-Rank Gate Outpost
  { gx: 1620, gy: 2545, gw: 315, gh: 68, horizontal: true },
];

/**
 * Creates a terrain-hugging 3D road strip that smoothly follows rolling contours
 * across the huge 3200 x 3200 island without floating or z-fighting.
 */
function addContouredRoadStrip(
  parent: THREE.Group,
  seg: RoadSegmentSpec,
  mat: THREE.Material,
): void {
  const c = gameToWorld(seg.gx + seg.gw / 2, seg.gy + seg.gh / 2, 'outside');
  const w3 = seg.gw * OUTSIDE_WORLD_SCALE;
  const d3 = seg.gh * OUTSIDE_WORLD_SCALE;
  const segX = Math.max(2, Math.min(36, Math.round(w3 / 4.2)));
  const segZ = Math.max(2, Math.min(36, Math.round(d3 / 4.2)));

  const geom = new THREE.PlaneGeometry(w3, d3, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = c.x + pos.getX(i);
    const vz = c.z + pos.getZ(i);
    const wy = Math.max(0.02, getGroundHeight(vx, vz));
    pos.setY(i, wy + 0.08);
  }
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(c.x, 0, c.z);
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/** Check if a 3D world point (wx, wz) sits too close to any main road, open plaza, building, or river */
function isTooCloseToRoadOrDistrict(wx: number, wz: number): boolean {
  // River clearance
  if (Math.abs(wx - RIVER_CENTER_WX) < RIVER_HALF_W + 14.0) return true;

  // Keep the entire Northern Vista corridor toward Explorer Ridge, Tech Plaza & PRO Citadel 100% open!
  if (wz < -105 && Math.abs(wx) < 92) return true;

  // Keep Central Open Plaza & West Gazebo Park clear of stray trees
  if (Math.hypot(wx, wz + 24) < 58) return true;
  if (Math.hypot(wx + 61.5, wz - 13.5) < 34) return true;

  // Convert to game coords for road & landmark exclusion
  const gx = wx / OUTSIDE_WORLD_SCALE + 1600;
  const gy = wz / OUTSIDE_WORLD_SCALE + 1600;

  // Exclude main road corridors
  for (let i = 0; i < DISTRICT_HIGHWAYS.length; i++) {
    const r = DISTRICT_HIGHWAYS[i];
    if (gx >= r.gx - 85 && gx <= r.gx + r.gw + 85 && gy >= r.gy - 85 && gy <= r.gy + r.gh + 85) {
      return true;
    }
  }

  // Exclude 4 district centers (House, School/Market, Officer Bob, Rank Gate/Horse)
  if (Math.hypot(gx - 720, gy - 2310) < 310) return true;
  if (Math.hypot(gx - 1600, gy - 790) < 380) return true;
  if (Math.hypot(gx - 2550, gy - 1800) < 280) return true;
  if (Math.hypot(gx - 1870, gy - 2600) < 280) return true;
  if (Math.hypot(gx - 960, gy - 2160) < 190) return true;

  return false;
}

/**
 * Populate curated natural perimeter trees ONLY along the outer coastline & park rim
 * (zero random trees in central fields, roads, or building fronts).
 * Features varied heights and light-green, emerald, and deep-pine foliage hues.
 */
function buildInstancedIslandTrees(
  count: number,
  seedOffset: number,
  trunkHex: string,
  canopyColors: string[],
  isPalm = false,
): THREE.Group {
  const g = new THREE.Group();
  const trunkGeo = isPalm
    ? new THREE.CylinderGeometry(0.18, 0.34, 4.4, 6)
    : new THREE.CylinderGeometry(0.32, 0.48, 2.7, 7);
  const canopyGeo = isPalm
    ? new THREE.ConeGeometry(2.35, 1.4, 6)
    : new THREE.ConeGeometry(2.45, 3.3, 7);
  const topCanopyGeo = isPalm
    ? new THREE.ConeGeometry(1.5, 0.9, 6)
    : new THREE.ConeGeometry(1.65, 2.5, 7);

  const trunkMat = makeStdMat(trunkHex, 0.85, 0.02);
  const canopyMat = makeStdMat('#FFFFFF', 0.72, 0.02);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
  const topCanopies = new THREE.InstancedMesh(topCanopyGeo, canopyMat, count);
  trunks.castShadow = true;
  trunks.receiveShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;
  topCanopies.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  let placed = 0;
  for (let i = 0; i < count * 8 && placed < count; i++) {
    const angle = (i / (count * 1.45)) * Math.PI * 2 + seeded(i + seedOffset) * 0.35;
    const coast = getOrganicCoastFactor(angle);
    // Strictly frame the outer island edge (0.80..0.91) so central meadows & plazas remain grand and open
    const rFrac = isPalm
      ? 0.84 + seeded(i + seedOffset + 71) * 0.08
      : 0.79 + seeded(i + seedOffset + 71) * 0.12;
    const wx = Math.cos(angle) * ISLAND_RX * coast * rFrac;
    const wz = Math.sin(angle) * ISLAND_RZ * coast * rFrac;

    if (isTooCloseToRoadOrDistrict(wx, wz)) continue;

    const wy = getGroundHeight(wx, wz);
    if (wy < -0.1) continue;

    // Distinct natural size variety (small saplings, medium evergreens, tall coastal pines)
    const sizeVar = 0.74 + seeded(i + seedOffset + 193) * 0.78;
    const sc = sizeVar * 2.05;
    const yaw = seeded(i + seedOffset + 317) * Math.PI * 2;

    dummy.position.set(wx, wy + (isPalm ? 2.1 * sc : 1.3 * sc), wz);
    dummy.rotation.set(isPalm ? 0.14 : 0, yaw, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(wx, wy + (isPalm ? 4.25 * sc : 3.65 * sc), wz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    canopies.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(wx, wy + (isPalm ? 4.85 * sc : 5.45 * sc), wz);
    dummy.rotation.set(0, yaw + 0.45, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    topCanopies.setMatrixAt(placed, dummy.matrix);

    color.set(canopyColors[placed % canopyColors.length]);
    canopies.setColorAt(placed, color);
    color.set(canopyColors[(placed + 1) % canopyColors.length]);
    topCanopies.setColorAt(placed, color);
    placed++;
  }

  trunks.count = placed;
  canopies.count = placed;
  topCanopies.count = placed;
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  topCanopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  if (topCanopies.instanceColor) topCanopies.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  topCanopies.computeBoundingSphere();

  g.add(trunks, canopies, topCanopies);
  return g;
}

/** Instanced coastal rocks & distant scenic islets framing the expanded horizon */
function buildCoastalRocksAndIslets(
  rockColor: string,
  isletGrassColor: string,
  sandColor: string,
): THREE.Group {
  const g = new THREE.Group();
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const rockMat = makeStdMat(rockColor, 0.88, 0.04);
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 72);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2 + seeded(i + 12) * 0.12;
    const coast = getOrganicCoastFactor(a);
    const r = 0.95 + seeded(i + 88) * 0.12;
    const wx = Math.cos(a) * ISLAND_RX * coast * r;
    const wz = Math.sin(a) * ISLAND_RZ * coast * r;
    const sx = (1.1 + seeded(i + 201) * 2.2) * 2.5;
    const sy = (0.65 + seeded(i + 245) * 1.25) * 2.3;
    const sz = (1.1 + seeded(i + 299) * 2.0) * 2.5;
    dummy.position.set(wx, -0.5 + sy * 0.35, wz);
    dummy.rotation.set(seeded(i) * 0.4, seeded(i + 5) * Math.PI, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  g.add(rocks);

  // 8 surrounding scenic mini-islets in the outer bay for rich horizon depth
  const sandMat = makeStdMat(sandColor, 0.88);
  const grassMat = makeStdMat(isletGrassColor, 0.8);
  const isletAngles = [0.25, 1.0, 1.8, 2.55, 3.35, 4.15, 5.7];
  isletAngles.forEach((ang, idx) => {
    const distX = ISLAND_RX * (1.44 + (idx % 2) * 0.24);
    const distZ = ISLAND_RZ * (1.44 + ((idx + 1) % 2) * 0.24);
    const ix = Math.cos(ang) * distX;
    const iz = Math.sin(ang) * distZ;
    const rad = (10.5 + (idx % 3) * 4.5) * 2.5;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.85, rad * 1.15, 4.5, 9), sandMat);
    base.position.set(ix, -1.6, iz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.52, rad * 0.8, 4.2, 9), grassMat);
    cap.position.set(ix, 2.1, iz);
    g.add(base, cap);
  });

  return g;
}

/* ==================== BIOME 1: SPAWN VALLEY (NOOB · Y = 0) ==================== */
function buildSpawnIslandBiome(maxAnisotropy: number, anim: BiomeAnimatedRefs): THREE.Group {
  const g = new THREE.Group();

  // Warm coastal village cobblestone roads connecting all 4 districts
  const pavingTex = createRoadTexture(maxAnisotropy);
  const pavingMat = new THREE.MeshStandardMaterial({
    map: pavingTex,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  DISTRICT_HIGHWAYS.forEach((seg) => addContouredRoadStrip(g, seg, pavingMat));

  // 1) ALUN-ALUN PLAZA TERBUKA LUAS + AIR MANCUR TENGAH (Central Hub at gx=1600, gy=1440 -> wx=0, wz=-24)
  const plazaPos = gameToWorld(1600, 1440, 'outside');
  const plazaGroup = new THREE.Group();
  plazaGroup.position.set(plazaPos.x, 0, plazaPos.z);

  const stoneTileMat = makeStdMat('#E2E8F0', 0.72, 0.06);
  const stoneTrimMat = makeStdMat('#94A3B8', 0.78, 0.08);
  const marbleLightMat = makeStdMat('#F8FAFC', 0.58, 0.08);
  const woodBenchMat = makeStdMat('#92400E', 0.78, 0.04);
  const ironMat = makeStdMat('#1E293B', 0.45, 0.65);

  // Expansive circular stone-paved Alun-Alun floor (radius = 30 3D units = 60m wide!)
  const outerPlazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(30.5, 31.2, 0.24, 32), stoneTrimMat);
  outerPlazaDisc.position.y = 0.12;
  outerPlazaDisc.receiveShadow = true;
  const innerPlazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(28.6, 28.8, 0.26, 32), stoneTileMat);
  innerPlazaDisc.position.y = 0.14;
  innerPlazaDisc.receiveShadow = true;
  const compassRing = new THREE.Mesh(
    new THREE.RingGeometry(14.5, 16.2, 32),
    makeStdMat('#CBD5E1', 0.65, 0.08, { side: THREE.DoubleSide }),
  );
  compassRing.rotation.x = -Math.PI / 2;
  compassRing.position.y = 0.285;
  plazaGroup.add(outerPlazaDisc, innerPlazaDisc, compassRing);

  // Grand 3-Tier Central Stone Fountain (Air Mancur Tengah)
  const fBaseRim = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 8.5, 1.35, 24), marbleLightMat);
  fBaseRim.position.y = 0.85;
  fBaseRim.castShadow = true;
  fBaseRim.receiveShadow = true;
  const fWaterPool = new THREE.Mesh(
    new THREE.CylinderGeometry(7.1, 7.1, 0.25, 24),
    makeStdMat('#38BDF8', 0.12, 0.22, { emissive: '#0284C7', emissiveIntensity: 0.32 }),
  );
  fWaterPool.position.y = 1.48;
  const fPedestal1 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.2, 3.2, 16), marbleLightMat);
  fPedestal1.position.y = 2.6;
  fPedestal1.castShadow = true;
  const fBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 2.2, 0.85, 20), marbleLightMat);
  fBowl1.position.y = 4.15;
  fBowl1.castShadow = true;
  const fBowlWater1 = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 3.8, 0.15, 20),
    makeStdMat('#7DD3FC', 0.12, 0.2, { emissive: '#0EA5E9', emissiveIntensity: 0.35 }),
  );
  fBowlWater1.position.y = 4.55;
  const fPedestal2 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 2.5, 12), marbleLightMat);
  fPedestal2.position.y = 5.65;
  const fBowl2 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.1, 0.62, 16), marbleLightMat);
  fBowl2.position.y = 6.9;
  const fFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 12, 12),
    makeStdMat('#FACC15', 0.22, 0.82, { emissive: '#F59E0B', emissiveIntensity: 0.35 }),
  );
  fFinial.position.y = 7.75;

  // Animated sparkling fountain spray droplets
  const spawnSpray = new THREE.Group();
  spawnSpray.position.set(0, 8.2, 0);
  const sprayMat = makeStdMat('#E0F2FE', 0.1, 0.1, {
    emissive: '#38BDF8',
    emissiveIntensity: 0.72,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), sprayMat);
    drop.position.set(Math.cos(a) * 1.45, (i % 2 === 0 ? 0.45 : -0.35), Math.sin(a) * 1.45);
    spawnSpray.add(drop);
  }
  anim.spawnFountainSpray = spawnSpray;
  plazaGroup.add(
    fBaseRim,
    fWaterPool,
    fPedestal1,
    fBowl1,
    fBowlWater1,
    fPedestal2,
    fBowl2,
    fFinial,
    spawnSpray,
  );

  // Classic wooden park benches & wrought-iron lamps framing the open plaza diagonally (roads stay wide open!)
  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const bx = Math.cos(ang) * 22.5;
    const bz = Math.sin(ang) * 22.5;
    const bench = new THREE.Group();
    bench.position.set(bx, 0.26, bz);
    bench.rotation.y = -ang + Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 1.15), woodBenchMat);
    seat.position.y = 0.85;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 0.18), woodBenchMat);
    back.position.set(0, 1.4, -0.52);
    back.rotation.x = -0.14;
    for (const lx of [-1.65, 1.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.95), ironMat);
      leg.position.set(lx, 0.42, 0);
      bench.add(leg);
    }
    bench.add(seat, back);
    plazaGroup.add(bench);
  }

  const plazaLabel = createNameplateSprite(
    'ALUN-ALUN SPAWN VALLEY',
    '#E0F2FE',
    'rgba(15, 23, 42, 0.88)',
    2.4,
    { kind: 'landmark', showRadius: 72 },
  );
  plazaLabel.position.set(0, 10.6, 0);
  plazaGroup.add(plazaLabel);
  g.add(plazaGroup);

  // 2) GAZEBO KAYU (Charming Octagonal Wooden Park Gazebo in the West Park Meadow)
  const gazeboPos = gameToWorld(1190, 1690, 'outside');
  const gazeboY = Math.max(0, getGroundHeight(gazeboPos.x, gazeboPos.z));
  const gazebo = new THREE.Group();
  gazebo.position.set(gazeboPos.x, gazeboY, gazeboPos.z);

  const cedarMat = makeStdMat('#9A3412', 0.76, 0.04);
  const timberMat = makeStdMat('#78350F', 0.82, 0.04);
  const deckWoodMat = makeStdMat('#B45309', 0.78, 0.04);
  const gazStep = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.4, 0.45, 8), stoneTrimMat);
  gazStep.position.y = 0.22;
  gazStep.receiveShadow = true;
  const gazFloor = new THREE.Mesh(new THREE.CylinderGeometry(7.9, 8.2, 0.42, 8), deckWoodMat);
  gazFloor.position.y = 0.66;
  gazFloor.receiveShadow = true;
  const gazRoof = new THREE.Mesh(new THREE.ConeGeometry(9.6, 4.4, 8), cedarMat);
  gazRoof.position.y = 8.4;
  gazRoof.castShadow = true;
  const gazTrim = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 9.2, 0.45, 8), timberMat);
  gazTrim.position.y = 6.2;
  const gazFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 10),
    makeStdMat('#FACC15', 0.25, 0.8),
  );
  gazFinial.position.y = 10.85;
  const gazLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 10, 10),
    makeStdMat('#FEF08A', 0.2, 0.1, { emissive: '#F59E0B', emissiveIntensity: 1.0 }),
  );
  gazLantern.position.y = 5.45;
  gazebo.add(gazStep, gazFloor, gazRoof, gazTrim, gazFinial, gazLantern);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 7.1;
    const pz = Math.sin(a) * 7.1;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.5, 8), timberMat);
    post.position.set(px, 3.5, pz);
    post.castShadow = true;
    gazebo.add(post);

    // Low wooden railing on 6 sides (leaving South & East walk-in openings clear)
    if (i !== 1 && i !== 2) {
      const aNext = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
      const mx = (px + Math.cos(aNext) * 7.1) * 0.5;
      const mz = (pz + Math.sin(aNext) * 7.1) * 0.5;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.28, 0.24), timberMat);
      rail.position.set(mx, 1.85, mz);
      rail.rotation.y = -((a + aNext) * 0.5) + Math.PI / 2;
      gazebo.add(rail);
    }
  }
  const gazeboTag = createNameplateSprite('TAMAN GAZEBO KAYU', '#FEF3C7', 'rgba(120, 53, 15, 0.9)', 2.0, {
    kind: 'landmark',
    showRadius: 56,
  });
  gazeboTag.position.set(0, 12.1, 0);
  gazebo.add(gazeboTag);
  g.add(gazebo);

  // 3) TAMAN BUNGA RENDAH (Low Manicured Colorful Flower Beds framing the Plaza, Gazebo & Parks)
  const gardenSpots = [
    { gx: 860, gy: 2435, w: 7.4, d: 3.2 },
    { gx: 620, gy: 2435, w: 7.0, d: 3.2 },
    { gx: 1525, gy: 755, w: 6.4, d: 2.8 },
    { gx: 1685, gy: 755, w: 6.4, d: 2.8 },
    { gx: 1410, gy: 1320, w: 7.2, d: 3.0 },
    { gx: 1790, gy: 1320, w: 7.2, d: 3.0 },
    { gx: 1410, gy: 1560, w: 7.2, d: 3.0 },
    { gx: 1790, gy: 1560, w: 7.2, d: 3.0 },
    { gx: 1190, gy: 1810, w: 7.6, d: 3.0 },
    { gx: 2435, gy: 1655, w: 6.8, d: 3.0 },
    { gx: 2435, gy: 1945, w: 6.8, d: 3.0 },
    { gx: 1710, gy: 2475, w: 7.2, d: 3.0 },
  ];
  const borderMat = makeStdMat('#CBD5E1', 0.82);
  const soilMat = makeStdMat('#5C3A21', 0.92);
  const flowerColors = ['#F43F5E', '#FACC15', '#EC4899', '#38BDF8', '#FB923C', '#A855F7'];
  const flowerGeo = new THREE.BoxGeometry(0.42, 0.34, 0.42);
  const flowerMat = makeStdMat('#FFFFFF', 0.55);
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, gardenSpots.length * 18);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let fIdx = 0;

  gardenSpots.forEach((spot, sIdx) => {
    const c = gameToWorld(spot.gx, spot.gy, 'outside');
    const gy0 = Math.max(0, getGroundHeight(c.x, c.z));
    const bed = new THREE.Mesh(new THREE.BoxGeometry(spot.w, 0.32, spot.d), borderMat);
    bed.position.set(c.x, gy0 + 0.16, c.z);
    bed.receiveShadow = true;
    const dirt = new THREE.Mesh(new THREE.BoxGeometry(spot.w - 0.5, 0.34, spot.d - 0.5), soilMat);
    dirt.position.set(c.x, gy0 + 0.17, c.z);
    g.add(bed, dirt);

    for (let k = 0; k < 18; k++) {
      const fx = c.x - (spot.w - 1.1) / 2 + ((k % 9) / 8) * (spot.w - 1.1);
      const fz = c.z + (k < 9 ? -spot.d * 0.24 : spot.d * 0.24);
      dummy.position.set(fx, gy0 + 0.48, fz);
      dummy.rotation.set(0, k * 0.6, 0);
      dummy.scale.setScalar(0.85 + seeded(sIdx * 20 + k) * 0.4);
      dummy.updateMatrix();
      flowers.setMatrixAt(fIdx, dummy.matrix);
      col.set(flowerColors[(sIdx + k) % flowerColors.length]);
      flowers.setColorAt(fIdx, col);
      fIdx++;
    }
  });
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  flowers.computeBoundingSphere();
  g.add(flowers);

  // 4) DERMAGA KECIL DI TEPI AIR (Charming Waterfront Wooden Jetty extending Southwest into the Bay)
  const plankMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture(maxAnisotropy),
    roughness: 0.78,
  });
  const jettyGroup = new THREE.Group();
  jettyGroup.position.set(-46 * OUTSIDE_SCALE_FACTOR, 0, 62 * OUTSIDE_SCALE_FACTOR);
  const southPier = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.48, 36.0), plankMat);
  southPier.position.y = 0.26;
  southPier.castShadow = true;
  southPier.receiveShadow = true;
  const pierHead = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.5, 9.6), plankMat);
  pierHead.position.set(0, 0.28, 18.0);
  pierHead.castShadow = true;
  pierHead.receiveShadow = true;
  jettyGroup.add(southPier, pierHead);

  for (const sx of [-4.4, 4.4]) {
    for (const sz of [-14, -4, 6, 15, 22]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 2.2, 8), timberMat);
      bollard.position.set(sx, 0.45, sz);
      bollard.castShadow = true;
      jettyGroup.add(bollard);
    }
  }
  const pierLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.6, 8), ironMat);
  pierLampPole.position.set(-6.4, 2.5, 21.2);
  const pierLampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 10, 10),
    makeStdMat('#FEF08A', 0.2, 0.1, { emissive: '#F59E0B', emissiveIntensity: 1.0 }),
  );
  pierLampBulb.position.set(-6.4, 4.95, 21.2);
  jettyGroup.add(pierLampPole, pierLampBulb);
  g.add(jettyGroup);

  // 5) Curated Outer-Perimeter Trees ONLY (>80% fewer trees, varied sizes & light green / emerald / pine hues)
  g.add(
    buildInstancedIslandTrees(
      32,
      10,
      '#78350F',
      ['#86EFAC', '#4ADE80', '#10B981', '#16A34A', '#15803D', '#065F46'],
      false,
    ),
  );
  g.add(buildInstancedIslandTrees(12, 220, '#92400E', ['#15803D', '#22C55E', '#4ADE80'], true));
  g.add(buildCoastalRocksAndIslets('#78716C', '#22C55E', '#FDE68A'));

  return g;
}

/* ==================== BIOME 2: EMERALD RIVER & FARM (EXPLORER) ==================== */
function buildEmeraldFarmBiome(
  maxAnisotropy: number,
  anim: BiomeAnimatedRefs,
): THREE.Group {
  const g = new THREE.Group();

  // Rustic dirt/timber valley roads connecting all 4 districts
  const dirtRoadMat = makeStdMat('#B08968', 0.88, 0.02, {
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  DISTRICT_HIGHWAYS.forEach((seg) => addContouredRoadStrip(g, seg, dirtRoadMat));

  // Terraced Farmland Plots + Golden Wheat Rows distributed across the wide valley
  const soilTex = createFarmSoilTexture(maxAnisotropy);
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.92 });
  const farmPlots = [
    { wx: -44, wz: -18, w: 14, d: 10 },
    { wx: -44, wz: 4, w: 13, d: 9 },
    { wx: -20, wz: -28, w: 13, d: 9 },
    { wx: 52, wz: -22, w: 14, d: 10 },
    { wx: 52, wz: 28, w: 14, d: 10 },
    { wx: -18, wz: 48, w: 13, d: 9 },
  ];
  const wheatGeo = new THREE.BoxGeometry(0.22, 0.95, 0.22);
  const wheatMat = makeStdMat('#EAB308', 0.72);
  const wheat = new THREE.InstancedMesh(wheatGeo, wheatMat, farmPlots.length * 24);
  const dummy = new THREE.Object3D();
  let wIdx = 0;

  farmPlots.forEach((fp) => {
    const wy = Math.max(0, getGroundHeight(fp.wx, fp.wz));
    const plot = new THREE.Mesh(new THREE.BoxGeometry(fp.w, 0.35, fp.d), soilMat);
    plot.position.set(fp.wx, wy + 0.14, fp.wz);
    plot.receiveShadow = true;
    g.add(plot);

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        const px = fp.wx - fp.w * 0.4 + (c / 5) * (fp.w * 0.8);
        const pz = fp.wz - fp.d * 0.36 + (r / 3) * (fp.d * 0.72);
        dummy.position.set(px, wy + 0.72, pz);
        dummy.rotation.set(0, seeded(wIdx) * Math.PI, 0);
        dummy.scale.set(1, 0.85 + seeded(wIdx + 50) * 0.35, 1);
        dummy.updateMatrix();
        wheat.setMatrixAt(wIdx++, dummy.matrix);
      }
    }
  });
  wheat.instanceMatrix.needsUpdate = true;
  wheat.computeBoundingSphere();
  g.add(wheat);

  // Classic Gambrel-Roof Red Wooden Barn + Cylindrical Silver-Domed Silo on Northeast Farm Ridge
  const barnGroup = new THREE.Group();
  const barnY = Math.max(0, getGroundHeight(50, -40));
  barnGroup.position.set(50, barnY, -40);
  const barnRedMat = makeStdMat('#B91C1C', 0.72);
  const barnTrimWhite = makeStdMat('#F8FAFC', 0.62);
  const barnDarkRoof = makeStdMat('#78350F', 0.76);

  const barnWalls = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.6, 11.4), barnRedMat);
  barnWalls.position.y = 2.3;
  barnWalls.castShadow = true;
  barnWalls.receiveShadow = true;
  barnGroup.add(barnWalls);

  // Extruded true 5-point gambrel barn roof
  const gambrelShape = new THREE.Shape();
  gambrelShape.moveTo(-5.45, 0);
  gambrelShape.lineTo(-4.15, 2.65);
  gambrelShape.lineTo(0, 4.15);
  gambrelShape.lineTo(4.15, 2.65);
  gambrelShape.lineTo(5.45, 0);
  gambrelShape.closePath();
  const gambrelGeo = new THREE.ExtrudeGeometry(gambrelShape, { depth: 12.2, bevelEnabled: false });
  gambrelGeo.translate(0, 0, -6.1);
  const barnRoof = new THREE.Mesh(gambrelGeo, barnDarkRoof);
  barnRoof.position.y = 4.52;
  barnRoof.castShadow = true;
  barnGroup.add(barnRoof);

  // White X-braced Double Barn Doors + Hayloft Dormer & Hoist Beam
  const barnDoorBg = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.6, 0.22), makeStdMat('#991B1B', 0.75));
  barnDoorBg.position.set(0, 1.8, 5.74);
  const doorBorderT = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.24, 0.28), barnTrimWhite);
  doorBorderT.position.set(0, 3.6, 5.76);
  const doorBorderL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 0.28), barnTrimWhite);
  doorBorderL.position.set(-1.88, 1.8, 5.76);
  const doorBorderR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 0.28), barnTrimWhite);
  doorBorderR.position.set(1.88, 1.8, 5.76);
  const doorMid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.28), barnTrimWhite);
  doorMid.position.set(0, 1.8, 5.78);
  barnGroup.add(barnDoorBg, doorBorderT, doorBorderL, doorBorderR, doorMid);

  for (const side of [-1, 1]) {
    const cx = side * 0.94;
    const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.45, 0.28), barnTrimWhite);
    x1.position.set(cx, 1.8, 5.78);
    x1.rotation.z = 0.48;
    const x2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.45, 0.28), barnTrimWhite);
    x2.position.set(cx, 1.8, 5.78);
    x2.rotation.z = -0.48;
    barnGroup.add(x1, x2);
  }
  const loftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 0.24), barnTrimWhite);
  loftDoor.position.set(0, 5.75, 6.08);
  const hoistBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 1.9), barnDarkRoof);
  hoistBeam.position.set(0, 7.65, 6.45);
  barnGroup.add(loftDoor, hoistBeam);

  // Tall Cylindrical Farm Silo with Silver Metallic Dome Cap
  const siloTower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.25, 10.6, 14),
    makeStdMat('#E2E8F0', 0.6, 0.12),
  );
  siloTower.position.set(6.9, 5.3, -1.2);
  siloTower.castShadow = true;
  const siloDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.18, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    makeStdMat('#94A3B8', 0.28, 0.72),
  );
  siloDome.position.set(6.9, 10.6, -1.2);
  for (const ry of [2.5, 5.5, 8.5]) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(2.26, 2.26, 0.22, 14),
      makeStdMat('#475569', 0.4, 0.6),
    );
    band.position.set(6.9, ry, -1.2);
    barnGroup.add(band);
  }
  const barnLabel = createNameplateSprite('EMERALD BARN & SILO', '#FEF08A', 'rgba(153, 27, 27, 0.92)', 2.2, {
    kind: 'landmark',
    showRadius: 18.0,
  });
  barnLabel.position.set(1.5, 10.4, 2.0);
  barnGroup.add(siloTower, siloDome, barnLabel);
  g.add(barnGroup);

  // Animated Windmill with Stone Plinth & Timber Balcony on Northwest Valley Ridge
  const millGroup = new THREE.Group();
  const millY = Math.max(0, getGroundHeight(-48, -36));
  millGroup.position.set(-48, millY, -36);
  const millStoneBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.75, 3.35, 3.2, 8),
    makeStdMat('#78716C', 0.88),
  );
  millStoneBase.position.y = 1.6;
  millStoneBase.castShadow = true;
  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.7, 7.2, 8), makeStdMat('#FEF3C7', 0.72));
  millTower.position.y = 6.4;
  millTower.castShadow = true;
  const millBalcony = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 2.95, 0.35, 8),
    makeStdMat('#78350F', 0.8),
  );
  millBalcony.position.y = 3.25;
  const millDoor = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.0, 0.3), makeStdMat('#78350F', 0.8));
  millDoor.position.set(0, 1.0, 3.05);
  const millCap = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.55, 8), makeStdMat('#B45309', 0.72));
  millCap.position.y = 11.2;
  const bladesPivot = new THREE.Group();
  bladesPivot.position.set(0, 8.6, 2.05);
  const sailMat = makeStdMat('#F8FAFC', 0.6);
  const sparMat = makeStdMat('#78350F', 0.8);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.0, 0.14), sparMat);
    spar.position.y = 2.5;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.8, 0.08), sailMat);
    sail.position.set(0.62, 2.9, 0.04);
    blade.add(spar, sail);
    bladesPivot.add(blade);
  }
  anim.windmillBlades = bladesPivot;
  millGroup.add(millStoneBase, millTower, millBalcony, millDoor, millCap, bladesPivot);
  g.add(millGroup);

  // Wooden Fenced Horse & Chicken Corrals matching new district coordinates
  const fenceMat = makeStdMat('#92400E', 0.82);
  const hayMat = makeStdMat('#EAB308', 0.85);
  const addCorral = (cx: number, cz: number, w: number, d: number, labelText: string) => {
    const cg = new THREE.Group();
    const cy = Math.max(0, getGroundHeight(cx, cz));
    cg.position.set(cx, cy, cz);
    const rails = [
      [0, 0.85, -d / 2, w, 0.16, 0.16],
      [0, 0.45, -d / 2, w, 0.16, 0.16],
      [-w / 2, 0.85, 0, 0.16, 0.16, d],
      [w / 2, 0.85, 0, 0.16, 0.16, d],
      [-w / 2, 0.45, 0, 0.16, 0.16, d],
      [w / 2, 0.45, 0, 0.16, 0.16, d],
    ];
    rails.forEach(([x, y, z, rw, rh, rd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), fenceMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      cg.add(m);
    });
    const hay1 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.1, 8), hayMat);
    hay1.rotation.z = Math.PI / 2;
    hay1.position.set(-w * 0.25, 0.65, -d * 0.22);
    const sign = createNameplateSprite(labelText, '#FEF08A', 'rgba(120, 53, 15, 0.92)', 1.9, {
      kind: 'landmark',
      showRadius: 14.0,
    });
    sign.position.set(0, 2.3, -d / 2);
    cg.add(hay1, sign);
    g.add(cg);
  };
  const horsePos = gameToWorld(1830, 2520, 'outside');
  addCorral(horsePos.x, horsePos.z - 2.0, 10.5, 9.0, 'HORSE PASTURE');
  const chickenPos = gameToWorld(555, 2385, 'outside');
  addCorral(chickenPos.x - 1.5, chickenPos.z + 2.0, 7.0, 6.0, 'CHICKEN COOP');

  // Lush Valley Forest across the 3200 x 3200 terrain
  g.add(buildInstancedIslandTrees(110, 410, '#6B4423', ['#15803D', '#16A34A', '#65A30D'], false));
  g.add(buildCoastalRocksAndIslets('#64748B', '#15803D', '#D6D3D1'));

  return g;
}

/* ==================== BIOME 3: METRO SMART TOWN (ADVENTURER) ==================== */
function buildMetroTownBiome(
  maxAnisotropy: number,
  anim: BiomeAnimatedRefs,
): THREE.Group {
  const g = new THREE.Group();

  // Two-Lane Paved Asphalt Roads with Yellow Centerlines across all 4 districts!
  const asphaltH = createAsphaltRoadTexture(maxAnisotropy, true);
  const asphaltV = createAsphaltRoadTexture(maxAnisotropy, false);
  const roadMatH = new THREE.MeshStandardMaterial({
    map: asphaltH,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMatV = new THREE.MeshStandardMaterial({
    map: asphaltV,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  DISTRICT_HIGHWAYS.forEach((seg) =>
    addContouredRoadStrip(g, seg, seg.horizontal ? roadMatH : roadMatV),
  );

  // Zebra Crosswalk stripes at Central Hub & North Town Square intersections
  const stripeMat = makeStdMat('#F8FAFC', 0.65);
  for (const [gx, gy] of [
    [1600, 1440],
    [1600, 844],
    [1600, 2170],
  ]) {
    const interPos = gameToWorld(gx, gy, 'outside');
    const iy = Math.max(0, getGroundHeight(interPos.x, interPos.z));
    for (let i = -2; i <= 2; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.32), stripeMat);
      s.position.set(interPos.x - 2.6, iy + 0.08, interPos.z + i * 0.65);
      g.add(s);
    }
  }

  // Working 3D Traffic Lights at major Metro intersections
  const poleMat = makeStdMat('#334155', 0.4, 0.65);
  const housingMat = makeStdMat('#0F172A', 0.45, 0.4);
  const trafficSpots = [
    [1545, 1390],
    [1655, 1495],
    [1545, 895],
    [1655, 2125],
    [2495, 1495],
  ];
  trafficSpots.forEach(([gx, gy]) => {
    const c = gameToWorld(gx, gy, 'outside');
    const ty = Math.max(0, getGroundHeight(c.x, c.z));
    const tg = new THREE.Group();
    tg.position.set(c.x, ty, c.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.2, 8), poleMat);
    pole.position.y = 2.1;
    pole.castShadow = true;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.48), housingMat);
    box.position.y = 3.95;

    const redMat = makeStdMat('#EF4444', 0.25, 0.1, { emissive: '#EF4444', emissiveIntensity: 0.9 });
    const yellowMat = makeStdMat('#FACC15', 0.25, 0.1, { emissive: '#FACC15', emissiveIntensity: 0.1 });
    const greenMat = makeStdMat('#22C55E', 0.25, 0.1, { emissive: '#22C55E', emissiveIntensity: 0.1 });

    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), redMat);
    rBulb.position.set(0, 4.35, 0.24);
    const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), yellowMat);
    yBulb.position.set(0, 3.95, 0.24);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), greenMat);
    gBulb.position.set(0, 3.55, 0.24);

    anim.trafficLights.push({ redMat, yellowMat, greenMat });
    tg.add(pole, box, rBulb, yBulb, gBulb);
    g.add(tg);
  });

  // Central Metro Fountain Plaza at Central Hub (1485, 1345)
  const plazaCenter = gameToWorld(1475, 1335, 'outside');
  const plazaY = Math.max(0, getGroundHeight(plazaCenter.x, plazaCenter.z));
  const plazaBase = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.9, 0.18, 20),
    makeStdMat('#E2E8F0', 0.72),
  );
  plazaBase.position.set(plazaCenter.x, plazaY + 0.09, plazaCenter.z);
  plazaBase.receiveShadow = true;
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.9, 0.75, 16),
    makeStdMat('#94A3B8', 0.65),
  );
  basin.position.set(plazaCenter.x, plazaY + 0.46, plazaCenter.z);
  basin.castShadow = true;
  const fountainWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 0.15, 16),
    makeStdMat('#38BDF8', 0.15, 0.2, { emissive: '#0284C7', emissiveIntensity: 0.3 }),
  );
  fountainWater.position.set(plazaCenter.x, plazaY + 0.82, plazaCenter.z);
  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.65, 2.1, 10),
    makeStdMat('#CBD5E1', 0.55),
  );
  spire.position.set(plazaCenter.x, plazaY + 1.55, plazaCenter.z);
  const sprayGroup = new THREE.Group();
  sprayGroup.position.set(plazaCenter.x, plazaY + 2.65, plazaCenter.z);
  const dropMat = makeStdMat('#BAE6FD', 0.1, 0.1, {
    emissive: '#38BDF8',
    emissiveIntensity: 0.6,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), dropMat);
    drop.position.set(Math.cos(a) * 0.75, 0.15, Math.sin(a) * 0.75);
    sprayGroup.add(drop);
  }
  anim.fountainSpray = sprayGroup;
  g.add(plazaBase, basin, fountainWater, spire, sprayGroup);

  // Distinct Metro Transit Station with Vaulted Arched Glass-and-Steel Roof & Sleek Electric Train
  const stationGroup = new THREE.Group();
  const stY = Math.max(0, getGroundHeight(38, -46));
  stationGroup.position.set(38, stY, -46);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.7, 7.6), makeStdMat('#CBD5E1', 0.78));
  platform.position.y = 0.35;
  platform.receiveShadow = true;
  const safetyEdge = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.08, 0.35), makeStdMat('#FACC15', 0.55));
  safetyEdge.position.set(0, 0.72, 3.55);
  const archGlassMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
  });
  const steelMat = makeStdMat('#1E293B', 0.38, 0.72);
  const archRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.4, 15.6, 16, 1, true, 0, Math.PI),
    archGlassMat,
  );
  archRoof.rotation.z = Math.PI / 2;
  archRoof.position.y = 2.25;
  stationGroup.add(platform, safetyEdge, archRoof);
  for (const rx of [-7.5, -2.5, 2.5, 7.5]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.42, 0.16, 8, 18, Math.PI), steelMat);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, 2.25, 0);
    stationGroup.add(rib);
  }
  // Parked sleek modern metro train car at the platform
  const trainCar = new THREE.Mesh(new THREE.BoxGeometry(11.2, 2.35, 2.45), makeStdMat('#F8FAFC', 0.32, 0.28));
  trainCar.position.set(0, 1.9, -1.25);
  trainCar.castShadow = true;
  const trainStripe = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.42, 2.52), makeStdMat('#0284C7', 0.35, 0.2));
  trainStripe.position.set(0, 1.55, -1.25);
  const trainWind = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.75, 2.54),
    makeStdMat('#0F172A', 0.18, 0.5, { emissive: '#38BDF8', emissiveIntensity: 0.28 }),
  );
  trainWind.position.set(0, 2.35, -1.25);
  const stationLabel = createNameplateSprite('METRO TRANSIT STATION', '#E0F2FE', 'rgba(15, 23, 42, 0.92)', 2.4, {
    kind: 'landmark',
    showRadius: 22.0,
  });
  stationLabel.position.set(0, 7.4, 0);
  stationGroup.add(trainCar, trainStripe, trainWind, stationLabel);
  g.add(stationGroup);

  // Varied Multi-Story Modern Office Skyscrapers (Stepped, Slanted, Spire, Helipad silhouettes)
  const towerSpecs: Array<{
    wx: number;
    wz: number;
    w: number;
    h: number;
    d: number;
    col: string;
    win: string;
    style: 'stepped' | 'slanted' | 'spire' | 'helipad';
  }> = [
    { wx: -48, wz: -38, w: 8.5, h: 16.5, d: 8.5, col: '#3B82F6', win: '#BAE6FD', style: 'spire' },
    { wx: -56, wz: -4, w: 7.8, h: 13.5, d: 9.0, col: '#64748B', win: '#FEF08A', style: 'slanted' },
    { wx: -58, wz: 34, w: 8.6, h: 14.5, d: 7.8, col: '#0EA5E9', win: '#E0F2FE', style: 'stepped' },
    { wx: -8, wz: -62, w: 10.5, h: 19.5, d: 8.0, col: '#4F46E5', win: '#FDE047', style: 'spire' },
    { wx: 18, wz: -60, w: 9.0, h: 16.0, d: 8.0, col: '#2563EB', win: '#BAE6FD', style: 'helipad' },
    { wx: 56, wz: -36, w: 8.5, h: 15.0, d: 8.5, col: '#0D9488', win: '#CCFBF1', style: 'slanted' },
    { wx: 62, wz: 18, w: 9.0, h: 17.0, d: 8.2, col: '#475569', win: '#38BDF8', style: 'stepped' },
    { wx: -24, wz: 60, w: 8.4, h: 14.0, d: 8.0, col: '#334155', win: '#FEF08A', style: 'helipad' },
  ];
  towerSpecs.forEach((t) => {
    const ty = Math.max(0, getGroundHeight(t.wx, t.wz));
    const tg = new THREE.Group();
    tg.position.set(t.wx, ty, t.wz);
    const body = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), makeStdMat(t.col, 0.45, 0.25));
    body.position.y = t.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    tg.add(body);

    const winMat = makeStdMat(t.win, 0.15, 0.35, { emissive: t.win, emissiveIntensity: 0.35 });
    for (let fl = 2.4; fl < t.h - 1.2; fl += 2.3) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.16, 0.95, t.d + 0.16), winMat);
      band.position.y = fl;
      tg.add(band);
    }

    if (t.style === 'stepped') {
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.72, 2.8, t.d * 0.72), makeStdMat(t.col, 0.4, 0.3));
      tier1.position.y = t.h + 1.4;
      const tierBand = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.75, 0.65, t.d * 0.75), winMat);
      tierBand.position.y = t.h + 1.5;
      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.45, 1.8, t.d * 0.45), makeStdMat('#F8FAFC', 0.35, 0.35));
      tier2.position.y = t.h + 3.6;
      tg.add(tier1, tierBand, tier2);
    } else if (t.style === 'slanted') {
      const wedge = new THREE.Shape();
      wedge.moveTo(-t.w / 2, 0);
      wedge.lineTo(t.w / 2, 0);
      wedge.lineTo(t.w / 2, 3.6);
      wedge.closePath();
      const wGeo = new THREE.ExtrudeGeometry(wedge, { depth: t.d, bevelEnabled: false });
      wGeo.translate(0, 0, -t.d / 2);
      const crown = new THREE.Mesh(wGeo, makeStdMat('#0F172A', 0.3, 0.55));
      crown.position.y = t.h;
      tg.add(crown);
    } else if (t.style === 'spire') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(t.w * 0.65, 1.8, t.d * 0.65), makeStdMat('#F8FAFC', 0.4, 0.3));
      cap.position.y = t.h + 0.9;
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 5.5, 8), makeStdMat('#E2E8F0', 0.25, 0.8));
      needle.position.y = t.h + 4.4;
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        makeStdMat('#EF4444', 0.2, 0.1, { emissive: '#EF4444', emissiveIntensity: 1.0 }),
      );
      beacon.position.y = t.h + 7.25;
      tg.add(cap, needle, beacon);
    } else {
      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.5, 0.45, t.d + 0.5), makeStdMat('#F8FAFC', 0.4, 0.3));
      roofTrim.position.y = t.h + 0.22;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.8, 0.26, 16),
        makeStdMat('#1E293B', 0.55, 0.25),
      );
      pad.position.y = t.h + 0.55;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.12, 8, 20),
        makeStdMat('#38BDF8', 0.2, 0.4, { emissive: '#38BDF8', emissiveIntensity: 0.7 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = t.h + 0.7;
      tg.add(roofTrim, pad, ring);
    }
    g.add(tg);
  });

  // Manicured urban park trees & modern seawall boulders
  g.add(buildInstancedIslandTrees(78, 710, '#57534E', ['#10B981', '#059669', '#34D399'], false));
  g.add(buildCoastalRocksAndIslets('#64748B', '#10B981', '#CBD5E1'));

  return g;
}

/* ==================== BIOME 4: SKY INNOVATION CITADEL (PRO) ==================== */
function buildSkyCitadelBiome(
  maxAnisotropy: number,
  anim: BiomeAnimatedRefs,
): THREE.Group {
  const g = new THREE.Group();

  // Luminous Futuristic Walkways & Energy Grid Tiles connecting all 4 districts
  const tileTex = createCitadelTileTexture(maxAnisotropy);
  const tileMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.35,
    metalness: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  DISTRICT_HIGHWAYS.forEach((seg) => addContouredRoadStrip(g, seg, tileMat));

  // Glowing Cyan-Gold Light Bridges spanning the river sky-chasm!
  const lightBridgeMat = makeStdMat('#38BDF8', 0.15, 0.3, {
    emissive: '#38BDF8',
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.84,
  });
  const goldTrimMat = makeStdMat('#FACC15', 0.22, 0.85, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.35,
  });
  for (const bz of [-30, 48]) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.16, 3.6), lightBridgeMat);
    bridge.position.set(RIVER_CENTER_WX, 0.32, bz);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 0.16), goldTrimMat);
    railL.position.set(RIVER_CENTER_WX, 0.95, bz - 1.75);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 0.16), goldTrimMat);
    railR.position.set(RIVER_CENTER_WX, 0.95, bz + 1.75);
    g.add(bridge, railL, railR);
  }

  // Grand Victory Monument on the Northern Citadel Overlook (Mission 100 Celebration Landmark!)
  const monGroup = new THREE.Group();
  const monY = Math.max(0, getGroundHeight(0, -64));
  monGroup.position.set(0, monY, -64);

  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10.5, 0.9, 8), makeStdMat('#F8FAFC', 0.35, 0.2));
  plinth1.position.y = 0.45;
  plinth1.receiveShadow = true;
  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.8, 0.9, 8), makeStdMat('#E2E8F0', 0.3, 0.25));
  plinth2.position.y = 1.35;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 2.5, 14.5, 6), makeStdMat('#FFFFFF', 0.25, 0.4));
  obelisk.position.y = 8.9;
  obelisk.castShadow = true;
  const goldBands = [4.0, 7.8, 11.6];
  goldBands.forEach((by) => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.45, 6), goldTrimMat);
    band.position.y = by;
    monGroup.add(band);
  });

  const haloGroup = new THREE.Group();
  haloGroup.position.y = 17.5;
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 10, 28), goldTrimMat);
  haloRing.rotation.x = Math.PI / 3;
  const starCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.55),
    makeStdMat('#FEF08A', 0.15, 0.6, { emissive: '#FACC15', emissiveIntensity: 0.95 }),
  );
  haloGroup.add(haloRing, starCore);
  anim.citadelHalo = haloGroup;

  const monLabel = createNameplateSprite('VICTORY MONUMENT · PRO', '#FEF08A', 'rgba(49, 46, 129, 0.92)', 2.8, {
    kind: 'landmark',
    showRadius: 28.0,
    screenSize: 0.036,
  });
  monLabel.position.set(0, 20.8, 0);
  monGroup.add(plinth1, plinth2, obelisk, haloGroup, monLabel);
  g.add(monGroup);

  // Futuristic Sky Research Lab & Domed Observatory on Northwest Sky Ridge
  const labGroup = new THREE.Group();
  const labY = Math.max(0, getGroundHeight(-46, -44));
  labGroup.position.set(-46, labY, -44);
  const labBase = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 8.0, 3.6, 16),
    makeStdMat('#F8FAFC', 0.32, 0.22),
  );
  labBase.position.y = 1.8;
  labBase.castShadow = true;
  const labGlassBand = new THREE.Mesh(
    new THREE.CylinderGeometry(7.35, 7.35, 1.35, 16),
    lightBridgeMat,
  );
  labGlassBand.position.y = 2.4;
  const labDome = new THREE.Mesh(
    new THREE.SphereGeometry(6.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    makeStdMat('#E0F2FE', 0.18, 0.35, { emissive: '#38BDF8', emissiveIntensity: 0.24 }),
  );
  labDome.position.y = 3.5;
  const labDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 7.2), makeStdMat('#E2E8F0', 0.3, 0.35));
  labDeck.position.set(0, 2.8, 7.8);
  const labRingPivot = new THREE.Group();
  labRingPivot.position.y = 9.8;
  const labOrbitRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.18, 10, 28), goldTrimMat);
  labOrbitRing.rotation.x = Math.PI / 2.4;
  labRingPivot.add(labOrbitRing);
  anim.citadelTechRings.push(labRingPivot);
  const labLabel = createNameplateSprite('SKY RESEARCH LAB', '#E0F2FE', 'rgba(30, 58, 138, 0.92)', 2.4, {
    kind: 'landmark',
    showRadius: 24.0,
  });
  labLabel.position.set(0, 12.6, 0);
  labGroup.add(labBase, labGlassBand, labDome, labDeck, labRingPivot, labLabel);
  g.add(labGroup);

  // Twin Tapered Crystalline Innovation Spires on the Eastern Ridge
  for (const [sx, sz] of [
    [56, -42],
    [58, 42],
  ]) {
    const sy = Math.max(0, getGroundHeight(sx, sz));
    const spGroup = new THREE.Group();
    spGroup.position.set(sx, sy, sz);
    const spBase = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.8, 2.2, 6), makeStdMat('#F1F5F9', 0.32, 0.25));
    spBase.position.y = 1.1;
    const spShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.2, 13.5, 6), makeStdMat('#FFFFFF', 0.25, 0.38));
    spShaft.position.y = 8.9;
    spShaft.castShadow = true;
    const spConduit = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 3.35, 11.2, 6), lightBridgeMat);
    spConduit.position.y = 8.4;
    const spCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.85),
      makeStdMat('#FEF08A', 0.12, 0.55, { emissive: '#FACC15', emissiveIntensity: 0.85 }),
    );
    spCrystal.position.y = 17.6;
    spGroup.add(spBase, spShaft, spConduit, spCrystal);
    g.add(spGroup);
  }

  // Futuristic Tech Gardens with Rotating Holographic Rings across all 4 quadrants
  const techSpots = [
    [-42, -32],
    [52, -30],
    [-46, 10],
    [54, 30],
    [-22, 52],
    [12, 12],
  ];
  techSpots.forEach(([tx, tz]) => {
    const ty = Math.max(0, getGroundHeight(tx, tz));
    const pod = new THREE.Group();
    pod.position.set(tx, ty, tz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.0, 0.6, 12), makeStdMat('#F1F5F9', 0.35, 0.25));
    base.position.y = 0.3;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.25), lightBridgeMat);
    core.position.y = 2.7;
    const ringPivot = new THREE.Group();
    ringPivot.position.y = 2.7;
    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.1, 8, 24), goldTrimMat);
    holoRing.rotation.x = Math.PI / 2.6;
    ringPivot.add(holoRing);
    anim.citadelTechRings.push(ringPivot);
    pod.add(base, core, ringPivot);
    g.add(pod);
  });

  // Billowing Cloud Sea surrounding the vast 3200 x 3200 Sky Citadel highland!
  const cloudDriftGroup = new THREE.Group();
  const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
  const cloudMat = makeStdMat('#FFF7ED', 0.9, 0.0, {
    emissive: '#FDBA74',
    emissiveIntensity: 0.16,
  });
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, 76);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 76; i++) {
    const a = (i / 76) * Math.PI * 2 + seeded(i + 5) * 0.2;
    const dist = 1.07 + seeded(i + 33) * 0.72;
    const cx = Math.cos(a) * ISLAND_RX * dist;
    const cz = Math.sin(a) * ISLAND_RZ * dist;
    const cy = -2.6 + seeded(i + 77) * 4.8;
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, seeded(i + 19) * Math.PI, 0);
    dummy.scale.set(
      9.5 + seeded(i + 91) * 12.5,
      2.6 + seeded(i + 101) * 2.8,
      8.5 + seeded(i + 123) * 10.5,
    );
    dummy.updateMatrix();
    clouds.setMatrixAt(i, dummy.matrix);
  }
  clouds.instanceMatrix.needsUpdate = true;
  clouds.computeBoundingSphere();
  cloudDriftGroup.add(clouds);
  anim.cloudDriftGroup = cloudDriftGroup;
  g.add(cloudDriftGroup);

  // Crystal glowing sky-trees across the highland terraces
  g.add(buildInstancedIslandTrees(84, 910, '#E2E8F0', ['#38BDF8', '#A78BFA', '#FACC15'], false));

  return g;
}

export function buildAllFourBiomes(maxAnisotropy: number): FourBiomesBundle {
  const animated: BiomeAnimatedRefs = {
    windmillBlades: null,
    trafficLights: [],
    spawnFountainSpray: null,
    fountainSpray: null,
    citadelHalo: null,
    citadelTechRings: [],
    cloudDriftGroup: null,
  };

  const groups: Record<WorldRegionId, THREE.Group> = {
    spawn_island: buildSpawnIslandBiome(maxAnisotropy, animated),
    emerald_river: buildEmeraldFarmBiome(maxAnisotropy, animated),
    metro_town: buildMetroTownBiome(maxAnisotropy, animated),
    sky_citadel: buildSkyCitadelBiome(maxAnisotropy, animated),
  };

  return { groups, animated };
}

export function updateBiomeAnimations(
  anim: BiomeAnimatedRefs,
  regionId: WorldRegionId,
  timeSec: number,
  dt: number,
): void {
  if (anim.spawnFountainSpray) {
    anim.spawnFountainSpray.rotation.y = timeSec * 1.9;
    anim.spawnFountainSpray.position.y = 8.15 + Math.sin(timeSec * 5.2) * 0.28;
  }
  if (regionId === 'emerald_river' && anim.windmillBlades) {
    anim.windmillBlades.rotation.z -= dt * 1.15;
  } else if (regionId === 'metro_town') {
    const phase = Math.floor(timeSec / 3.2) % 3;
    anim.trafficLights.forEach((tl, idx) => {
      const p = (phase + (idx % 2)) % 3;
      tl.greenMat.emissiveIntensity = p === 0 ? 1.0 : 0.08;
      tl.yellowMat.emissiveIntensity = p === 1 ? 1.0 : 0.08;
      tl.redMat.emissiveIntensity = p === 2 ? 1.0 : 0.08;
    });
    if (anim.fountainSpray) {
      anim.fountainSpray.rotation.y = timeSec * 1.8;
      anim.fountainSpray.position.y = 2.6 + Math.sin(timeSec * 6) * 0.14;
    }
  } else if (regionId === 'sky_citadel') {
    if (anim.citadelHalo) {
      anim.citadelHalo.rotation.y = timeSec * 1.25;
      anim.citadelHalo.position.y = 17.5 + Math.sin(timeSec * 2.2) * 0.35;
    }
    anim.citadelTechRings.forEach((ring, i) => {
      ring.rotation.y = timeSec * (1.2 + i * 0.15);
      ring.rotation.z = Math.sin(timeSec * 1.5 + i) * 0.35;
    });
    if (anim.cloudDriftGroup) {
      anim.cloudDriftGroup.rotation.y = timeSec * 0.014;
    }
  }
}
