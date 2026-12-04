import * as THREE from 'three';
import {
  BUILDINGS,
  BuildingDef,
  CARRY_ITEMS,
  EAST_PIER,
  INTERIOR_H,
  INTERIOR_ROOMS,
  INTERIOR_W,
  InteriorFurniture,
  WEST_PIER,
  WORLD_ITEM_SPAWNS,
} from '../data/world';
import {
  BRIDGE,
  BRIDGE_SOUTH,
  CarryItemId,
  CHEST,
  NPCEntity,
  RANK_GATE,
  RIVER,
  TREES,
  WorldRegionId,
  ZoneId,
} from '../types/game';
import { DEFAULT_PLAYER_X, DEFAULT_PLAYER_Y } from '../utils/storage';
import { buildAllFourBiomes, FourBiomesBundle } from './biomes';
import { createCarryItemMesh, createNPCModel, NPCRig } from './models';
import {
  createOrganicIslandGeometry,
  createOrganicRimGeometry,
  gameToWorld,
  getGroundHeight,
  ISLAND_RZ,
  RIVER_CENTER_WX,
  RIVER_HALF_W,
  WORLD_SCALE,
} from './terrain';
import {
  createFloorTileTexture,
  createGrassStudTexture,
  createNameplateSprite,
  createSignTexture,
  createWoodPlankTexture,
} from './textures';

export { gameToWorld, WORLD_SCALE };

function makeStdMat(
  color: string | number,
  roughness = 0.7,
  metalness = 0.05,
  extras?: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras });
}

export interface PickupVisual {
  worldItemId: string;
  itemId: CarryItemId;
  zone: ZoneId;
  group: THREE.Group;
  mesh: THREE.Group;
  baseY: number;
}

export interface OutsideWorldRefs {
  group: THREE.Group;
  islandMesh: THREE.Mesh;
  islandTextures: Record<WorldRegionId, THREE.CanvasTexture>;
  beachRimMat: THREE.MeshStandardMaterial;
  oceanMat: THREE.MeshStandardMaterial;
  waterMesh: THREE.Mesh;
  oceanMesh: THREE.Mesh;
  brokenBridgeGroup: THREE.Group;
  repairedBridgeGroup: THREE.Group;
  bridgeBeaconMat: THREE.MeshStandardMaterial;
  chestLidPivot: THREE.Group;
  pickups: PickupVisual[];
  biomes: FourBiomesBundle;
}

export interface InteriorWorldRefs {
  zone: Exclude<ZoneId, 'outside'>;
  group: THREE.Group;
  npcRig: NPCRig | null;
  highlightRing: THREE.Mesh;
  furnitureCenters: Map<string, { x: number; z: number; rx: number; rz: number }>;
  pickups: PickupVisual[];
}

function addWelcomeMatAndSign(
  g: THREE.Group,
  b: BuildingDef,
  w: number,
  d: number,
  doorOffsetX: number,
  signY: number,
  signZ: number,
  signW: number,
  maxAnisotropy: number,
): void {
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 1.0),
    makeStdMat('#10B981', 0.45, 0.1, { emissive: '#059669', emissiveIntensity: 0.42 }),
  );
  matMesh.position.set(doorOffsetX, 0.05, d / 2 + 0.72);
  matMesh.receiveShadow = true;
  g.add(matMesh);

  const signTex = createSignTexture(b.signText, '#0F172A', '#FDE047', maxAnisotropy, b.trimColor);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(signW, 1.15, 0.2),
    [
      makeStdMat('#1E293B'),
      makeStdMat('#1E293B'),
      makeStdMat('#1E293B'),
      makeStdMat('#1E293B'),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }),
      makeStdMat('#1E293B'),
    ],
  );
  signMesh.position.set(0, signY, signZ);
  signMesh.castShadow = true;
  g.add(signMesh);
}

/** KENZO'S HOUSE: Brick-red pitched gable roof, wooden front porch, picket fence, chimney & warm wood-framed windows */
function buildHouse3D(b: BuildingDef, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const center = gameToWorld(b.x + b.w / 2, b.y + b.h / 2, 'outside');
  const w = b.w * WORLD_SCALE;
  const d = b.h * WORLD_SCALE;
  const wallH = 3.55;
  const doorOffsetX = (b.doorX - (b.x + b.w / 2)) * WORLD_SCALE;
  g.position.set(center.x, 0, center.z);

  const stoneMat = makeStdMat('#78716C', 0.88);
  const wallMat = makeStdMat('#FEF3C7', 0.76, 0.02);
  const woodDarkMat = makeStdMat('#78350F', 0.78);
  const woodWarmMat = makeStdMat('#B45309', 0.72);
  const roofMat = makeStdMat('#B91C1C', 0.62, 0.06);
  const roofTrimMat = makeStdMat('#7F1D1D', 0.68);
  const whiteMat = makeStdMat('#F8FAFC', 0.55);
  const winPaneMat = makeStdMat('#38BDF8', 0.14, 0.25, {
    emissive: '#0284C7',
    emissiveIntensity: 0.34,
  });

  // Stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.38, d + 0.36), stoneMat);
  plinth.position.y = 0.19;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Warm cream residential body + corner timber beams
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
  body.position.y = 0.38 + wallH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallH + 0.1, 0.28), woodDarkMat);
      post.position.set(sx * (w / 2 - 0.05), 0.38 + wallH / 2, sz * (d / 2 - 0.05));
      g.add(post);
    }
  }

  // True Pitched Gable Roof (Extruded triangular prism with overhang)
  const roofOverX = w / 2 + 0.65;
  const roofPeakH = 2.55;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-roofOverX, 0);
  gableShape.lineTo(0, roofPeakH);
  gableShape.lineTo(roofOverX, 0);
  gableShape.closePath();

  const roofDepth = d + 1.05;
  const roofGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: roofDepth,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -roofDepth / 2);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.y = 0.38 + wallH - 0.06;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Inner front gable cream triangle inset + decorative attic round window
  const innerGableShape = new THREE.Shape();
  innerGableShape.moveTo(-w / 2 + 0.12, 0);
  innerGableShape.lineTo(0, roofPeakH - 0.45);
  innerGableShape.lineTo(w / 2 - 0.12, 0);
  innerGableShape.closePath();
  const frontGableWall = new THREE.Mesh(new THREE.ShapeGeometry(innerGableShape), wallMat);
  frontGableWall.position.set(0, 0.38 + wallH - 0.02, d / 2 + 0.03);
  g.add(frontGableWall);

  const ridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, roofDepth + 0.18),
    roofTrimMat,
  );
  ridgeBeam.position.set(0, 0.38 + wallH + roofPeakH - 0.05, 0);
  g.add(ridgeBeam);

  // Brick Chimney + rising smoke puffs
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.35, 0.88), makeStdMat('#991B1B', 0.8));
  chimney.position.set(w * 0.28, 0.38 + wallH + 1.45, -d * 0.14);
  chimney.castShadow = true;
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.18, 1.08), stoneMat);
  chimneyCap.position.set(w * 0.28, 0.38 + wallH + 2.66, -d * 0.14);
  g.add(chimney, chimneyCap);

  const smokeMat = makeStdMat('#F8FAFC', 0.9, 0.0, { transparent: true, opacity: 0.72 });
  [
    [0, 0.42, 0, 0.34],
    [0.24, 0.95, -0.1, 0.42],
    [0.52, 1.52, -0.18, 0.48],
  ].forEach(([ox, oy, oz, rad]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(rad, 8, 8), smokeMat);
    puff.position.set(w * 0.28 + ox, 0.38 + wallH + 2.7 + oy, -d * 0.14 + oz);
    g.add(puff);
  });

  // Wooden Front Porch Deck, Steps, Pillars & Cozy Porch Awning
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.22, 1.15), woodWarmMat);
  porchDeck.position.set(doorOffsetX, 0.24, d / 2 + 0.56);
  porchDeck.receiveShadow = true;
  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.36), woodDarkMat);
  porchStep.position.set(doorOffsetX, 0.08, d / 2 + 1.2);
  g.add(porchDeck, porchStep);

  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.55, 0.2), whiteMat);
    pillar.position.set(doorOffsetX + sx * (w * 0.27), 1.6, d / 2 + 1.02);
    pillar.castShadow = true;
    g.add(pillar);
  }
  const porchCanopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.22, 1.35), roofMat);
  porchCanopy.position.set(doorOffsetX, 2.95, d / 2 + 0.62);
  porchCanopy.rotation.x = 0.16;
  porchCanopy.castShadow = true;
  g.add(porchCanopy);

  // Cozy Wood-Framed Front & Side Windows with Cross Mullions & Flower Boxes
  const addFramedWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.34, 0.14), woodDarkMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.08, 0.16), winPaneMat);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.12, 0.19), whiteMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.19), whiteMat);
    const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 0.34), woodWarmMat);
    flowerBox.position.set(0, -0.76, 0.14);
    wg.add(frame, pane, mullionV, mullionH, flowerBox);
    const bloomCols = ['#F43F5E', '#FACC15', '#EC4899'];
    for (let k = -1; k <= 1; k++) {
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 6, 6),
        makeStdMat(bloomCols[k + 1], 0.5),
      );
      bloom.position.set(k * 0.36, -0.56, 0.15);
      wg.add(bloom);
    }
    g.add(wg);
  };
  addFramedWindow(-w * 0.33, 2.15, d / 2 + 0.04, 0);
  addFramedWindow(w * 0.33, 2.15, d / 2 + 0.04, 0);
  addFramedWindow(-w / 2 - 0.04, 2.15, 0, -Math.PI / 2);
  addFramedWindow(w / 2 + 0.04, 2.15, 0, Math.PI / 2);

  // Warm Wooden Front Door with Glass Insert & Brass Knob
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.38, 0.16), woodDarkMat);
  doorFrame.position.set(doorOffsetX, 1.54, d / 2 + 0.05);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.46, 2.2, 0.2), woodWarmMat);
  door.position.set(doorOffsetX, 1.48, d / 2 + 0.07);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.62, 0.22), winPaneMat);
  doorGlass.position.set(doorOffsetX, 2.02, d / 2 + 0.08);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), makeStdMat('#FACC15', 0.2, 0.85));
  knob.position.set(doorOffsetX + 0.48, 1.38, d / 2 + 0.21);
  g.add(doorFrame, door, doorGlass, knob);

  // Front-Yard White Picket Fence flanking the walkway (wide center gap for Kenzo)
  for (const side of [-1, 1]) {
    const startX = doorOffsetX + side * 1.65;
    const endX = side * (w / 2 + 0.55);
    const segLen = Math.abs(endX - startX);
    const midX = (startX + endX) / 2;
    const fz = d / 2 + 1.18;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.1, 0.08), whiteMat);
    railTop.position.set(midX, 0.72, fz);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.1, 0.08), whiteMat);
    railBot.position.set(midX, 0.34, fz);
    g.add(railTop, railBot);
    const pickets = Math.max(4, Math.round(segLen / 0.42));
    for (let i = 0; i <= pickets; i++) {
      const px = startX + (endX - startX) * (i / pickets);
      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.1), whiteMat);
      picket.position.set(px, 0.46, fz);
      picket.castShadow = true;
      g.add(picket);
    }
  }

  addWelcomeMatAndSign(
    g,
    b,
    w,
    d,
    doorOffsetX,
    0.38 + wallH + 0.72,
    d / 2 + 0.58,
    Math.min(w * 0.76, 5.6),
    maxAnisotropy,
  );
  return g;
}

