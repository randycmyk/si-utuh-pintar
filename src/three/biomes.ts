import * as THREE from 'three';
import { WorldRegionId } from '../types/game';
import {
  gameToWorld,
  getGroundHeight,
  getOrganicCoastFactor,
  ISLAND_RX,
  ISLAND_RZ,
  RIVER_CENTER_WX,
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

/** Helper to populate instanced outer ring trees/rocks safely on organic hills */
function buildInstancedOuterTrees(
  count: number,
  seedOffset: number,
  trunkHex: string,
  canopyColors: string[],
  isPalm = false,
): THREE.Group {
  const g = new THREE.Group();
  const trunkGeo = isPalm
    ? new THREE.CylinderGeometry(0.18, 0.34, 4.2, 6)
    : new THREE.BoxGeometry(0.68, 2.4, 0.68);
  const canopyGeo = isPalm
    ? new THREE.ConeGeometry(2.2, 1.3, 6)
    : new THREE.BoxGeometry(2.65, 1.9, 2.65);

  const trunkMat = makeStdMat(trunkHex, 0.85, 0.02);
  const canopyMat = makeStdMat('#FFFFFF', 0.72, 0.02);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
  trunks.castShadow = true;
  trunks.receiveShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  let placed = 0;
  for (let i = 0; i < count * 3 && placed < count; i++) {
    const angle = seeded(i + seedOffset) * Math.PI * 2;
    const coast = getOrganicCoastFactor(angle);
    const rFrac = 0.64 + seeded(i + seedOffset + 71) * 0.25;
    const wx = Math.cos(angle) * ISLAND_RX * coast * rFrac;
    const wz = Math.sin(angle) * ISLAND_RZ * coast * rFrac;

    // Keep river channel clear
    if (Math.abs(wx - RIVER_CENTER_WX) < 5.6) continue;
    // Keep north monument / south pier corridors clear
    if (Math.abs(wx) < 6 && Math.abs(wz) > 28) continue;

    const wy = getGroundHeight(wx, wz);
    if (wy < -0.1) continue;

    const sc = 0.82 + seeded(i + seedOffset + 193) * 0.42;
    const yaw = seeded(i + seedOffset + 317) * Math.PI * 2;

    dummy.position.set(wx, wy + (isPalm ? 2.0 * sc : 1.15 * sc), wz);
    dummy.rotation.set(isPalm ? 0.14 : 0, yaw, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(wx, wy + (isPalm ? 4.15 * sc : 2.95 * sc), wz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    canopies.setMatrixAt(placed, dummy.matrix);

    color.set(canopyColors[placed % canopyColors.length]);
    canopies.setColorAt(placed, color);
    placed++;
  }

  trunks.count = placed;
  canopies.count = placed;
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();

  g.add(trunks, canopies);
  return g;
}

/** Instanced coastal rocks & distant scenic islets (eliminates empty sea horizon) */
function buildCoastalRocksAndIslets(
  rockColor: string,
  isletGrassColor: string,
  sandColor: string,
): THREE.Group {
  const g = new THREE.Group();
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const rockMat = makeStdMat(rockColor, 0.88, 0.04);
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 36);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + seeded(i + 12) * 0.14;
    const coast = getOrganicCoastFactor(a);
    const r = 0.94 + seeded(i + 88) * 0.12;
    const wx = Math.cos(a) * ISLAND_RX * coast * r;
    const wz = Math.sin(a) * ISLAND_RZ * coast * r;
    const sx = 0.9 + seeded(i + 201) * 1.9;
    const sy = 0.55 + seeded(i + 245) * 1.05;
    const sz = 0.9 + seeded(i + 299) * 1.7;
    dummy.position.set(wx, -0.35 + sy * 0.35, wz);
    dummy.rotation.set(seeded(i) * 0.4, seeded(i + 5) * Math.PI, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  g.add(rocks);

  // 7 surrounding scenic mini-islets in the outer bay for natural horizon depth
  const sandMat = makeStdMat(sandColor, 0.88);
  const grassMat = makeStdMat(isletGrassColor, 0.8);
  const isletAngles = [0.35, 1.15, 2.05, 2.95, 3.85, 4.75, 5.55];
  isletAngles.forEach((ang, idx) => {
    const distX = ISLAND_RX * (1.42 + (idx % 2) * 0.24);
    const distZ = ISLAND_RZ * (1.42 + ((idx + 1) % 2) * 0.24);
    const ix = Math.cos(ang) * distX;
    const iz = Math.sin(ang) * distZ;
    const rad = 7.5 + (idx % 3) * 3.5;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.85, rad * 1.15, 1.8, 9), sandMat);
    base.position.set(ix, -1.0, iz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.52, rad * 0.8, 1.6, 9), grassMat);
    cap.position.set(ix, 0.4, iz);
    g.add(base, cap);
  });

  return g;
}