/** SMART SCHOOL: Wider campus, tiered roof, central Clock & Bell Tower, row of large classroom windows & flagpole */
function buildSchool3D(b: BuildingDef, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const center = gameToWorld(b.x + b.w / 2, b.y + b.h / 2, 'outside');
  const w = b.w * WORLD_SCALE;
  const d = b.h * WORLD_SCALE;
  const wallH = 4.25;
  const doorOffsetX = (b.doorX - (b.x + b.w / 2)) * WORLD_SCALE;
  g.position.set(center.x, 0, center.z);

  const plinthMat = makeStdMat('#64748B', 0.85);
  const brickBaseMat = makeStdMat('#B45309', 0.76);
  const wallMat = makeStdMat('#F8FAFC', 0.68, 0.02);
  const roofMat = makeStdMat('#1D4ED8', 0.5, 0.1);
  const roofDarkMat = makeStdMat('#1E3A8A', 0.48, 0.14);
  const goldMat = makeStdMat('#FACC15', 0.25, 0.78);
  const winPaneMat = makeStdMat('#38BDF8', 0.12, 0.28, {
    emissive: '#0284C7',
    emissiveIntensity: 0.35,
  });
  const frameMat = makeStdMat('#1E293B', 0.55);

  // Foundation + brick lower wainscoting + bright upper academic walls
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.34, d + 0.45), plinthMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  const brickWainscot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 1.15, d + 0.08), brickBaseMat);
  brickWainscot.position.y = 0.34 + 0.575;
  brickWainscot.receiveShadow = true;
  const upperWalls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH - 1.1, d), wallMat);
  upperWalls.position.y = 0.34 + 1.1 + (wallH - 1.1) / 2;
  upperWalls.castShadow = true;
  upperWalls.receiveShadow = true;
  g.add(plinth, brickWainscot, upperWalls);

  // Tiered overhanging academic roof + golden cornice band
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 0.28, d + 0.65), goldMat);
  cornice.position.y = 0.34 + wallH + 0.14;
  const roofTier1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.72, d + 0.9), roofMat);
  roofTier1.position.y = 0.34 + wallH + 0.62;
  roofTier1.castShadow = true;
  const roofTier2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.58, d * 0.78), roofDarkMat);
  roofTier2.position.y = 0.34 + wallH + 1.24;
  roofTier2.castShadow = true;
  g.add(cornice, roofTier1, roofTier2);

  // Central Clock & Bell Tower rising from the middle of the roof
  const towerBaseY = 0.34 + wallH + 1.52;
  const clockBlock = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.2, 2.5), wallMat);
  clockBlock.position.y = towerBaseY + 1.1;
  clockBlock.castShadow = true;
  const clockTrim = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.24, 2.75), roofDarkMat);
  clockTrim.position.y = towerBaseY + 2.26;
  g.add(clockBlock, clockTrim);

  // Clock Face with crisp hour/minute hands on front & sides
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.12, 18), makeStdMat('#FFFFFF', 0.3));
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, towerBaseY + 1.15, 1.26);
  const clockBezel = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.08, 8, 20), goldMat);
  clockBezel.position.set(0, towerBaseY + 1.15, 1.32);
  const handHour = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.08), frameMat);
  handHour.position.set(0, towerBaseY + 1.32, 1.35);
  const handMin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), frameMat);
  handMin.position.set(0.18, towerBaseY + 1.15, 1.35);
  g.add(clockFace, clockBezel, handHour, handMin);

  // Open Bell Belfry Chamber + Hanging Golden School Bell + Pyramidal Spire
  const belfryY = towerBaseY + 2.38;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 0.24), wallMat);
      col.position.set(sx * 0.92, belfryY + 0.72, sz * 0.92);
      g.add(col);
    }
  }
  const schoolBell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.56, 0.72, 12), goldMat);
  schoolBell.position.set(0, belfryY + 0.82, 0);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), makeStdMat('#B45309', 0.3, 0.8));
  bellClapper.position.set(0, belfryY + 0.42, 0);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.05, 4), roofMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, belfryY + 2.42, 0);
  spire.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), goldMat);
  finial.position.set(0, belfryY + 3.55, 0);
  g.add(schoolBell, bellClapper, spire, finial);

  // Row of Large Classroom Windows (3 Left + 3 Right + Side Windows)
  const addSchoolWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.72, 0.14), frameMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.52, 0.16), winPaneMat);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.18), wallMat);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.54, 0.18), wallMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 0.24), wallMat);
    sill.position.y = -0.9;
    wg.add(frame, pane, barH, barV, sill);
    g.add(wg);
  };
  [-3.85, -2.55, -1.25].forEach((offset) => {
    // 2 wide bays per side cleanly clear of central entrance portico
    if (Math.abs(offset) > 1.8) {
      addSchoolWindow(offset, 2.55, d / 2 + 0.05, 0);
      addSchoolWindow(-offset, 2.55, d / 2 + 0.05, 0);
    }
  });
  addSchoolWindow(-w / 2 - 0.05, 2.55, -1.2, -Math.PI / 2);
  addSchoolWindow(-w / 2 - 0.05, 2.55, 1.2, -Math.PI / 2);
  addSchoolWindow(w / 2 + 0.05, 2.55, -1.2, Math.PI / 2);
  addSchoolWindow(w / 2 + 0.05, 2.55, 1.2, Math.PI / 2);

  // Grand Stepped Entrance Portico & Double School Doors
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.34, 1.35), roofDarkMat);
  porticoRoof.position.set(doorOffsetX, 3.15, d / 2 + 0.56);
  porticoRoof.castShadow = true;
  g.add(porticoRoof);
  for (const sx of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.8, 10), wallMat);
    col.position.set(doorOffsetX + sx * 1.15, 1.68, d / 2 + 1.05);
    col.castShadow = true;
    g.add(col);
  }
  const doubleDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.48, 0.16), frameMat);
  doubleDoorFrame.position.set(doorOffsetX, 1.54, d / 2 + 0.05);
  const doubleDoor = new THREE.Mesh(new THREE.BoxGeometry(1.82, 2.3, 0.2), makeStdMat('#1E40AF', 0.55));
  doubleDoor.position.set(doorOffsetX, 1.48, d / 2 + 0.07);
  const centerStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.28, 0.22), goldMat);
  centerStrip.position.set(doorOffsetX, 1.48, d / 2 + 0.09);
  g.add(doubleDoorFrame, doubleDoor, centerStrip);

  // Front-Yard Flagpole with Red & White School Flag
  const flagX = -w / 2 - 1.1;
  const flagZ = d / 2 + 0.85;
  const flagPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.42, 8), plinthMat);
  flagPedestal.position.set(flagX, 0.21, flagZ);
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8),
    makeStdMat('#CBD5E1', 0.25, 0.8),
  );
  flagPole.position.set(flagX, 3.3, flagZ);
  flagPole.castShadow = true;
  const flagOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), goldMat);
  flagOrb.position.set(flagX, 6.45, flagZ);
  const flagRed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.46, 0.06), makeStdMat('#DC2626', 0.55));
  flagRed.position.set(flagX + 0.82, 5.95, flagZ);
  const flagWhite = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.46, 0.06), makeStdMat('#FFFFFF', 0.55));
  flagWhite.position.set(flagX + 0.82, 5.49, flagZ);
  g.add(flagPedestal, flagPole, flagOrb, flagRed, flagWhite);

  addWelcomeMatAndSign(
    g,
    b,
    w,
    d,
    doorOffsetX,
    0.34 + wallH + 0.72,
    d / 2 + 0.58,
    Math.min(w * 0.78, 6.4),
    maxAnisotropy,
  );
  return g;
}