/* ==================== BIOME 1: SPAWN ISLAND (NOOB) ==================== */
function buildSpawnIslandBiome(maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();

  // Warm coastal village paving roads
  const pavingTex = createRoadTexture(maxAnisotropy);
  const pavingMat = new THREE.MeshStandardMaterial({
    map: pavingTex,
    roughness: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const addPath = (gx: number, gy: number, gw: number, gh: number) => {
    const c = gameToWorld(gx + gw / 2, gy + gh / 2, 'outside');
    const m = new THREE.Mesh(new THREE.BoxGeometry(gw * 0.05, 0.08, gh * 0.05), pavingMat);
    m.position.set(c.x, 0.04, c.z);
    m.receiveShadow = true;
    g.add(m);
  };
  addPath(175, 522, 755, 68);
  addPath(310, 415, 70, 140);
  addPath(644, 245, 68, 290);
  addPath(172, 570, 62, 235);
  addPath(1050, 522, 310, 68);

  // Colorful Flower Gardens (Instanced blossoms + timber garden beds)
  const gardenSpots = [
    { gx: 295, gy: 640, w: 4.6, d: 2.2 },
    { gx: 515, gy: 460, w: 5.0, d: 2.4 },
    { gx: 525, gy: 635, w: 5.2, d: 2.2 },
    { gx: 760, gy: 455, w: 4.4, d: 2.2 },
    { gx: 1120, gy: 450, w: 5.4, d: 2.6 },
    { gx: 1120, gy: 640, w: 5.4, d: 2.6 },
  ];
  const borderMat = makeStdMat('#78350F', 0.85);
  const soilMat = makeStdMat('#5C3A21', 0.92);
  const flowerColors = ['#F43F5E', '#FACC15', '#EC4899', '#38BDF8', '#FB923C', '#A855F7'];
  const flowerGeo = new THREE.BoxGeometry(0.28, 0.24, 0.28);
  const flowerMat = makeStdMat('#FFFFFF', 0.55);
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, gardenSpots.length * 16);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let fIdx = 0;

  gardenSpots.forEach((spot, sIdx) => {
    const c = gameToWorld(spot.gx, spot.gy, 'outside');
    const bed = new THREE.Mesh(new THREE.BoxGeometry(spot.w, 0.22, spot.d), borderMat);
    bed.position.set(c.x, 0.11, c.z);
    bed.receiveShadow = true;
    const dirt = new THREE.Mesh(new THREE.BoxGeometry(spot.w - 0.35, 0.24, spot.d - 0.35), soilMat);
    dirt.position.set(c.x, 0.12, c.z);
    g.add(bed, dirt);

    for (let k = 0; k < 16; k++) {
      const fx = c.x - (spot.w - 0.7) / 2 + ((k % 8) / 7) * (spot.w - 0.7);
      const fz = c.z + (k < 8 ? -spot.d * 0.22 : spot.d * 0.22);
      dummy.position.set(fx, 0.35, fz);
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

  // Warm Glowing Coastal Village Lantern Posts & Wooden Benches
  const postMat = makeStdMat('#451A03', 0.85);
  const lanternMat = makeStdMat('#FEF08A', 0.2, 0.1, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.85,
  });
  const lanternCoords = [
    [350, 505],
    [520, 505],
    [710, 505],
    [225, 625],
    [625, 315],
    [860, 720],
    [1085, 505],
  ];
  lanternCoords.forEach(([gx, gy]) => {
    const c = gameToWorld(gx, gy, 'outside');
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 2.8, 6), postMat);
    pole.position.set(c.x, 1.4, c.z);
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.12), postMat);
    arm.position.set(c.x + 0.3, 2.68, c.z);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), lanternMat);
    bulb.position.set(c.x + 0.56, 2.42, c.z);
    g.add(pole, arm, bulb);
  });

  // Extra Wooden Coastal Pier extending South-West into the bay + moored sail/fishing boat
  const plankMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture(maxAnisotropy),
    roughness: 0.78,
  });
  const southPier = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.26, 9.5), plankMat);
  southPier.position.set(-22, 0.15, 45.5);
  southPier.castShadow = true;
  southPier.receiveShadow = true;
  g.add(southPier);

  // Dense coastal palms & lush green village trees on the expanded organic hills
  g.add(buildInstancedOuterTrees(38, 10, '#78350F', ['#22C55E', '#16A34A', '#4ADE80'], false));
  g.add(buildInstancedOuterTrees(22, 220, '#92400E', ['#15803D', '#22C55E'], true));
  g.add(buildCoastalRocksAndIslets('#78716C', '#22C55E', '#FDE68A'));

  return g;
}