/** TOWN MARKET: Red-and-white striped awning, wide glass display showcase revealing stocked shelves, & fruit crates */
function buildMarket3D(b: BuildingDef, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const center = gameToWorld(b.x + b.w / 2, b.y + b.h / 2, 'outside');
  const w = b.w * WORLD_SCALE;
  const d = b.h * WORLD_SCALE;
  const wallH = 3.8;
  const doorOffsetX = (b.doorX - (b.x + b.w / 2)) * WORLD_SCALE;
  g.position.set(center.x, 0, center.z);

  const plinthMat = makeStdMat('#64748B', 0.82);
  const wallMat = makeStdMat('#FFFBEB', 0.72, 0.02);
  const accentTealMat = makeStdMat('#0F766E', 0.55, 0.08);
  const stripeRedMat = makeStdMat('#DC2626', 0.52);
  const stripeWhiteMat = makeStdMat('#FFFFFF', 0.52);
  const woodMat = makeStdMat('#92400E', 0.78);
  const shelfMat = makeStdMat('#B45309', 0.75);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#BAE6FD',
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.34,
  });

  // Plinth + Market body (slightly recessed front lower face for display alcoves)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.3, d + 0.42), plinthMat);
  plinth.position.y = 0.15;
  plinth.receiveShadow = true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
  body.position.y = 0.3 + wallH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(plinth, body);

  // Decorative Teal Corner Pilasters & Stepped Shopfront Parapet Crown
  for (const sx of [-1, 1]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH + 0.65, 0.42), accentTealMat);
    pilaster.position.set(sx * (w / 2 - 0.08), 0.3 + (wallH + 0.65) / 2, d / 2 - 0.06);
    g.add(pilaster);
  }
  const parapetBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.85, d + 0.35), accentTealMat);
  parapetBase.position.y = 0.3 + wallH + 0.42;
  parapetBase.castShadow = true;
  const parapetCrown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 0.72, 0.45), makeStdMat('#0D9488', 0.48));
  parapetCrown.position.set(0, 0.3 + wallH + 1.18, d / 2 + 0.02);
  parapetCrown.castShadow = true;
  g.add(parapetBase, parapetCrown);

  // Iconic Red-and-White Striped Awning Canopy across the entire front!
  const stripeCount = 10;
  const awningW = w + 0.4;
  const stripeW = awningW / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const sx = -awningW / 2 + stripeW * (i + 0.5);
    const mat = i % 2 === 0 ? stripeRedMat : stripeWhiteMat;
    const slope = new THREE.Mesh(new THREE.BoxGeometry(stripeW + 0.01, 0.12, 1.55), mat);
    slope.position.set(sx, 3.22, d / 2 + 0.66);
    slope.rotation.x = 0.34;
    slope.castShadow = true;
    const valance = new THREE.Mesh(new THREE.BoxGeometry(stripeW + 0.01, 0.34, 0.08), mat);
    valance.position.set(sx, 2.82, d / 2 + 1.38);
    g.add(slope, valance);
  }

  // Wide Glass Showcase Windows revealing Stocked Interior Display Shelves!
  const fruitCols = ['#EF4444', '#F97316', '#22C55E', '#FACC15'];
  for (const side of [-1, 1]) {
    const sx = side * (w * 0.31);
    const showcaseW = w * 0.31;
    const showcaseH = 1.75;
    const alcove = new THREE.Mesh(
      new THREE.BoxGeometry(showcaseW, showcaseH, 0.34),
      makeStdMat('#1E293B', 0.85),
    );
    alcove.position.set(sx, 1.55, d / 2 - 0.04);
    g.add(alcove);

    // 2 visible stocked display shelves behind glass
    for (let row = 0; row < 2; row++) {
      const sy = 1.1 + row * 0.72;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(showcaseW - 0.14, 0.08, 0.36), shelfMat);
      shelf.position.set(sx, sy, d / 2 + 0.04);
      g.add(shelf);
      for (let itemIdx = 0; itemIdx < 4; itemIdx++) {
        const ix = sx - showcaseW * 0.34 + itemIdx * (showcaseW * 0.22);
        const itemMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.34, 0.24),
          makeStdMat(fruitCols[(itemIdx + row + (side > 0 ? 1 : 0)) % fruitCols.length], 0.45),
        );
        itemMesh.position.set(ix, sy + 0.21, d / 2 + 0.06);
        g.add(itemMesh);
      }
    }

    // Exterior metal window frame + semi-transparent glass pane
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(showcaseW + 0.16, 0.12, 0.14), accentTealMat);
    frameTop.position.set(sx, 1.55 + showcaseH / 2, d / 2 + 0.16);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(showcaseW + 0.16, 0.14, 0.22), accentTealMat);
    frameBot.position.set(sx, 1.55 - showcaseH / 2, d / 2 + 0.18);
    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(showcaseW, showcaseH, 0.06), glassMat);
    glassPane.position.set(sx, 1.55, d / 2 + 0.21);
    g.add(frameTop, frameBot, glassPane);
  }

  // Shopfront Glass Double Entrance Door
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.42, 0.16), accentTealMat);
  doorFrame.position.set(doorOffsetX, 1.52, d / 2 + 0.05);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.15, 0.18), glassMat);
  doorGlass.position.set(doorOffsetX, 1.48, d / 2 + 0.08);
  const doorHandleL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.14), makeStdMat('#FACC15', 0.2, 0.85));
  doorHandleL.position.set(doorOffsetX - 0.14, 1.38, d / 2 + 0.18);
  const doorHandleR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.14), makeStdMat('#FACC15', 0.2, 0.85));
  doorHandleR.position.set(doorOffsetX + 0.14, 1.38, d / 2 + 0.18);
  g.add(doorFrame, doorGlass, doorHandleL, doorHandleR);

  // Wooden Fruit & Produce Crates outside the storefront (neatly clear of door mat)
  const crateSpecs = [
    { x: -w * 0.38, z: d / 2 + 0.72, fruit: '#EF4444' },
    { x: -w * 0.24, z: d / 2 + 0.72, fruit: '#F97316' },
    { x: w * 0.36, z: d / 2 + 0.72, fruit: '#22C55E' },
  ];
  crateSpecs.forEach((cs) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 0.68), woodMat);
    crate.position.set(cs.x, 0.29, cs.z);
    crate.castShadow = true;
    g.add(crate);
    const fMat = makeStdMat(cs.fruit, 0.45);
    for (let k = 0; k < 4; k++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), fMat);
      fruit.position.set(cs.x + (k % 2 === 0 ? -0.18 : 0.18), 0.66, cs.z + (k < 2 ? -0.14 : 0.14));
      g.add(fruit);
    }
  });

  // Cute wooden Chalkboard Stand on the front-right corner
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.12), makeStdMat('#1E293B', 0.85));
  board.position.set(w * 0.21, 0.54, d / 2 + 0.84);
  board.rotation.x = -0.15;
  const boardRim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.04, 0.08), woodMat);
  boardRim.position.set(w * 0.21, 0.54, d / 2 + 0.8);
  boardRim.rotation.x = -0.15;
  g.add(board, boardRim);

  addWelcomeMatAndSign(
    g,
    b,
    w,
    d,
    doorOffsetX,
    0.3 + wallH + 0.9,
    d / 2 + 0.35,
    Math.min(w * 0.8, 6.0),
    maxAnisotropy,
  );
  return g;
}

function buildOutsideBuilding3D(b: BuildingDef, maxAnisotropy: number): THREE.Group {
  if (b.id === 'house') return buildHouse3D(b, maxAnisotropy);
  if (b.id === 'school') return buildSchool3D(b, maxAnisotropy);
  if (b.id === 'market') return buildMarket3D(b, maxAnisotropy);
  return buildHouse3D(b, maxAnisotropy);
}

function buildPickupVisual(
  worldItemId: string,
  itemId: CarryItemId,
  zone: ZoneId,
  gx: number,
  gy: number,
): PickupVisual {
  const pos = gameToWorld(gx, gy, zone);
  const baseGroundY = zone === 'outside' ? Math.max(0, getGroundHeight(pos.x, pos.z)) : 0;
  const group = new THREE.Group();
  group.position.set(pos.x, baseGroundY, pos.z);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.5, 18),
    makeStdMat('#FACC15', 0.3, 0.4, {
      emissive: '#F59E0B',
      emissiveIntensity: 0.6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  const mesh = createCarryItemMesh(itemId);
  mesh.position.y = 0.45;
  mesh.scale.setScalar(1.35);
  group.add(mesh);

  const label = createNameplateSprite(
    CARRY_ITEMS[itemId].nameEn,
    '#FEF08A',
    'rgba(15, 23, 42, 0.88)',
    1.6,
    {
      kind: 'pickup',
      ownerId: `pickup_${zone}_${itemId}`,
      showRadius: 7.8,
    },
  );
  label.position.y = 1.52;
  group.add(label);

  return { worldItemId, itemId, zone, group, mesh, baseY: 0.45 };
}

export function buildOutsideWorld(maxAnisotropy: number): OutsideWorldRefs {
  const group = new THREE.Group();

  // Extended Horizon Ocean / Cloud Sea Floor Plane
  const oceanMat = makeStdMat('#0284C7', 0.28, 0.12, {
    emissive: '#0369A1',
    emissiveIntensity: 0.14,
  });
  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(1050, 1050), oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -0.95;
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);

  // Organic Coastal Sand / Cliff Rim beneath the 3200x3200 Island
  const beachRimGeo = createOrganicRimGeometry(0.91, 1.11, -0.22, -2.6, 76);
  const beachRimMat = makeStdMat('#FDE68A', 0.88, 0.02);
  const beachRim = new THREE.Mesh(beachRimGeo, beachRimMat);
  beachRim.receiveShadow = true;
  group.add(beachRim);

  // Per-region Organic Island Surface Textures (swapped cleanly without rebuilding geometry)
  const islandTextures: Record<WorldRegionId, THREE.CanvasTexture> = {
    spawn_island: createGrassStudTexture(maxAnisotropy, '#43B86E', '#38A660', 48, 48),
    emerald_river: createGrassStudTexture(maxAnisotropy, '#2EA459', '#25904C', 48, 48),
    metro_town: createGrassStudTexture(maxAnisotropy, '#4AA878', '#3F976A', 48, 48),
    sky_citadel: createGrassStudTexture(maxAnisotropy, '#6CC4A1', '#5BB491', 48, 48),
  };

  // Organic 3200x3200 Expanded Island Surface with Rolling Hills & Carved River Valley
  const islandGeo = createOrganicIslandGeometry(76, 32);
  const islandMat = new THREE.MeshStandardMaterial({
    map: islandTextures.spawn_island,
    roughness: 0.84,
    metalness: 0.02,
  });
  const islandMesh = new THREE.Mesh(islandGeo, islandMat);
  islandMesh.receiveShadow = true;
  group.add(islandMesh);

  // Shimmering 3D River Water Channel running through the vast organic island valley
  const riverW = RIVER.w * WORLD_SCALE;
  const riverLen = ISLAND_RZ * 2.26;
  const waterMat = makeStdMat('#0EA5E9', 0.16, 0.18, {
    emissive: '#0284C7',
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.88,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(riverW + 1.6, riverLen), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(RIVER_CENTER_WX, -0.22, 0);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Natural Embankment Borders along the river stretch
  const bankMat = makeStdMat('#8B5A2B', 0.86);
  for (const bx of [RIVER_CENTER_WX - RIVER_HALF_W - 0.28, RIVER_CENTER_WX + RIVER_HALF_W + 0.28]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 134), bankMat);
    bank.position.set(bx, -0.06, 0);
    bank.receiveShadow = true;
    group.add(bank);
  }

  // Spawn Pad Plaza (Southwest Crossroads near Kenzo's House & Bicycle Garage)
  const spawnCenter = gameToWorld(DEFAULT_PLAYER_X, DEFAULT_PLAYER_Y, 'outside');
  const spawnPad = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.14, 5.8),
    makeStdMat('#E2E8F0', 0.55, 0.1),
  );
  spawnPad.position.set(spawnCenter.x, 0.07, spawnCenter.z);
  spawnPad.receiveShadow = true;
  group.add(spawnPad);

  const spawnSignTex = createSignTexture(
    'SPAWN PAD',
    '#E2E8F0',
    '#334155',
    maxAnisotropy,
    '#38BDF8',
  );
  const spawnDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.5),
    new THREE.MeshStandardMaterial({
      map: spawnSignTex,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  spawnDecal.rotation.x = -Math.PI / 2;
  spawnDecal.position.set(spawnCenter.x, 0.155, spawnCenter.z);
  group.add(spawnDecal);

  // Wooden Boat Piers (West & East)
  const plankTex = createWoodPlankTexture(maxAnisotropy);
  const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.78 });
  const addPier = (p: { x: number; y: number; w: number; h: number }, label: string) => {
    const c = gameToWorld(p.x + p.w / 2, p.y + p.h / 2, 'outside');
    const pw = p.w * WORLD_SCALE;
    const pd = p.h * WORLD_SCALE;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.24, pd), plankMat);
    deck.position.set(c.x, 0.12, c.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    for (const sx of [-pw / 2 + 0.2, pw / 2 - 0.2]) {
      for (const sz of [-pd / 2 + 0.2, pd / 2 - 0.2]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 1.1, 6),
          makeStdMat('#451A03', 0.85),
        );
        post.position.set(c.x + sx, 0.1, c.z + sz);
        group.add(post);
      }
    }
    const sign = createNameplateSprite(label, '#FEF3C7', 'rgba(120, 53, 15, 0.9)', 1.7, {
      kind: 'pier',
      ownerId: label === 'EAST PIER' ? 'pier_east' : 'pier_west',
      showRadius: 7.6,
    });
    sign.position.set(c.x, 1.45, c.z);
    group.add(sign);
  };
  addPier(WEST_PIER, 'BOAT PIER');
  addPier(EAST_PIER, 'EAST PIER');

  // Signal Bridge (Broken vs Repaired)
  const bridgeCenter = gameToWorld(BRIDGE.x + BRIDGE.w / 2, BRIDGE.y + BRIDGE.h / 2, 'outside');
  const bW = BRIDGE.w * WORLD_SCALE;
  const bD = BRIDGE.h * WORLD_SCALE;

  const brokenBridgeGroup = new THREE.Group();
  brokenBridgeGroup.position.set(bridgeCenter.x, 0, bridgeCenter.z);
  const stubL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.26, bD - 0.5), plankMat);
  stubL.position.set(-bW / 2 + 1.0, 0.13, 0);
  const stubR = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.26, bD - 0.5), plankMat);
  stubR.position.set(bW / 2 - 1.0, 0.13, 0);
  const brokenPlank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.2, 0.85), makeStdMat('#78350F', 0.85));
  brokenPlank.position.set(-0.6, -0.05, 0.4);
  brokenPlank.rotation.set(0.18, 0.35, -0.22);

  const beaconPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.14, 2.2, 8),
    makeStdMat('#334155', 0.5, 0.4),
  );
  beaconPole.position.set(-bW / 2 - 0.3, 1.1, -bD / 2 - 0.2);
  const bridgeBeaconMat = makeStdMat('#EF4444', 0.25, 0.2, {
    emissive: '#EF4444',
    emissiveIntensity: 0.9,
  });
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), bridgeBeaconMat);
  beaconBulb.position.set(-bW / 2 - 0.3, 2.35, -bD / 2 - 0.2);
  const brokenTag = createNameplateSprite('BROKEN BRIDGE', '#FCA5A5', 'rgba(127, 29, 29, 0.92)', 2.0, {
    kind: 'pier',
    showRadius: 11.5,
  });
  brokenTag.position.set(0, 2.5, 0);
  brokenBridgeGroup.add(stubL, stubR, brokenPlank, beaconPole, beaconBulb, brokenTag);
  group.add(brokenBridgeGroup);

  const repairedBridgeGroup = new THREE.Group();
  repairedBridgeGroup.position.set(bridgeCenter.x, 0, bridgeCenter.z);
  const fullDeck = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.5, 0.28, bD - 0.4), plankMat);
  fullDeck.position.y = 0.14;
  fullDeck.receiveShadow = true;
  fullDeck.castShadow = true;
  repairedBridgeGroup.add(fullDeck);

  for (const rz of [-bD / 2 + 0.35, bD / 2 - 0.35]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.4, 0.22, 0.22), makeStdMat('#78350F', 0.8));
    rail.position.set(0, 0.95, rz);
    rail.castShadow = true;
    repairedBridgeGroup.add(rail);
  }
  const greenLampMat = makeStdMat('#10B981', 0.2, 0.2, {
    emissive: '#10B981',
    emissiveIntensity: 0.9,
  });
  for (const lx of [-bW / 2, bW / 2]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 2.0, 8),
      makeStdMat('#334155', 0.5, 0.4),
    );
    post.position.set(lx, 1.0, -bD / 2 + 0.25);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), greenLampMat);
    bulb.position.set(lx, 2.15, -bD / 2 + 0.25);
    repairedBridgeGroup.add(post, bulb);
  }
  const onlineTag = createNameplateSprite('SIGNAL ONLINE', '#A7F3D0', 'rgba(6, 78, 59, 0.92)', 2.0, {
    kind: 'pier',
    showRadius: 9.0,
  });
  onlineTag.position.set(0, 2.5, 0);
  repairedBridgeGroup.add(onlineTag);
  repairedBridgeGroup.visible = false;
  group.add(repairedBridgeGroup);

  // Second Southern Connecting Bridge (Always Passable Scenic Timber Bridge)
  const sBridgeCenter = gameToWorld(
    BRIDGE_SOUTH.x + BRIDGE_SOUTH.w / 2,
    BRIDGE_SOUTH.y + BRIDGE_SOUTH.h / 2,
    'outside',
  );
  const sbW = BRIDGE_SOUTH.w * WORLD_SCALE;
  const sbD = BRIDGE_SOUTH.h * WORLD_SCALE;
  const southBridgeGroup = new THREE.Group();
  southBridgeGroup.position.set(sBridgeCenter.x, 0, sBridgeCenter.z);
  const sbDeck = new THREE.Mesh(new THREE.BoxGeometry(sbW + 0.6, 0.28, sbD - 0.4), plankMat);
  sbDeck.position.y = 0.14;
  sbDeck.castShadow = true;
  sbDeck.receiveShadow = true;
  southBridgeGroup.add(sbDeck);

  const warmLanternMat = makeStdMat('#FEF08A', 0.2, 0.15, {
    emissive: '#F59E0B',
    emissiveIntensity: 0.9,
  });
  for (const rz of [-sbD / 2 + 0.35, sbD / 2 - 0.35]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(sbW + 0.4, 0.22, 0.22), makeStdMat('#78350F', 0.8));
    rail.position.set(0, 0.96, rz);
    rail.castShadow = true;
    southBridgeGroup.add(rail);
    for (const px of [-sbW / 2 + 0.6, 0, sbW / 2 - 0.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), makeStdMat('#451A03', 0.85));
      post.position.set(px, 0.68, rz);
      southBridgeGroup.add(post);
      if (px !== 0) {
        const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.32), warmLanternMat);
        lantern.position.set(px, 1.52, rz);
        southBridgeGroup.add(lantern);
      }
    }
  }
  const southBridgeTag = createNameplateSprite('SOUTH BRIDGE', '#FEF3C7', 'rgba(120, 53, 15, 0.9)', 2.0, {
    kind: 'pier',
    showRadius: 11.5,
  });
  southBridgeTag.position.set(0, 2.45, 0);
  southBridgeGroup.add(southBridgeTag);
  group.add(southBridgeGroup);

  // District Landmarks (Bicycle Garage, Scooter Park, East Outpost Pavilion, South Next-Rank Gate)
  // 1) Southwest Bicycle Garage beside Kenzo's House
  const bikeGarPos = gameToWorld(845, 2320, 'outside');
  const bikeGarage = new THREE.Group();
  bikeGarage.position.set(bikeGarPos.x, 0, bikeGarPos.z);
  const bgPad = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 3.8), makeStdMat('#CBD5E1', 0.72));
  bgPad.position.y = 0.06;
  bgPad.receiveShadow = true;
  const bgRoof = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.24, 4.1), makeStdMat('#EA580C', 0.58));
  bgRoof.position.y = 2.75;
  bgRoof.castShadow = true;
  bikeGarage.add(bgPad, bgRoof);
  for (const px of [-2.0, 2.0]) {
    for (const pz of [-1.6, 1.6]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.22), makeStdMat('#78350F', 0.82));
      pillar.position.set(px, 1.35, pz);
      pillar.castShadow = true;
      bikeGarage.add(pillar);
    }
  }
  const bgTag = createNameplateSprite('BICYCLE GARAGE', '#FEF08A', 'rgba(154, 52, 18, 0.9)', 1.75, {
    kind: 'landmark',
    showRadius: 12.0,
  });
  bgTag.position.set(0, 3.45, 0);
  bikeGarage.add(bgTag);
  group.add(bikeGarage);

  // 2) North-Center Scooter Parking Station
  const scootParkPos = gameToWorld(1610, 945, 'outside');
  const scootPark = new THREE.Group();
  scootPark.position.set(scootParkPos.x, 0, scootParkPos.z);
  const spBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 3.2), makeStdMat('#1E293B', 0.52, 0.25));
  spBase.position.y = 0.06;
  spBase.receiveShadow = true;
  const spStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.06, 0.28),
    makeStdMat('#38BDF8', 0.2, 0.3, { emissive: '#0284C7', emissiveIntensity: 0.75 }),
  );
  spStrip.position.set(0, 0.14, -1.2);
  const spArchL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 0.24), makeStdMat('#0EA5E9', 0.35, 0.45));
  spArchL.position.set(-1.9, 1.25, -1.2);
  const spArchR = spArchL.clone();
  spArchR.position.x = 1.9;
  const spTop = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 0.34), makeStdMat('#0284C7', 0.35, 0.4));
  spTop.position.set(0, 2.55, -1.2);
  const spTag = createNameplateSprite('SCOOTER PARK', '#BAE6FD', 'rgba(15, 23, 42, 0.92)', 1.75, {
    kind: 'landmark',
    showRadius: 12.0,
  });
  spTag.position.set(0, 3.25, -1.2);
  scootPark.add(spBase, spStrip, spArchL, spArchR, spTop, spTag);
  group.add(scootPark);

  // 3) East Island Mission Outpost Plaza around Officer Bob
  const eastPlazaPos = gameToWorld(2550, 1800, 'outside');
  const eastPlaza = new THREE.Group();
  eastPlaza.position.set(eastPlazaPos.x, 0, eastPlazaPos.z);
  const epFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 6.0, 0.16, 16),
    makeStdMat('#CBD5E1', 0.72),
  );
  epFloor.position.y = 0.08;
  epFloor.receiveShadow = true;
  const epRing = new THREE.Mesh(
    new THREE.RingGeometry(4.7, 5.2, 24),
    makeStdMat('#38BDF8', 0.3, 0.2, { emissive: '#0284C7', emissiveIntensity: 0.4, side: THREE.DoubleSide }),
  );
  epRing.rotation.x = -Math.PI / 2;
  epRing.position.y = 0.17;
  eastPlaza.add(epFloor, epRing);
  for (const ang of [0.6, 2.54, 3.74, 5.68]) {
    const colP = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.4, 8), makeStdMat('#E2E8F0', 0.55));
    colP.position.set(Math.cos(ang) * 5.2, 1.7, Math.sin(ang) * 5.2);
    colP.castShadow = true;
    const capGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      makeStdMat('#FACC15', 0.2, 0.3, { emissive: '#F59E0B', emissiveIntensity: 0.7 }),
    );
    capGlow.position.set(Math.cos(ang) * 5.2, 3.55, Math.sin(ang) * 5.2);
    eastPlaza.add(colP, capGlow);
  }
  const epTag = createNameplateSprite('EAST ISLAND OUTPOST', '#E0F2FE', 'rgba(15, 23, 42, 0.9)', 2.1, {
    kind: 'landmark',
    showRadius: 15.0,
  });
  epTag.position.set(0, 4.4, -4.6);
  eastPlaza.add(epTag);
  group.add(eastPlaza);

  // 4) South Adventure Hills: Next-Rank Gate Guard Post & Archway
  const gatePos = gameToWorld(RANK_GATE.x, RANK_GATE.y, 'outside');
  const gateGroundY = Math.max(0, getGroundHeight(gatePos.x, gatePos.z));
  const rankGateGroup = new THREE.Group();
  rankGateGroup.position.set(gatePos.x, gateGroundY, gatePos.z);

  const gatePad = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.24, 6.2), makeStdMat('#94A3B8', 0.72));
  gatePad.position.y = 0.12;
  gatePad.receiveShadow = true;
  const pillarMat = makeStdMat('#E2E8F0', 0.45, 0.2);
  const goldMat = makeStdMat('#FACC15', 0.25, 0.8, { emissive: '#F59E0B', emissiveIntensity: 0.38 });
  const portalMat = makeStdMat('#38BDF8', 0.15, 0.25, {
    emissive: '#6366F1',
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 6.2, 1.15), pillarMat);
  leftPillar.position.set(-3.3, 3.1, 0);
  leftPillar.castShadow = true;
  const rightPillar = leftPillar.clone();
  rightPillar.position.x = 3.3;
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.1, 1.45), pillarMat);
  topBeam.position.set(0, 6.45, 0);
  topBeam.castShadow = true;
  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.5, 1.65), goldMat);
  topCrown.position.set(0, 7.2, 0);
  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.6), portalMat);
  portalPlane.position.set(0, 3.1, 0);

  // Small Guard Booth right beside the Gate
  const boothBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 2.4), makeStdMat('#1E3A8A', 0.6));
  boothBase.position.set(5.4, 1.3, 0.8);
  boothBase.castShadow = true;
  const boothRoof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 4), makeStdMat('#F59E0B', 0.55));
  boothRoof.position.set(5.4, 3.15, 0.8);
  boothRoof.rotation.y = Math.PI / 4;

  const gateTag = createNameplateSprite('NEXT RANK GATE · HILLS', '#FEF08A', 'rgba(49, 46, 129, 0.92)', 2.4, {
    kind: 'landmark',
    showRadius: 18.0,
    screenSize: 0.034,
  });
  gateTag.position.set(0, 8.5, 0);
  rankGateGroup.add(gatePad, leftPillar, rightPillar, topBeam, topCrown, portalPlane, boothBase, boothRoof, gateTag);
  group.add(rankGateGroup);

  // 5) 3D Directional Wooden Road Signposts at all key highway junctions
  // Pole sits at z = 0 (spans z ∈ [-0.11, +0.11]); signboards are mounted strictly in front at z = +0.19
  // (spans z ∈ [+0.13, +0.25]) so the pole NEVER cuts through the text.
  const signPostMat = makeStdMat('#78350F', 0.86);
  const signCapMat = makeStdMat('#451A03', 0.82);
  const signBaseMat = makeStdMat('#64748B', 0.9);
  const addDirectionSignpost = (gx: number, gy: number, lines: [string, string], rotY = 0) => {
    const sp = gameToWorld(gx, gy, 'outside');
    const sy = Math.max(0, getGroundHeight(sp.x, sp.z));
    const sg = new THREE.Group();
    sg.position.set(sp.x, sy, sp.z);
    sg.rotation.y = rotY;

    const baseCollar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.42), signBaseMat);
    baseCollar.position.set(0, 0.1, 0);
    baseCollar.receiveShadow = true;

    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.25, 0.22), signPostMat);
    pole.position.set(0, 1.625, 0);
    pole.castShadow = true;

    const poleCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), signCapMat);
    poleCap.position.set(0, 3.3, 0);
    poleCap.castShadow = true;

    sg.add(baseCollar, pole, poleCap);

    lines.forEach((text, idx) => {
      const boardTex = createSignTexture(text, '#78350F', '#FEF3C7', maxAnisotropy, '#F59E0B');
      const boardY = 2.74 - idx * 0.72;
      const arrowOffsetX = text.startsWith('←') ? -0.24 : text.startsWith('→') ? 0.24 : 0;

      // Wooden mounting block bridging the pole front face (+0.11) to board back (+0.13)
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.04), signCapMat);
      bracket.position.set(0, boardY, 0.12);

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.6, 0.12),
        [
          signPostMat,
          signPostMat,
          signPostMat,
          signPostMat,
          new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.58 }),
          signPostMat,
        ],
      );
      // Board occupies z ∈ [+0.13, +0.25], completely clear in front of the pole (z ≤ +0.11)
      board.position.set(arrowOffsetX, boardY, 0.19);
      board.castShadow = true;
      sg.add(bracket, board);
    });
    group.add(sg);
  };

  // Verified against canonical 2D/3D coordinates:
  // Kenzo's House (705, 2280), Smart School (1415, 712), Town Market (1820, 720),
  // Signal Bridge (2220, 1440), Boat Pier (2101, 1803), South Bridge (2220, 2237),
  // Officer Bob (2550, 1800), Rank Gate Hills (1900, 2670).
  addDirectionSignpost(1045, 2115, ['← KENZO HOUSE', '→ TOWN & RIVER'], 0.08);
  addDirectionSignpost(1530, 1410, ['↑ SCHOOL & MARKET', '→ SIGNAL BRIDGE'], 0);
  addDirectionSignpost(1600, 1030, ['← SMART SCHOOL', '→ TOWN MARKET'], 0);
  addDirectionSignpost(2035, 1495, ['→ OFFICER BOB', '↓ BOAT PIER'], -0.15);
  addDirectionSignpost(1535, 2245, ['→ SOUTH BRIDGE', '↓ RANK GATE HILLS'], 0.08);
  addDirectionSignpost(2455, 1735, ['↑ SIGNAL BRIDGE', '↓ SOUTH BRIDGE'], -0.18);

  // 6) Scenic Roadside Streetlights & Natural Boulders (InstancedMesh for silky FPS)
  const lampPoints: Array<[number, number]> = [
    [820, 2120],
    [1180, 2120],
    [1420, 2120],
    [1540, 1920],
    [1540, 1660],
    [1540, 1210],
    [1660, 1080],
    [1460, 885],
    [1760, 885],
    [1820, 1390],
    [1990, 1390],
    [1820, 1755],
    [1820, 2190],
    [1990, 2190],
    [1660, 2410],
    [1770, 2545],
    [2440, 1480],
    [2485, 1640],
    [2485, 1980],
    [2440, 2180],
  ];
  const lampPoleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.09, 0.13, 3.1, 6),
    makeStdMat('#334155', 0.55, 0.35),
    lampPoints.length,
  );
  const lampBulbInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.36, 0.42, 0.36),
    warmLanternMat,
    lampPoints.length,
  );
  lampPoleInst.castShadow = true;
  const propDummy = new THREE.Object3D();
  lampPoints.forEach(([gx, gy], i) => {
    const wp = gameToWorld(gx, gy, 'outside');
    const wy = Math.max(0, getGroundHeight(wp.x, wp.z));
    propDummy.position.set(wp.x, wy + 1.55, wp.z);
    propDummy.rotation.set(0, 0, 0);
    propDummy.scale.setScalar(1);
    propDummy.updateMatrix();
    lampPoleInst.setMatrixAt(i, propDummy.matrix);

    propDummy.position.set(wp.x, wy + 3.22, wp.z);
    propDummy.updateMatrix();
    lampBulbInst.setMatrixAt(i, propDummy.matrix);
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampBulbInst.computeBoundingSphere();
  group.add(lampPoleInst, lampBulbInst);

  const boulderSpots: Array<[number, number, number]> = [
    [540, 2020, 1.3],
    [980, 1940, 1.1],
    [1270, 1810, 1.4],
    [1310, 1380, 1.2],
    [1180, 960, 1.5],
    [1890, 1080, 1.25],
    [1940, 1640, 1.1],
    [1910, 2060, 1.3],
    [1360, 2380, 1.45],
    [1640, 2670, 1.6],
    [2050, 2560, 1.5],
    [2430, 1340, 1.2],
    [2690, 1520, 1.4],
    [2710, 1920, 1.35],
    [2460, 2320, 1.25],
    [2210, 2550, 1.4],
  ];
  const boulderInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.85, 0),
    makeStdMat('#78716C', 0.88, 0.05),
    boulderSpots.length,
  );
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  boulderSpots.forEach(([gx, gy, sc], i) => {
    const wp = gameToWorld(gx, gy, 'outside');
    const wy = Math.max(0, getGroundHeight(wp.x, wp.z));
    propDummy.position.set(wp.x, wy + 0.38 * sc, wp.z);
    propDummy.rotation.set(i * 0.4, i * 1.1, 0.15);
    propDummy.scale.set(sc * 1.15, sc * 0.72, sc);
    propDummy.updateMatrix();
    boulderInst.setMatrixAt(i, propDummy.matrix);
  });
  boulderInst.instanceMatrix.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  group.add(boulderInst);

  // All 3 Enterable Buildings (core interactive landmarks present in all regions)
  BUILDINGS.forEach((b) => {
    group.add(buildOutsideBuilding3D(b, maxAnisotropy));
  });

  // Explorer Treasure Chest
  const chestPos = gameToWorld(CHEST.x, CHEST.y, 'outside');
  const chestGroup = new THREE.Group();
  chestGroup.position.set(chestPos.x, 0, chestPos.z);
  const chestBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.05), makeStdMat('#92400E', 0.72));
  chestBase.position.y = 0.425;
  chestBase.castShadow = true;
  const chestBand = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.18, 1.1), makeStdMat('#FACC15', 0.25, 0.8));
  chestBand.position.y = 0.74;
  const chestLock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.14), makeStdMat('#FACC15', 0.2, 0.85));
  chestLock.position.set(0, 0.65, 0.54);

  const chestLidPivot = new THREE.Group();
  chestLidPivot.position.set(0, 0.85, -0.52);
  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.36, 1.06), makeStdMat('#B45309', 0.68));
  chestLid.position.set(0, 0.18, 0.52);
  chestLid.castShadow = true;
  chestLidPivot.add(chestLid);
  chestGroup.add(chestBase, chestBand, chestLock, chestLidPivot);
  group.add(chestGroup);

  // Core Village Blocky Trees (matching collision positions)
  const trunkMat = makeStdMat('#78350F', 0.88);
  const leafDarkMat = makeStdMat('#15803D', 0.75);
  const leafLightMat = makeStdMat('#22C55E', 0.72);
  const trunkGeo = new THREE.BoxGeometry(0.7, 2.2, 0.7);
  const canopy1Geo = new THREE.BoxGeometry(2.6, 1.8, 2.6);
  const canopy2Geo = new THREE.BoxGeometry(1.8, 1.3, 1.8);

  TREES.forEach((tr, idx) => {
    const tp = gameToWorld(tr.x, tr.y, 'outside');
    const ty = Math.max(0, getGroundHeight(tp.x, tp.z));
    const tree = new THREE.Group();
    const scaleVar = 0.9 + ((idx * 37) % 25) * 0.01;
    tree.position.set(tp.x, ty, tp.z);
    tree.scale.setScalar(scaleVar);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    trunk.receiveShadow = true;

    const c1 = new THREE.Mesh(canopy1Geo, leafDarkMat);
    c1.position.y = 2.75;
    c1.castShadow = true;
    c1.receiveShadow = true;

    const c2 = new THREE.Mesh(canopy2Geo, leafLightMat);
    c2.position.y = 3.95;
    c2.castShadow = true;

    tree.add(trunk, c1, c2);
    group.add(tree);
  });

  // Outside Pickable World Items
  const pickups: PickupVisual[] = [];
  WORLD_ITEM_SPAWNS.filter((s) => s.zone === 'outside').forEach((spawn) => {
    const pv = buildPickupVisual(spawn.id, spawn.itemId, 'outside', spawn.x, spawn.y);
    pickups.push(pv);
    group.add(pv.group);
  });

  // Build All 4 Rank Biomes (Spawn Island, Emerald River & Farm, Metro Smart Town, Sky Innovation Citadel)
  const biomes = buildAllFourBiomes(maxAnisotropy);
  (Object.keys(biomes.groups) as WorldRegionId[]).forEach((rId) => {
    biomes.groups[rId].visible = rId === 'spawn_island';
    group.add(biomes.groups[rId]);
  });

  return {
    group,
    islandMesh,
    islandTextures,
    beachRimMat,
    oceanMat,
    waterMesh,
    oceanMesh,
    brokenBridgeGroup,
    repairedBridgeGroup,
    bridgeBeaconMat,
    chestLidPivot,
    pickups,
    biomes,
  };
}