/* ==================== BIOME 2: EMERALD RIVER & FARM (EXPLORER) ==================== */
function buildEmeraldFarmBiome(
  maxAnisotropy: number,
  anim: BiomeAnimatedRefs,
): THREE.Group {
  const g = new THREE.Group();

  // Rustic dirt/timber valley roads
  const dirtRoadMat = makeStdMat('#B08968', 0.88);
  const addDirtRoad = (gx: number, gy: number, gw: number, gh: number) => {
    const c = gameToWorld(gx + gw / 2, gy + gh / 2, 'outside');
    const m = new THREE.Mesh(new THREE.BoxGeometry(gw * 0.05, 0.06, gh * 0.05), dirtRoadMat);
    m.position.set(c.x, 0.03, c.z);
    m.receiveShadow = true;
    g.add(m);
  };
  addDirtRoad(185, 522, 745, 66);
  addDirtRoad(644, 245, 68, 290);
  addDirtRoad(172, 570, 62, 235);
  addDirtRoad(1050, 522, 340, 66);

  // Branching River Tributaries curving west & east off the main river!
  const waterMat = makeStdMat('#0EA5E9', 0.15, 0.18, {
    emissive: '#0284C7',
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.88,
  });
  const eastBranch = new THREE.Mesh(new THREE.PlaneGeometry(34, 4.4), waterMat);
  eastBranch.rotation.x = -Math.PI / 2;
  eastBranch.rotation.z = -0.22;
  eastBranch.position.set(32, -0.02, -16);
  const westBranch = new THREE.Mesh(new THREE.PlaneGeometry(32, 4.0), waterMat);
  westBranch.rotation.x = -Math.PI / 2;
  westBranch.rotation.z = 0.25;
  westBranch.position.set(-4, -0.02, -27);
  g.add(eastBranch, westBranch);

  // Long Arched Wooden Valley Footbridge over the eastern tributary
  const plankMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture(maxAnisotropy),
    roughness: 0.8,
  });
  const railMat = makeStdMat('#78350F', 0.85);
  const addLongBridge = (wx: number, wz: number, rotY: number) => {
    const bg = new THREE.Group();
    bg.position.set(wx, 0.2, wz);
    bg.rotation.y = rotY;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 11.5), plankMat);
    deck.castShadow = true;
    deck.receiveShadow = true;
    bg.add(deck);
    for (const sx of [-1.65, 1.65]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 11.4), railMat);
      rail.position.set(sx, 0.9, 0);
      bg.add(rail);
      for (let z = -5; z <= 5; z += 2.5) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 0.22), railMat);
        post.position.set(sx, 0.5, z);
        bg.add(post);
      }
    }
    g.add(bg);
  };
  addLongBridge(28, -15, -0.22);
  addLongBridge(-2, -26.5, 0.25);

  // Terraced Farmland Plots + Golden Wheat & Pumpkin Rows
  const soilTex = createFarmSoilTexture(maxAnisotropy);
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.92 });
  const farmPlots = [
    { wx: -36, wz: -8, w: 12, d: 9 },
    { wx: -36, wz: 12, w: 11, d: 8 },
    { wx: 36, wz: 16, w: 13, d: 9 },
    { wx: 34, wz: -2, w: 11, d: 8 },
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

  // Classic Red Wooden Barn + Spinning Windmill on East Farm Ridge
  const barnGroup = new THREE.Group();
  const barnY = Math.max(0, getGroundHeight(40, -24));
  barnGroup.position.set(40, barnY, -24);
  const barnWalls = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.8, 10.5), makeStdMat('#B91C1C', 0.72));
  barnWalls.position.y = 2.4;
  barnWalls.castShadow = true;
  const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.2, 4), makeStdMat('#78350F', 0.78));
  barnRoof.position.y = 6.4;
  barnRoof.rotation.y = Math.PI / 4;
  barnRoof.castShadow = true;
  const barnDoor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 0.25), makeStdMat('#F8FAFC', 0.65));
  barnDoor.position.set(0, 1.7, 5.3);
  barnGroup.add(barnWalls, barnRoof, barnDoor);
  g.add(barnGroup);

  // Animated Windmill beside the Barn
  const millGroup = new THREE.Group();
  const millY = Math.max(0, getGroundHeight(-42, -22));
  millGroup.position.set(-42, millY, -22);
  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.5, 8.8, 8), makeStdMat('#FEF3C7', 0.72));
  millTower.position.y = 4.4;
  millTower.castShadow = true;
  const millCap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.2, 8), makeStdMat('#B45309', 0.72));
  millCap.position.y = 9.9;
  const bladesPivot = new THREE.Group();
  bladesPivot.position.set(0, 7.6, 1.85);
  const sailMat = makeStdMat('#F8FAFC', 0.6);
  const sparMat = makeStdMat('#78350F', 0.8);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.4, 0.14), sparMat);
    spar.position.y = 2.2;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.3, 0.08), sailMat);
    sail.position.set(0.55, 2.6, 0.04);
    blade.add(spar, sail);
    bladesPivot.add(blade);
  }
  anim.windmillBlades = bladesPivot;
  millGroup.add(millTower, millCap, bladesPivot);
  g.add(millGroup);

  // Wooden Fenced Horse & Chicken Corrals + Golden Hay Bales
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
      showRadius: 12.5,
    });
    sign.position.set(0, 2.3, -d / 2);
    cg.add(hay1, sign);
    g.add(cg);
  };
  const horsePos = gameToWorld(1205, 410, 'outside');
  addCorral(horsePos.x, horsePos.z, 9.5, 8.5, 'HORSE CORRAL');
  const chickenPos = gameToWorld(270, 660, 'outside');
  addCorral(chickenPos.x + 2.5, chickenPos.z + 5.5, 6.5, 5.5, 'CHICKEN COOP');

  // Terraced Green Hills & Lush Valley Forest
  g.add(buildInstancedOuterTrees(48, 410, '#6B4423', ['#15803D', '#16A34A', '#65A30D'], false));
  g.add(buildCoastalRocksAndIslets('#64748B', '#15803D', '#D6D3D1'));

  return g;
}

/* ==================== BIOME 3: METRO SMART TOWN (ADVENTURER) ==================== */
function buildMetroTownBiome(
  maxAnisotropy: number,
  anim: BiomeAnimatedRefs,
): THREE.Group {
  const g = new THREE.Group();

  // Two-Lane Paved Asphalt Roads with Yellow Centerlines & Concrete Sidewalks!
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

  const addAsphalt = (gx: number, gy: number, gw: number, gh: number, horizontal: boolean) => {
    const c = gameToWorld(gx + gw / 2, gy + gh / 2, 'outside');
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(gw * 0.05, 0.1, gh * 0.05),
      horizontal ? roadMatH : roadMatV,
    );
    m.position.set(c.x, 0.05, c.z);
    m.receiveShadow = true;
    g.add(m);
  };
  // Main East-West 2-lane avenue + North-South avenues
  addAsphalt(140, 514, 790, 84, true);
  addAsphalt(1050, 514, 340, 84, true);
  addAsphalt(304, 410, 78, 120, false);
  addAsphalt(640, 240, 78, 286, false);
  addAsphalt(166, 588, 76, 220, false);

  // Zebra Crosswalk stripes at main intersection
  const stripeMat = makeStdMat('#F8FAFC', 0.65);
  const interPos = gameToWorld(678, 556, 'outside');
  for (let i = -2; i <= 2; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.32), stripeMat);
    s.position.set(interPos.x - 2.6, 0.06, interPos.z + i * 0.65);
    g.add(s);
  }

  // Working 3D Traffic Lights (Animated Red / Yellow / Green)
  const poleMat = makeStdMat('#334155', 0.4, 0.65);
  const housingMat = makeStdMat('#0F172A', 0.45, 0.4);
  const trafficSpots = [
    [625, 505],
    [735, 608],
    [290, 505],
    [400, 608],
  ];
  trafficSpots.forEach(([gx, gy]) => {
    const c = gameToWorld(gx, gy, 'outside');
    const tg = new THREE.Group();
    tg.position.set(c.x, 0, c.z);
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

  // Central Fountain Plaza (between Town Market, Smart School, and Main Avenue)
  const plazaCenter = gameToWorld(505, 420, 'outside');
  const plazaBase = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.9, 0.18, 20),
    makeStdMat('#E2E8F0', 0.72),
  );
  plazaBase.position.set(plazaCenter.x, 0.09, plazaCenter.z);
  plazaBase.receiveShadow = true;
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.9, 0.75, 16),
    makeStdMat('#94A3B8', 0.65),
  );
  basin.position.set(plazaCenter.x, 0.46, plazaCenter.z);
  basin.castShadow = true;
  const fountainWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 0.15, 16),
    makeStdMat('#38BDF8', 0.15, 0.2, { emissive: '#0284C7', emissiveIntensity: 0.3 }),
  );
  fountainWater.position.set(plazaCenter.x, 0.82, plazaCenter.z);
  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.65, 2.1, 10),
    makeStdMat('#CBD5E1', 0.55),
  );
  spire.position.set(plazaCenter.x, 1.55, plazaCenter.z);
  const sprayGroup = new THREE.Group();
  sprayGroup.position.set(plazaCenter.x, 2.65, plazaCenter.z);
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

  // Multi-Story Modern Towers around the outer Metro Ring!
  const towerSpecs = [
    { wx: -38, wz: -20, w: 7.5, h: 14, d: 7.5, col: '#3B82F6', win: '#BAE6FD' },
    { wx: -42, wz: 4, w: 6.8, h: 11.5, d: 8.2, col: '#64748B', win: '#FEF08A' },
    { wx: -34, wz: 28, w: 8.0, h: 13, d: 6.8, col: '#0EA5E9', win: '#E0F2FE' },
    { wx: 0, wz: -34, w: 9.5, h: 16.5, d: 7.0, col: '#4F46E5', win: '#FDE047' },
    { wx: 38, wz: -22, w: 7.5, h: 12.5, d: 7.5, col: '#0D9488', win: '#CCFBF1' },
    { wx: 42, wz: 20, w: 8.2, h: 14.5, d: 7.2, col: '#475569', win: '#38BDF8' },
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

    // Illuminated modern window bands
    const winMat = makeStdMat(t.win, 0.15, 0.35, { emissive: t.win, emissiveIntensity: 0.35 });
    for (let fl = 2.4; fl < t.h - 1.2; fl += 2.3) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.16, 0.95, t.d + 0.16), winMat);
      band.position.y = fl;
      tg.add(band);
    }
    const roofTrim = new THREE.Mesh(
      new THREE.BoxGeometry(t.w + 0.5, 0.45, t.d + 0.5),
      makeStdMat('#F8FAFC', 0.4, 0.3),
    );
    roofTrim.position.y = t.h + 0.2;
    tg.add(roofTrim);
    g.add(tg);
  });

  // Manicured urban park trees & modern seawall boulders
  g.add(buildInstancedOuterTrees(30, 710, '#57534E', ['#10B981', '#059669', '#34D399'], false));
  g.add(buildCoastalRocksAndIslets('#64748B', '#10B981', '#CBD5E1'));

  return g;
}