/** Switches organic terrain palette, coast rim, ocean/cloud floor, and visible 3D biome landmarks */
export function applyOutsideRegionTheme(
  world: OutsideWorldRefs,
  regionId: WorldRegionId,
): void {
  const islandMat = world.islandMesh.material as THREE.MeshStandardMaterial;
  if (islandMat.map !== world.islandTextures[regionId]) {
    islandMat.map = world.islandTextures[regionId];
    islandMat.needsUpdate = true;
  }

  if (regionId === 'spawn_island') {
    world.beachRimMat.color.set('#FDE68A');
    world.oceanMat.color.set('#0284C7');
    world.oceanMat.emissive.set('#0369A1');
  } else if (regionId === 'emerald_river') {
    world.beachRimMat.color.set('#D6B88A');
    world.oceanMat.color.set('#0D9488');
    world.oceanMat.emissive.set('#0F766E');
  } else if (regionId === 'metro_town') {
    world.beachRimMat.color.set('#CBD5E1');
    world.oceanMat.color.set('#1D4ED8');
    world.oceanMat.emissive.set('#1E3A8A');
  } else {
    // Sky Innovation Citadel: golden-white highland cliff rim over warm sunset cloud sea
    world.beachRimMat.color.set('#F8FAFC');
    world.oceanMat.color.set('#FDBA74');
    world.oceanMat.emissive.set('#C2410C');
  }

  (Object.keys(world.biomes.groups) as WorldRegionId[]).forEach((rId) => {
    world.biomes.groups[rId].visible = rId === regionId;
  });
}