/* ==================== BIOME 4: SKY INNOVATION CITADEL (PRO) ==================== */
function buildSkyCitadelBiome(
  maxAnisotropy: number,
  anim: BiomeAnimatedRefs,
): THREE.Group {
  const g = new THREE.Group();

  // Luminous Futuristic Walkways & Energy Grid Tiles
  const tileTex = createCitadelTileTexture(maxAnisotropy);
  const tileMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.35,
    metalness: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const addSkyWalk = (gx: number, gy: number, gw: number, gh: number) => {
    const c = gameToWorld(gx + gw / 2, gy + gh / 2, 'outside');
    const m = new THREE.Mesh(new THREE.BoxGeometry(gw * 0.05, 0.1, gh * 0.05), tileMat);
    m.position.set(c.x, 0.05, c.z);
    m.receiveShadow = true;
    g.add(m);
  };
  addSkyWalk(175, 520, 755, 72);
  addSkyWalk(310, 415, 70, 140);
  addSkyWalk(644, 245, 68, 290);
  addSkyWalk(172, 570, 62, 235);
  addSkyWalk(1050, 520, 320, 72);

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
  for (const bz of [-16, 18]) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.16, 3.2), lightBridgeMat);
    bridge.position.set(RIVER_CENTER_WX, 0.32, bz);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.14, 0.16), goldTrimMat);
    railL.position.set(RIVER_CENTER_WX, 0.95, bz - 1.55);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.14, 0.16), goldTrimMat);
    railR.position.set(RIVER_CENTER_WX, 0.95, bz + 1.55);
    g.add(bridge, railL, railR);
  }

  // Grand Victory Monument on the Northern Overlook (Mission 100 Celebration Landmark!)
  const monGroup = new THREE.Group();
  const monY = Math.max(0, getGroundHeight(0, -34));
  monGroup.position.set(0, monY, -34);

  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.5, 0.8, 8), makeStdMat('#F8FAFC', 0.35, 0.2));
  plinth1.position.y = 0.4;
  plinth1.receiveShadow = true;
  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, 0.8, 8), makeStdMat('#E2E8F0', 0.3, 0.25));
  plinth2.position.y = 1.2;
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 12.5, 6), makeStdMat('#FFFFFF', 0.25, 0.4));
  obelisk.position.y = 7.8;
  obelisk.castShadow = true;
  const goldBands = [3.5, 6.8, 10.2];
  goldBands.forEach((by) => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.4, 6), goldTrimMat);
    band.position.y = by;
    monGroup.add(band);
  });

  // Rotating Golden Victory Halo & Holographic Star Crown
  const haloGroup = new THREE.Group();
  haloGroup.position.y = 15.2;
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.22, 10, 28), goldTrimMat);
  haloRing.rotation.x = Math.PI / 3;
  const starCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.35),
    makeStdMat('#FEF08A', 0.15, 0.6, { emissive: '#FACC15', emissiveIntensity: 0.95 }),
  );
  haloGroup.add(haloRing, starCore);
  anim.citadelHalo = haloGroup;

  const monLabel = createNameplateSprite('VICTORY MONUMENT · PRO', '#FEF08A', 'rgba(49, 46, 129, 0.92)', 2.6, {
    kind: 'landmark',
    showRadius: 22.0,
    screenSize: 0.036,
  });
  monLabel.position.set(0, 18.2, 0);
  monGroup.add(plinth1, plinth2, obelisk, haloGroup, monLabel);
  g.add(monGroup);

  // Futuristic Tech Gardens with Rotating Holographic Rings
  const techSpots = [
    [-34, -14],
    [36, -14],
    [-32, 22],
    [36, 22],
  ];
  techSpots.forEach(([tx, tz]) => {
    const ty = Math.max(0, getGroundHeight(tx, tz));
    const pod = new THREE.Group();
    pod.position.set(tx, ty, tz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.6, 12), makeStdMat('#F1F5F9', 0.35, 0.25));
    base.position.y = 0.3;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), lightBridgeMat);
    core.position.y = 2.6;
    const ringPivot = new THREE.Group();
    ringPivot.position.y = 2.6;
    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.1, 8, 24), goldTrimMat);
    holoRing.rotation.x = Math.PI / 2.6;
    ringPivot.add(holoRing);
    anim.citadelTechRings.push(ringPivot);
    pod.add(base, core, ringPivot);
    g.add(pod);
  });

  // Billowing Cloud Sea surrounding the Sky Citadel highland!
  const cloudDriftGroup = new THREE.Group();
  const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
  const cloudMat = makeStdMat('#FFF7ED', 0.9, 0.0, {
    emissive: '#FDBA74',
    emissiveIntensity: 0.16,
  });
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, 56);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2 + seeded(i + 5) * 0.2;
    const dist = 1.06 + seeded(i + 33) * 0.65;
    const cx = Math.cos(a) * ISLAND_RX * dist;
    const cz = Math.sin(a) * ISLAND_RZ * dist;
    const cy = -2.6 + seeded(i + 77) * 4.2;
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0, seeded(i + 19) * Math.PI, 0);
    dummy.scale.set(
      7.5 + seeded(i + 91) * 9.5,
      2.2 + seeded(i + 101) * 2.5,
      6.5 + seeded(i + 123) * 8.5,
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
  g.add(buildInstancedOuterTrees(34, 910, '#E2E8F0', ['#38BDF8', '#A78BFA', '#FACC15'], false));

  return g;
}

export function buildAllFourBiomes(maxAnisotropy: number): FourBiomesBundle {
  const animated: BiomeAnimatedRefs = {
    windmillBlades: null,
    trafficLights: [],
    fountainSpray: null,
    citadelHalo: null,
    citadelTechRings: [],
    cloudDriftGroup: null,
  };

  const groups: Record<WorldRegionId, THREE.Group> = {
    spawn_island: buildSpawnIslandBiome(maxAnisotropy),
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
      anim.citadelHalo.position.y = 15.2 + Math.sin(timeSec * 2.2) * 0.35;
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