/* ==================== 3D INTERIOR ROOMS ==================== */
function buildFurniture3D(f: InteriorFurniture, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const c = gameToWorld(f.x + f.w / 2, f.y + f.h / 2, 'house');
  const w = f.w * WORLD_SCALE;
  const d = f.h * WORLD_SCALE;
  g.position.set(c.x, 0, c.z);

  if (f.kind === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, d), makeStdMat('#78350F', 0.8));
    frame.position.y = 0.275;
    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.35, d),
      makeStdMat('#5C2709', 0.82),
    );
    headboard.position.set(-w / 2 + 0.14, 0.675, 0);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.34, d * 0.72),
      makeStdMat('#F8FAFC', 0.85),
    );
    pillow.position.set(-w / 2 + 0.9, 0.72, 0);
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(w - 1.5, 0.32, d - 0.18),
      makeStdMat('#2563EB', 0.75),
    );
    blanket.position.set(0.65, 0.68, 0);
    g.add(frame, headboard, pillow, blanket);
  } else if (f.kind === 'bookshelf' || f.kind === 'snack_shelf') {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(w, 2.7, d), makeStdMat('#78350F', 0.8));
    shelf.position.y = 1.35;
    g.add(shelf);
    const colors =
      f.kind === 'bookshelf'
        ? ['#EF4444', '#3B82F6', '#10B981', '#FACC15', '#A855F7', '#F97316']
        : ['#F59E0B', '#EC4899', '#38BDF8', '#22C55E', '#EF4444', '#FACC15'];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 6; i++) {
        const bw = (w - 0.6) / 6;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(bw * 0.82, 0.72, d * 0.55),
          makeStdMat(colors[(i + row * 2) % colors.length], 0.55),
        );
        book.position.set(-w / 2 + 0.3 + bw * (i + 0.5), 0.78 + row * 1.1, d * 0.25);
        g.add(book);
      }
    }
  } else if (f.kind === 'desk' || f.kind === 'table') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), makeStdMat('#B45309', 0.7));
    top.position.y = 1.15;
    g.add(top);
    const legMat = makeStdMat('#78350F', 0.82);
    for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) {
      for (const sz of [-d / 2 + 0.2, d / 2 - 0.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 0.22), legMat);
        leg.position.set(sx, 0.55, sz);
        g.add(leg);
      }
    }
  } else if (f.kind === 'chair') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), makeStdMat('#B45309', 0.75));
    seat.position.y = 0.75;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.18), makeStdMat('#92400E', 0.8));
    back.position.set(0, 1.25, d / 2 - 0.09);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.75, 0.7, d * 0.75),
      makeStdMat('#78350F', 0.82),
    );
    base.position.y = 0.35;
    g.add(seat, back, base);
  } else if (f.kind === 'toolbox') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, d), makeStdMat('#DC2626', 0.4, 0.35));
    box.position.y = 0.525;
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.28, 0.14),
      makeStdMat('#FACC15', 0.25, 0.8),
    );
    latch.position.set(0, 0.65, d / 2 + 0.04);
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.16, 0.22),
      makeStdMat('#1E293B', 0.5, 0.5),
    );
    handle.position.set(0, 1.18, 0);
    g.add(box, latch, handle);
  } else if (f.kind === 'blackboard') {
    const boardTex = createSignTexture(
      'ENGLISH CLASS · A B C',
      '#14532D',
      '#F8FAFC',
      maxAnisotropy,
      '#B45309',
    );
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, 2.3, 0.26), [
      makeStdMat('#B45309'),
      makeStdMat('#B45309'),
      makeStdMat('#B45309'),
      makeStdMat('#B45309'),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.7 }),
      makeStdMat('#B45309'),
    ]);
    board.position.y = 2.05;
    g.add(board);
  } else if (f.kind === 'globe') {
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.58, 0.85, 10),
      makeStdMat('#78350F', 0.75),
    );
    stand.position.y = 0.425;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.78, 14, 12),
      makeStdMat('#0EA5E9', 0.45, 0.1),
    );
    sphere.position.y = 1.65;
    const land = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 1.05), makeStdMat('#22C55E', 0.7));
    land.position.set(0.15, 1.72, 0.25);
    g.add(stand, sphere, land);
  } else if (f.kind === 'fruit_stand') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), makeStdMat('#92400E', 0.78));
    counter.position.y = 0.575;
    g.add(counter);
    for (let i = 0; i < 4; i++) {
      const fx = -w / 2 + 0.75 + i * ((w - 1.5) / 3);
      const redApple = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 8),
        makeStdMat('#EF4444', 0.35),
      );
      redApple.position.set(fx, 1.35, -0.45);
      const greenFruit = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 10, 8),
        makeStdMat('#22C55E', 0.4),
      );
      greenFruit.position.set(fx, 1.32, 0.45);
      g.add(redApple, greenFruit);
    }
  } else if (f.kind === 'register') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), makeStdMat('#78350F', 0.78));
    counter.position.y = 0.6;
    const reg = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.72, 0.95),
      makeStdMat('#334155', 0.4, 0.5),
    );
    reg.position.set(0, 1.56, 0);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.35, 0.08),
      makeStdMat('#4ADE80', 0.2, 0.1, { emissive: '#22C55E', emissiveIntensity: 0.7 }),
    );
    screen.position.set(0, 1.68, 0.49);
    g.add(counter, reg, screen);
  } else if (f.kind === 'medicine_counter') {
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(w, 1.35, d),
      makeStdMat('#F8FAFC', 0.4, 0.1),
    );
    counter.position.y = 0.675;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.1), makeStdMat('#EF4444', 0.4));
    crossV.position.set(0, 0.7, d / 2 + 0.04);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.32, 0.1), makeStdMat('#EF4444', 0.4));
    crossH.position.set(0, 0.7, d / 2 + 0.04);
    g.add(counter, crossV, crossH);
  } else {
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), makeStdMat('#94A3B8', 0.65));
    block.position.y = 0.6;
    g.add(block);
  }

  g.traverse((ch) => {
    if ((ch as THREE.Mesh).isMesh) {
      ch.castShadow = true;
      ch.receiveShadow = true;
    }
  });

  const label = createNameplateSprite(f.nameEn, '#E2E8F0', 'rgba(15, 23, 42, 0.88)', 1.7, {
    kind: 'furniture',
    showRadius: 5.8,
  });
  label.position.y =
    f.kind === 'bookshelf' || f.kind === 'blackboard' || f.kind === 'snack_shelf' ? 3.3 : 2.2;
  g.add(label);

  return g;
}

export function buildInteriorRoom(
  zone: Exclude<ZoneId, 'outside'>,
  maxAnisotropy: number,
): InteriorWorldRefs {
  const room = INTERIOR_ROOMS[zone];
  const group = new THREE.Group();
  const rw = INTERIOR_W * WORLD_SCALE;
  const rd = INTERIOR_H * WORLD_SCALE;

  const floorTex = createFloorTileTexture(maxAnisotropy, room.floorPrimary, room.floorSecondary, 8, 6);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(rw, 0.5, rd),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 }),
  );
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  group.add(floor);

  if (zone === 'house') {
    const rug = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.05, 5.8), makeStdMat('#0284C7', 0.9));
    rug.position.set(0, 0.03, 2.0);
    rug.receiveShadow = true;
    group.add(rug);
  }

  // Solid 3-sided opaque interior walls (Back/Left/Right) + permanent waist-high front (South) cutaway wall
  // Never uses opacity fading so walls NEVER turn blank white when Kenzo walks near them
  const wallPalette =
    zone === 'house'
      ? { upper: '#E8CFA8', wainscot: '#8B4513', trim: '#78350F', cap: '#A16207' }
      : zone === 'school'
        ? { upper: '#BFDBFE', wainscot: '#1E3A8A', trim: '#1E293B', cap: '#3B82F6' }
        : { upper: '#FDE68A', wainscot: '#0F766E', trim: '#92400E', cap: '#0D9488' };

  const wainscotH = 1.05;
  const upperWallH = 3.65;
  const fullWallH = wainscotH + upperWallH;
  const upperWallMat = makeStdMat(wallPalette.upper, 0.78, 0.02);
  const wainscotMat = makeStdMat(wallPalette.wainscot, 0.72, 0.04);
  const crownTrimMat = makeStdMat(wallPalette.trim, 0.65, 0.06);
  const southCapMat = makeStdMat(wallPalette.cap, 0.58, 0.08);
  const winGlowMat = makeStdMat('#BAE6FD', 0.15, 0.15, {
    emissive: '#7DD3FC',
    emissiveIntensity: 0.36,
  });
  const winTrimMat = makeStdMat('#FFFFFF', 0.55);

  // NORTH FULL OPAQUE WALL (Back wall with wainscot, crown trim & Room Title Banner)
  const northWainscot = new THREE.Mesh(new THREE.BoxGeometry(rw + 1.0, wainscotH, 0.66), wainscotMat);
  northWainscot.position.set(0, wainscotH / 2, -rd / 2 - 0.22);
  northWainscot.receiveShadow = true;
  const northUpper = new THREE.Mesh(new THREE.BoxGeometry(rw + 1.0, upperWallH, 0.62), upperWallMat);
  northUpper.position.set(0, wainscotH + upperWallH / 2, -rd / 2 - 0.24);
  northUpper.receiveShadow = true;
  const northCrown = new THREE.Mesh(new THREE.BoxGeometry(rw + 1.12, 0.22, 0.72), crownTrimMat);
  northCrown.position.set(0, fullWallH + 0.06, -rd / 2 - 0.22);
  group.add(northWainscot, northUpper, northCrown);

  const titleTex = createSignTexture(
    `${room.titleEn} (${room.titleId})`,
    '#0F172A',
    '#F8FAFC',
    maxAnisotropy,
    '#38BDF8',
  );
  const titleBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 1.48),
    new THREE.MeshStandardMaterial({ map: titleTex, roughness: 0.4 }),
  );
  titleBanner.position.set(0, 3.55, -rd / 2 + 0.14);
  group.add(titleBanner);

  // WEST FULL OPAQUE WALL (Left wall with wainscot, crown trim & framed windows)
  const westWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.66, wainscotH, rd + 0.7), wainscotMat);
  westWainscot.position.set(-rw / 2 - 0.22, wainscotH / 2, 0);
  westWainscot.receiveShadow = true;
  const westUpper = new THREE.Mesh(new THREE.BoxGeometry(0.62, upperWallH, rd + 0.7), upperWallMat);
  westUpper.position.set(-rw / 2 - 0.24, wainscotH + upperWallH / 2, 0);
  westUpper.receiveShadow = true;
  const westCrown = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, rd + 0.8), crownTrimMat);
  westCrown.position.set(-rw / 2 - 0.22, fullWallH + 0.06, 0);
  group.add(westWainscot, westUpper, westCrown);

  for (const wz of [-4.2, 4.2]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 2.4), winTrimMat);
    wf.position.set(-rw / 2 + 0.12, 2.75, wz);
    const wp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.48, 2.1), winGlowMat);
    wp.position.set(-rw / 2 + 0.13, 2.75, wz);
    group.add(wf, wp);
  }

  // EAST FULL OPAQUE WALL (Right wall with wainscot, crown trim & framed windows)
  const eastWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.66, wainscotH, rd + 0.7), wainscotMat);
  eastWainscot.position.set(rw / 2 + 0.22, wainscotH / 2, 0);
  eastWainscot.receiveShadow = true;
  const eastUpper = new THREE.Mesh(new THREE.BoxGeometry(0.62, upperWallH, rd + 0.7), upperWallMat);
  eastUpper.position.set(rw / 2 + 0.24, wainscotH + upperWallH / 2, 0);
  eastUpper.receiveShadow = true;
  const eastCrown = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, rd + 0.8), crownTrimMat);
  eastCrown.position.set(rw / 2 + 0.22, fullWallH + 0.06, 0);
  group.add(eastWainscot, eastUpper, eastCrown);

  for (const wz of [-4.2, 4.2]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 2.4), winTrimMat);
    wf.position.set(rw / 2 - 0.12, 2.75, wz);
    const wp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.48, 2.1), winGlowMat);
    wp.position.set(rw / 2 - 0.13, 2.75, wz);
    group.add(wf, wp);
  }

  // SOUTH PERMANENT WAIST-HIGH CUTAWAY FRONT WALL (flanking the open Exit Doorway)
  const southSegW = rw / 2 - 2.3;
  const southWallH = 1.05;
  const southL = new THREE.Mesh(new THREE.BoxGeometry(southSegW, southWallH, 0.62), wainscotMat);
  southL.position.set(-rw / 4 - 1.15, southWallH / 2, rd / 2 + 0.22);
  southL.receiveShadow = true;
  const southCapL = new THREE.Mesh(new THREE.BoxGeometry(southSegW + 0.12, 0.14, 0.72), southCapMat);
  southCapL.position.set(-rw / 4 - 1.15, southWallH + 0.07, rd / 2 + 0.22);

  const southR = new THREE.Mesh(new THREE.BoxGeometry(southSegW, southWallH, 0.62), wainscotMat);
  southR.position.set(rw / 4 + 1.15, southWallH / 2, rd / 2 + 0.22);
  southR.receiveShadow = true;
  const southCapR = new THREE.Mesh(new THREE.BoxGeometry(southSegW + 0.12, 0.14, 0.72), southCapMat);
  southCapR.position.set(rw / 4 + 1.15, southWallH + 0.07, rd / 2 + 0.22);
  group.add(southL, southCapL, southR, southCapR);

  const exitPos = gameToWorld(room.exitX, room.exitY, zone);
  const exitMat = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.1, 1.6),
    makeStdMat('#10B981', 0.4, 0.1, { emissive: '#059669', emissiveIntensity: 0.55 }),
  );
  exitMat.position.set(exitPos.x, 0.05, exitPos.z);

  // Permanent waist-high exit doorway frame posts (never obstruct camera)
  const doorPostMat = makeStdMat('#059669', 0.4, 0.15, { emissive: '#047857', emissiveIntensity: 0.35 });
  const exitPostL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.44), doorPostMat);
  exitPostL.position.set(exitPos.x - 2.25, 0.625, rd / 2 + 0.2);
  const exitPostR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.44), doorPostMat);
  exitPostR.position.set(exitPos.x + 2.25, 0.625, rd / 2 + 0.2);

  const exitSign = createNameplateSprite('EXIT DOOR', '#FFFFFF', 'rgba(5, 150, 105, 0.94)', 1.9, {
    kind: 'pier',
    ownerId: `exit_${zone}`,
    showRadius: 11.5,
  });
  exitSign.position.set(exitPos.x, 1.45, exitPos.z);
  group.add(exitMat, exitPostL, exitPostR, exitSign);

  const furnitureCenters = new Map<string, { x: number; z: number; rx: number; rz: number }>();
  room.furniture.forEach((f) => {
    const fm = buildFurniture3D(f, maxAnisotropy);
    group.add(fm);
    const c = gameToWorld(f.x + f.w / 2, f.y + f.h / 2, zone);
    furnitureCenters.set(f.id, {
      x: c.x,
      z: c.z,
      rx: (f.w * WORLD_SCALE) / 2 + 0.4,
      rz: (f.h * WORLD_SCALE) / 2 + 0.4,
    });
  });

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.12, 24),
    makeStdMat('#FACC15', 0.25, 0.4, {
      emissive: '#FACC15',
      emissiveIntensity: 0.85,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.08;
  highlightRing.visible = false;
  group.add(highlightRing);

  let npcRig: NPCRig | null = null;
  if (room.npc) {
    const npcEntity: NPCEntity = {
      id: room.npc.id,
      name: room.npc.name,
      x: room.npc.x,
      y: room.npc.y,
      shirtColor: room.npc.shirtColor,
      skinColor: room.npc.skinColor,
      hatColor: room.npc.hatColor,
      isMissionNPC: true,
      isMoving: false,
      walkPhase: 0,
    };
    npcRig = createNPCModel(npcEntity, maxAnisotropy);
    const np = gameToWorld(room.npc.x, room.npc.y, zone);
    npcRig.root.position.set(np.x, 0, np.z);
    group.add(npcRig.root);
  }

  const pickups: PickupVisual[] = [];
  WORLD_ITEM_SPAWNS.filter((s) => s.zone === zone).forEach((spawn) => {
    const pv = buildPickupVisual(spawn.id, spawn.itemId, zone, spawn.x, spawn.y);
    pickups.push(pv);
    group.add(pv.group);
  });

  return {
    zone,
    group,
    npcRig,
    highlightRing,
    furnitureCenters,
    pickups,
  };
}
