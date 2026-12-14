import * as THREE from 'three';
import {
  BUILDINGS,
  BuildingDef,
  CARRY_ITEMS,
  EAST_PIER,
  FamilyNpcDef,
  INTERIOR_ROOMS,
  InteriorFurniture,
  InteriorRoomDef,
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
import {
  createCarryItemMesh,
  createFamilyMemberModel,
  createNPCModel,
  FamilyMemberRig,
  NPCRig,
} from './models';
import {
  createOrganicIslandGeometry,
  createOrganicRimGeometry,
  gameToWorld,
  getGroundHeight,
  ISLAND_RZ,
  OUTSIDE_SCALE_FACTOR,
  OUTSIDE_WORLD_SCALE,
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

import {
  buildUnifiedTieredWorld,
  UnifiedTieredWorldBundle,
} from './tieredWorld';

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
  tieredWorld: UnifiedTieredWorldBundle;
}

export interface WallFadeSegment {
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  currentOpacity: number;
}

export interface InteriorWorldRefs {
  zone: Exclude<ZoneId, 'outside'>;
  group: THREE.Group;
  npcRig: NPCRig | null;
  familyRigs: Array<{ def: FamilyNpcDef; rig: FamilyMemberRig }>;
  monitorScreenMats: THREE.MeshStandardMaterial[];
  wallFadeSegments: WallFadeSegment[];
  wallHitMeshes: THREE.Object3D[];
  clockMinuteHand: THREE.Object3D | null;
  clockHourHand: THREE.Object3D | null;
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

  // Attached Home Garage Wing on the +X side (matching the spacious multi-room interior garage across all 4 Ranks)
  const garW = 5.4;
  const garD = d * 0.84;
  const garH = 3.1;
  const garCx = w / 2 + garW / 2 - 0.12;
  const garCz = 0.25;
  const garPlinth = new THREE.Mesh(new THREE.BoxGeometry(garW + 0.25, 0.32, garD + 0.25), stoneMat);
  garPlinth.position.set(garCx, 0.16, garCz);
  garPlinth.receiveShadow = true;
  const garBody = new THREE.Mesh(new THREE.BoxGeometry(garW, garH, garD), wallMat);
  garBody.position.set(garCx, 0.32 + garH / 2, garCz);
  garBody.castShadow = true;
  garBody.receiveShadow = true;
  const garRoof = new THREE.Mesh(new THREE.BoxGeometry(garW + 0.65, 0.32, garD + 0.72), roofMat);
  garRoof.position.set(garCx + 0.12, 0.32 + garH + 0.24, garCz);
  garRoof.rotation.z = -0.14;
  garRoof.castShadow = true;
  const garDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.45, 0.16),
    woodDarkMat,
  );
  garDoorFrame.position.set(garCx, 1.54, garCz + garD / 2 + 0.04);
  const garDoorMat = makeStdMat('#CBD5E1', 0.45, 0.25);
  const garDoor = new THREE.Mesh(new THREE.BoxGeometry(3.32, 2.28, 0.18), garDoorMat);
  garDoor.position.set(garCx, 1.48, garCz + garD / 2 + 0.06);
  g.add(garPlinth, garBody, garRoof, garDoorFrame, garDoor);

  // Garage horizontal panel ribs + top glass transom lites + concrete driveway pad
  const ribMat = makeStdMat('#94A3B8', 0.5, 0.3);
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.06, 0.22), ribMat);
    rib.position.set(garCx, 0.75 + r * 0.42, garCz + garD / 2 + 0.08);
    g.add(rib);
  }
  for (let k = -1; k <= 1; k++) {
    const lite = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.22), winPaneMat);
    lite.position.set(garCx + k * 0.98, 2.32, garCz + garD / 2 + 0.08);
    g.add(lite);
  }
  const driveway = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.06, 2.4),
    makeStdMat('#94A3B8', 0.88, 0.04),
  );
  driveway.position.set(garCx, 0.03, garCz + garD / 2 + 1.25);
  driveway.receiveShadow = true;
  g.add(driveway);

  // Move right-side window onto the outer east wall of the attached garage wing
  addFramedWindow(garCx + garW / 2 + 0.04, 1.9, garCz, Math.PI / 2);

  // Terracotta Flower Pots flanking the Front Porch Steps
  const potMat = makeStdMat('#C2410C', 0.75, 0.05);
  const leafMat = makeStdMat('#16A34A', 0.65);
  for (const sx of [-1, 1]) {
    const px = doorOffsetX + sx * 1.42;
    const pz = d / 2 + 1.05;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.36, 10), potMat);
    pot.position.set(px, 0.44, pz);
    const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), leafMat);
    foliage.position.set(px, 0.72, pz);
    const blossom = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 7, 6),
      makeStdMat(sx < 0 ? '#F43F5E' : '#FACC15', 0.45),
    );
    blossom.position.set(px, 0.94, pz);
    g.add(pot, foliage, blossom);
  }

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

  // Front-Yard White Picket Fence flanking the walkway (wide center gap for the player)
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
  g.scale.setScalar(OUTSIDE_SCALE_FACTOR);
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
  g.scale.setScalar(OUTSIDE_SCALE_FACTOR);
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
  g.scale.setScalar(OUTSIDE_SCALE_FACTOR);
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

export function buildOutsideWorld(
  maxAnisotropy: number,
  localPlayerName?: string,
): OutsideWorldRefs {
  const group = new THREE.Group();

  // Extended Horizon Ocean / Cloud Sea Floor Plane spanning past the >1,400-unit 4-tier world
  const oceanMat = makeStdMat('#0284C7', 0.28, 0.12, {
    emissive: '#0369A1',
    emissiveIntensity: 0.14,
  });
  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(5600, 5600), oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(0, -0.95, -460);
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);

  // Organic Coastal Sand / Cliff Rim beneath the 3x Expanded Island
  const beachRimGeo = createOrganicRimGeometry(0.91, 1.11, -0.35, -5.2, 84);
  const beachRimMat = makeStdMat('#FDE68A', 0.88, 0.02);
  const beachRim = new THREE.Mesh(beachRimGeo, beachRimMat);
  beachRim.receiveShadow = true;
  group.add(beachRim);

  // Per-region Organic Island Surface Textures (swapped cleanly without rebuilding geometry)
  const islandTextures: Record<WorldRegionId, THREE.CanvasTexture> = {
    spawn_island: createGrassStudTexture(maxAnisotropy, '#43B86E', '#38A660', 132, 132),
    emerald_river: createGrassStudTexture(maxAnisotropy, '#2EA459', '#25904C', 132, 132),
    metro_town: createGrassStudTexture(maxAnisotropy, '#4AA878', '#3F976A', 132, 132),
    sky_citadel: createGrassStudTexture(maxAnisotropy, '#6CC4A1', '#5BB491', 132, 132),
  };

  // Organic 3x Expanded Island Surface with Rolling Hills & Carved River Valley
  const islandGeo = createOrganicIslandGeometry(84, 38);
  const islandMat = new THREE.MeshStandardMaterial({
    map: islandTextures.spawn_island,
    roughness: 0.84,
    metalness: 0.02,
  });
  const islandMesh = new THREE.Mesh(islandGeo, islandMat);
  islandMesh.receiveShadow = true;
  group.add(islandMesh);

  // Shimmering 3D River Water Channel running through the vast 3x organic island valley
  const riverW = RIVER.w * OUTSIDE_WORLD_SCALE;
  const riverLen = ISLAND_RZ * 2.26;
  const waterMat = makeStdMat('#0EA5E9', 0.16, 0.18, {
    emissive: '#0284C7',
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.88,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(riverW + 4.2, riverLen), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(RIVER_CENTER_WX, -0.22, 0);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Natural Embankment Borders along the river stretch
  const bankMat = makeStdMat('#8B5A2B', 0.86);
  for (const bx of [RIVER_CENTER_WX - RIVER_HALF_W - 0.72, RIVER_CENTER_WX + RIVER_HALF_W + 0.72]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 404), bankMat);
    bank.position.set(bx, -0.1, 0);
    bank.receiveShadow = true;
    group.add(bank);
  }

  // Spawn Pad Plaza (Southwest Crossroads near Kenzo's House & Bicycle Garage)
  const spawnCenter = gameToWorld(DEFAULT_PLAYER_X, DEFAULT_PLAYER_Y, 'outside');
  const spawnPad = new THREE.Mesh(
    new THREE.BoxGeometry(16.0, 0.22, 13.5),
    makeStdMat('#E2E8F0', 0.55, 0.1),
  );
  spawnPad.position.set(spawnCenter.x, 0.11, spawnCenter.z);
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
    new THREE.PlaneGeometry(13.2, 3.4),
    new THREE.MeshStandardMaterial({
      map: spawnSignTex,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  spawnDecal.rotation.x = -Math.PI / 2;
  spawnDecal.position.set(spawnCenter.x, 0.235, spawnCenter.z);
  group.add(spawnDecal);

  // Wooden Boat Piers (West & East)
  const plankTex = createWoodPlankTexture(maxAnisotropy);
  const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.78 });
  const addPier = (p: { x: number; y: number; w: number; h: number }, label: string) => {
    const c = gameToWorld(p.x + p.w / 2, p.y + p.h / 2, 'outside');
    const pw = p.w * OUTSIDE_WORLD_SCALE;
    const pd = p.h * OUTSIDE_WORLD_SCALE;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.36, pd), plankMat);
    deck.position.set(c.x, 0.18, c.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    for (const sx of [-pw / 2 + 0.45, pw / 2 - 0.45]) {
      for (const sz of [-pd / 2 + 0.45, pd / 2 - 0.45]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.26, 1.8, 6),
          makeStdMat('#451A03', 0.85),
        );
        post.position.set(c.x + sx, 0.15, c.z + sz);
        group.add(post);
      }
    }
    const sign = createNameplateSprite(label, '#FEF3C7', 'rgba(120, 53, 15, 0.9)', 1.7, {
      kind: 'pier',
      ownerId: label === 'EAST PIER' ? 'pier_east' : 'pier_west',
      showRadius: 22.0,
    });
    sign.position.set(c.x, 2.35, c.z);
    group.add(sign);
  };
  addPier(WEST_PIER, 'BOAT PIER');
  addPier(EAST_PIER, 'EAST PIER');

  // Signal Bridge (Broken vs Repaired) — scaled cleanly to span the 3x wide river!
  const bridgeCenter = gameToWorld(BRIDGE.x + BRIDGE.w / 2, BRIDGE.y + BRIDGE.h / 2, 'outside');
  const bW = BRIDGE.w * WORLD_SCALE;
  const bD = BRIDGE.h * WORLD_SCALE;

  const brokenBridgeGroup = new THREE.Group();
  brokenBridgeGroup.position.set(bridgeCenter.x, 0, bridgeCenter.z);
  brokenBridgeGroup.scale.set(OUTSIDE_SCALE_FACTOR, 2.0, OUTSIDE_SCALE_FACTOR);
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
    showRadius: 34.0,
  });
  brokenTag.position.set(0, 2.5, 0);
  brokenBridgeGroup.add(stubL, stubR, brokenPlank, beaconPole, beaconBulb, brokenTag);
  group.add(brokenBridgeGroup);

  const repairedBridgeGroup = new THREE.Group();
  repairedBridgeGroup.position.set(bridgeCenter.x, 0, bridgeCenter.z);
  repairedBridgeGroup.scale.set(OUTSIDE_SCALE_FACTOR, 2.0, OUTSIDE_SCALE_FACTOR);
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
    showRadius: 28.0,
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
  southBridgeGroup.scale.set(OUTSIDE_SCALE_FACTOR, 2.0, OUTSIDE_SCALE_FACTOR);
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
    showRadius: 34.0,
  });
  southBridgeTag.position.set(0, 2.45, 0);
  southBridgeGroup.add(southBridgeTag);
  group.add(southBridgeGroup);

  // District Landmarks (Bicycle Garage, Scooter Park, East Outpost Pavilion, South Next-Rank Gate)
  // 1) Southwest Bicycle Garage beside Kenzo's House
  const bikeGarPos = gameToWorld(845, 2320, 'outside');
  const bikeGarage = new THREE.Group();
  bikeGarage.position.set(bikeGarPos.x, 0, bikeGarPos.z);
  bikeGarage.scale.setScalar(2.2);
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
    showRadius: 34.0,
  });
  bgTag.position.set(0, 3.45, 0);
  bikeGarage.add(bgTag);
  group.add(bikeGarage);

  // 2) North-Center Scooter Parking Station
  const scootParkPos = gameToWorld(1610, 945, 'outside');
  const scootPark = new THREE.Group();
  scootPark.position.set(scootParkPos.x, 0, scootParkPos.z);
  scootPark.scale.setScalar(2.2);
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
    showRadius: 34.0,
  });
  spTag.position.set(0, 3.25, -1.2);
  scootPark.add(spBase, spStrip, spArchL, spArchR, spTop, spTag);
  group.add(scootPark);

  // 3) East Island Mission Outpost Plaza around Officer Bob
  const eastPlazaPos = gameToWorld(2550, 1800, 'outside');
  const eastPlaza = new THREE.Group();
  eastPlaza.position.set(eastPlazaPos.x, 0, eastPlazaPos.z);
  eastPlaza.scale.setScalar(2.4);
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
    showRadius: 48.0,
  });
  epTag.position.set(0, 4.4, -4.6);
  eastPlaza.add(epTag);
  group.add(eastPlaza);

  // 4) South Adventure Hills: Next-Rank Gate Guard Post & Archway
  const gatePos = gameToWorld(RANK_GATE.x, RANK_GATE.y, 'outside');
  const gateGroundY = Math.max(0, getGroundHeight(gatePos.x, gatePos.z));
  const rankGateGroup = new THREE.Group();
  rankGateGroup.position.set(gatePos.x, gateGroundY, gatePos.z);
  rankGateGroup.scale.setScalar(2.6);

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
    showRadius: 56.0,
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
    sg.scale.setScalar(1.7);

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
  addDirectionSignpost(1045, 2115, ['← HOUSING PLOTS 1-8', '→ TOWN & RIVER'], 0.08);
  addDirectionSignpost(1530, 1410, ['↑ SCHOOL & MARKET', '→ SIGNAL BRIDGE'], 0);
  addDirectionSignpost(1600, 1030, ['← SMART SCHOOL', '→ TOWN MARKET'], 0);
  addDirectionSignpost(2035, 1495, ['→ OFFICER BOB', '↓ BOAT PIER'], -0.15);
  addDirectionSignpost(1535, 2245, ['→ SOUTH BRIDGE', '↓ RANK GATE HILLS'], 0.08);
  addDirectionSignpost(2455, 1735, ['↑ SIGNAL BRIDGE', '↓ SOUTH BRIDGE'], -0.18);

  // 6) Classic Wrought-Iron Streetlights (Lampu Jalan Klasik) & Natural Boulders (InstancedMesh)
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
  const classicIronMat = makeStdMat('#1E293B', 0.42, 0.58);
  const lampBaseInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.32, 0.46, 0.9, 8),
    classicIronMat,
    lampPoints.length,
  );
  const lampPoleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.14, 0.22, 5.6, 8),
    classicIronMat,
    lampPoints.length,
  );
  const lampBulbInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.46, 0.34, 0.95, 6),
    warmLanternMat,
    lampPoints.length,
  );
  const lampCapInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.62, 0.55, 6),
    classicIronMat,
    lampPoints.length,
  );
  lampPoleInst.castShadow = true;
  const propDummy = new THREE.Object3D();
  lampPoints.forEach(([gx, gy], i) => {
    const wp = gameToWorld(gx, gy, 'outside');
    const wy = Math.max(0, getGroundHeight(wp.x, wp.z));
    propDummy.rotation.set(0, 0, 0);
    propDummy.scale.setScalar(1);

    propDummy.position.set(wp.x, wy + 0.45, wp.z);
    propDummy.updateMatrix();
    lampBaseInst.setMatrixAt(i, propDummy.matrix);

    propDummy.position.set(wp.x, wy + 3.2, wp.z);
    propDummy.updateMatrix();
    lampPoleInst.setMatrixAt(i, propDummy.matrix);

    propDummy.position.set(wp.x, wy + 6.35, wp.z);
    propDummy.updateMatrix();
    lampBulbInst.setMatrixAt(i, propDummy.matrix);

    propDummy.position.set(wp.x, wy + 7.05, wp.z);
    propDummy.updateMatrix();
    lampCapInst.setMatrixAt(i, propDummy.matrix);
  });
  lampBaseInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampCapInst.instanceMatrix.needsUpdate = true;
  lampBaseInst.computeBoundingSphere();
  lampPoleInst.computeBoundingSphere();
  lampBulbInst.computeBoundingSphere();
  lampCapInst.computeBoundingSphere();
  group.add(lampBaseInst, lampPoleInst, lampBulbInst, lampCapInst);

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
    new THREE.DodecahedronGeometry(1.75, 0),
    makeStdMat('#78716C', 0.88, 0.05),
    boulderSpots.length,
  );
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  boulderSpots.forEach(([gx, gy, sc], i) => {
    const wp = gameToWorld(gx, gy, 'outside');
    const wy = Math.max(0, getGroundHeight(wp.x, wp.z));
    propDummy.position.set(wp.x, wy + 0.72 * sc, wp.z);
    propDummy.rotation.set(i * 0.4, i * 1.1, 0.15);
    propDummy.scale.set(sc * 1.15, sc * 0.72, sc);
    propDummy.updateMatrix();
    boulderInst.setMatrixAt(i, propDummy.matrix);
  });
  boulderInst.instanceMatrix.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  group.add(boulderInst);

  // Enterable Civic Buildings (Smart School & Town Market; player houses now spawn dynamically on Plots #1–#8)
  BUILDINGS.forEach((b) => {
    if (b.id === 'house') return;
    group.add(buildOutsideBuilding3D(b, maxAnisotropy));
  });

  // Explorer Treasure Chest
  const chestPos = gameToWorld(CHEST.x, CHEST.y, 'outside');
  const chestGroup = new THREE.Group();
  chestGroup.position.set(chestPos.x, 0, chestPos.z);
  chestGroup.scale.setScalar(1.35);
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

  // Curated Outer-Perimeter Framing Trees (varied sizes & light-green / emerald / pine foliage)
  const trunkMat = makeStdMat('#78350F', 0.88);
  const foliagePalette = [
    makeStdMat('#4ADE80', 0.72), // Light green
    makeStdMat('#10B981', 0.74), // Emerald
    makeStdMat('#15803D', 0.78), // Deep pine
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 2.5, 7);
  const canopy1Geo = new THREE.ConeGeometry(2.35, 3.2, 7);
  const canopy2Geo = new THREE.ConeGeometry(1.6, 2.4, 7);

  TREES.forEach((tr, idx) => {
    const tp = gameToWorld(tr.x, tr.y, 'outside');
    const ty = Math.max(0, getGroundHeight(tp.x, tp.z));
    const tree = new THREE.Group();
    const scaleVar = (0.85 + ((idx * 37) % 45) * 0.012) * 2.1;
    tree.position.set(tp.x, ty, tp.z);
    tree.scale.setScalar(scaleVar);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.25;
    trunk.castShadow = true;
    trunk.receiveShadow = true;

    const c1 = new THREE.Mesh(canopy1Geo, foliagePalette[idx % foliagePalette.length]);
    c1.position.y = 3.55;
    c1.castShadow = true;
    c1.receiveShadow = true;

    const c2 = new THREE.Mesh(canopy2Geo, foliagePalette[(idx + 1) % foliagePalette.length]);
    c2.position.y = 5.35;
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

  // Build Spawn Valley ground landmarks (permanently visible in the unified 4-tier world)
  const biomes = buildAllFourBiomes(maxAnisotropy);
  (Object.keys(biomes.groups) as WorldRegionId[]).forEach((rId) => {
    biomes.groups[rId].visible = rId === 'spawn_island';
    group.add(biomes.groups[rId]);
  });

  // Build Unified Northern Tiered Zones (Zona 2 Explorer Ridge, Zona 3 Adventurer Tech Plaza,
  // Zona 4 PRO Golden Citadel + Honor Balcony) & all 3 Translucent Rank Forcefield Energy Gates
  const tieredWorld = buildUnifiedTieredWorld(maxAnisotropy);
  group.add(tieredWorld.group);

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
    tieredWorld,
  };
}

/** Keeps the unified 4-tier open world visually coherent across all Rank elevations */
export function applyOutsideRegionTheme(
  world: OutsideWorldRefs,
  _regionId: WorldRegionId,
): void {
  const islandMat = world.islandMesh.material as THREE.MeshStandardMaterial;
  if (islandMat.map !== world.islandTextures.spawn_island) {
    islandMat.map = world.islandTextures.spawn_island;
    islandMat.needsUpdate = true;
  }

  world.beachRimMat.color.set('#FDE68A');
  world.oceanMat.color.set('#0284C7');
  world.oceanMat.emissive.set('#0369A1');

  // Keep Spawn Valley biome permanently visible beneath the 3 always-visible northern tiered zones
  (Object.keys(world.biomes.groups) as WorldRegionId[]).forEach((rId) => {
    world.biomes.groups[rId].visible = rId === 'spawn_island';
  });
}

/* ==================== 3D INTERIOR ROOMS ==================== */
function buildFurniture3D(
  f: InteriorFurniture,
  zone: Exclude<ZoneId, 'outside'>,
  maxAnisotropy: number,
  monitorScreenMats: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  const c = gameToWorld(f.x + f.w / 2, f.y + f.h / 2, zone);
  const w = f.w * WORLD_SCALE;
  const d = f.h * WORLD_SCALE;
  g.position.set(c.x, 0, c.z);

  let labelY = 2.25;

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
  } else if (f.kind === 'master_bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.62, d), makeStdMat('#713F12', 0.72));
    frame.position.y = 0.31;
    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.65, d + 0.12),
      makeStdMat('#581C0C', 0.76),
    );
    headboard.position.set(-w / 2 + 0.16, 0.825, 0);
    const goldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, d + 0.16),
      makeStdMat('#FACC15', 0.28, 0.75),
    );
    goldTrim.position.set(-w / 2 + 0.16, 1.68, 0);
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.36, 0.34, d - 0.16),
      makeStdMat('#FEFCE8', 0.84),
    );
    mattress.position.set(0.14, 0.72, 0);
    const duvet = new THREE.Mesh(
      new THREE.BoxGeometry(w - 1.7, 0.36, d - 0.12),
      makeStdMat('#9F1239', 0.78),
    );
    duvet.position.set(0.74, 0.76, 0);
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.39, d - 0.08),
      makeStdMat('#F59E0B', 0.65),
    );
    runner.position.set(w / 2 - 0.65, 0.77, 0);
    for (const pz of [-d * 0.24, d * 0.24]) {
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.32, d * 0.38),
        makeStdMat('#FFFFFF', 0.86),
      );
      pillow.position.set(-w / 2 + 0.92, 0.94, pz);
      g.add(pillow);
    }
    g.add(frame, headboard, goldTrim, mattress, duvet, runner);
    labelY = 2.45;
  } else if (f.kind === 'sofa') {
    const fabricMat = makeStdMat('#0284C7', 0.82, 0.02);
    const cushionMat = makeStdMat('#0EA5E9', 0.78, 0.02);
    const woodLegsMat = makeStdMat('#78350F', 0.78);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d - 0.15), fabricMat);
    base.position.set(0, 0.32, 0);
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(w - 0.65, 0.22, d - 0.55), cushionMat);
    seatCushion.position.set(0, 0.58, 0.15);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.58), fabricMat);
    backrest.position.set(0, 0.96, -d / 2 + 0.32);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, d - 0.1), fabricMat);
    armL.position.set(-w / 2 + 0.21, 0.66, 0);
    const armR = armL.clone();
    armR.position.x = w / 2 - 0.21;
    const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 0.24), makeStdMat('#FACC15', 0.82));
    pillowL.position.set(-w / 2 + 0.72, 0.96, -d / 2 + 0.72);
    pillowL.rotation.z = 0.18;
    const pillowR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 0.24), makeStdMat('#FB7185', 0.82));
    pillowR.position.set(w / 2 - 0.72, 0.96, -d / 2 + 0.72);
    pillowR.rotation.z = -0.18;
    g.add(base, seatCushion, backrest, armL, armR, pillowL, pillowR);
    for (const sx of [-w / 2 + 0.26, w / 2 - 0.26]) {
      for (const sz of [-d / 2 + 0.26, d / 2 - 0.26]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 8), woodLegsMat);
        foot.position.set(sx, 0.08, sz);
        g.add(foot);
      }
    }
    labelY = 2.55;
  } else if (f.kind === 'coffee_table') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), makeStdMat('#B45309', 0.64));
    top.position.y = 0.72;
    const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.1, d - 0.4), makeStdMat('#92400E', 0.74));
    lowerShelf.position.y = 0.32;
    g.add(top, lowerShelf);
    const legMat = makeStdMat('#78350F', 0.78);
    for (const sx of [-w / 2 + 0.22, w / 2 - 0.22]) {
      for (const sz of [-d / 2 + 0.22, d / 2 - 0.22]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), legMat);
        leg.position.set(sx, 0.35, sz);
        g.add(leg);
      }
    }
    // Cozy tea tray + teapot + fruit bowl
    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.95), makeStdMat('#FEF3C7', 0.55));
    tray.position.set(-0.5, 0.83, 0);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), makeStdMat('#F43F5E', 0.32, 0.1));
    pot.position.set(-0.7, 1.02, 0);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.18, 10), makeStdMat('#FFFFFF', 0.35));
    cup.position.set(-0.15, 0.94, 0.15);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.2, 0.18, 12), makeStdMat('#0EA5E9', 0.4));
    bowl.position.set(0.85, 0.9, 0);
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), makeStdMat('#EF4444', 0.35));
    apple.position.set(0.8, 1.04, 0.05);
    const orange = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), makeStdMat('#F97316', 0.4));
    orange.position.set(0.98, 1.03, -0.06);
    g.add(tray, pot, cup, bowl, apple, orange);
    labelY = 1.95;
  } else if (f.kind === 'floor_lamp') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.52, 0.14, 14),
      makeStdMat('#D97706', 0.28, 0.75),
    );
    base.position.y = 0.07;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 2.35, 10),
      makeStdMat('#F59E0B', 0.28, 0.78),
    );
    pole.position.y = 1.25;
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.54, 0.74, 14),
      makeStdMat('#FEF3C7', 0.35, 0.04, { emissive: '#FDE047', emissiveIntensity: 0.7 }),
    );
    shade.position.y = 2.58;
    g.add(base, pole, shade);
    labelY = 3.45;
  } else if (f.kind === 'tv') {
    // Wide Wooden Media Console + Flatscreen Smart TV facing North (-Z) toward the Comfy Sofa
    const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, d), makeStdMat('#78350F', 0.72));
    consoleMesh.position.y = 0.475;
    const drawerL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.52, 0.08), makeStdMat('#B45309', 0.68));
    drawerL.position.set(-w * 0.24, 0.48, -d / 2 - 0.02);
    const drawerR = drawerL.clone();
    drawerR.position.x = w * 0.24;
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.42), makeStdMat('#1E293B', 0.4, 0.6));
    tvStand.position.set(0, 1.08, 0);
    const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 1.85, 0.16), makeStdMat('#0F172A', 0.3, 0.55));
    tvBezel.position.set(0, 2.1, 0);
    const tvScreenMat = makeStdMat('#38BDF8', 0.12, 0.1, {
      emissive: '#0284C7',
      emissiveIntensity: 0.82,
    });
    monitorScreenMats.push(tvScreenMat);
    const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 1.62, 0.19), tvScreenMat);
    tvScreen.position.set(0, 2.1, -0.02);
    g.add(consoleMesh, drawerL, drawerR, tvStand, tvBezel, tvScreen);
    labelY = 3.55;
  } else if (f.kind === 'wardrobe') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 2.95, d), makeStdMat('#92400E', 0.72));
    body.position.y = 1.475;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.2, d + 0.18), makeStdMat('#78350F', 0.75));
    crown.position.y = 3.04;
    const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.65, 0.06), makeStdMat('#451A03', 0.8));
    doorSeam.position.set(0, 1.48, d / 2 + 0.02);
    const handleMat = makeStdMat('#FACC15', 0.24, 0.82);
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.1), handleMat);
    handleL.position.set(-0.22, 1.48, d / 2 + 0.06);
    const handleR = handleL.clone();
    handleR.position.x = 0.22;
    g.add(body, crown, doorSeam, handleL, handleR);
    labelY = 3.55;
  } else if (f.kind === 'creative_desk') {
    // Dad's Wide Studio Desk + Large Glowing Computer Monitor + Keyboard + Mouse + PC Tower (facing +Z South toward Dad)
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), makeStdMat('#E2E8F0', 0.48, 0.1));
    deskTop.position.y = 1.24;
    const deskAccent = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.08), makeStdMat('#0EA5E9', 0.3, 0.4));
    deskAccent.position.set(0, 1.24, d / 2 + 0.02);
    const legMat = makeStdMat('#1E293B', 0.42, 0.65);
    for (const sx of [-w / 2 + 0.24, w / 2 - 0.24]) {
      const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, d - 0.25), legMat);
      sideFrame.position.set(sx, 0.6, 0);
      g.add(sideFrame);
    }
    // Glowing Wide Studio Monitor
    const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.2), legMat);
    monStand.position.set(0, 1.56, -d * 0.22);
    const monBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.56), legMat);
    monBase.position.set(0, 1.36, -d * 0.22);
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.65, 0.14), makeStdMat('#0F172A', 0.3, 0.55));
    monFrame.position.set(0, 2.32, -d * 0.18);
    const monScreenMat = makeStdMat('#BAE6FD', 0.12, 0.12, {
      emissive: '#38BDF8',
      emissiveIntensity: 0.95,
    });
    monitorScreenMats.push(monScreenMat);
    const monScreen = new THREE.Mesh(new THREE.BoxGeometry(2.96, 1.44, 0.16), monScreenMat);
    monScreen.position.set(0, 2.32, -d * 0.15);
    // Creative color bars on screen
    const uiBar1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.24, 0.18),
      makeStdMat('#F43F5E', 0.2, 0.1, { emissive: '#FB7185', emissiveIntensity: 0.6 }),
    );
    uiBar1.position.set(-0.75, 2.52, -d * 0.14);
    const uiBar2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.5, 0.18),
      makeStdMat('#FACC15', 0.2, 0.1, { emissive: '#FDE047', emissiveIntensity: 0.55 }),
    );
    uiBar2.position.set(0.55, 2.25, -d * 0.14);
    // Mechanical Keyboard + Mouse + Studio Desk Lamp + PC Tower
    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 0.55), makeStdMat('#334155', 0.45, 0.4));
    keyboard.position.set(-0.2, 1.37, d * 0.18);
    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.38), makeStdMat('#0EA5E9', 0.35, 0.3));
    mouse.position.set(1.05, 1.37, d * 0.2);
    const pcTower = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.05, 1.55), makeStdMat('#0F172A', 0.38, 0.6));
    pcTower.position.set(w / 2 - 0.85, 0.525, -0.1);
    const pcGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.78, 0.12),
      makeStdMat('#22D3EE', 0.15, 0.2, { emissive: '#06B6D4', emissiveIntensity: 0.9 }),
    );
    pcGlow.position.set(w / 2 - 0.85, 0.56, 0.68);
    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), makeStdMat('#F59E0B', 0.3, 0.7));
    lampArm.position.set(-w / 2 + 0.75, 1.75, -d * 0.15);
    lampArm.rotation.z = -0.25;
    const lampHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.36, 10),
      makeStdMat('#FEF08A', 0.25, 0.2, { emissive: '#FACC15', emissiveIntensity: 0.75 }),
    );
    lampHead.position.set(-w / 2 + 1.02, 2.15, -d * 0.15);
    lampHead.rotation.z = 0.45;
    g.add(
      deskTop,
      deskAccent,
      monStand,
      monBase,
      monFrame,
      monScreen,
      uiBar1,
      uiBar2,
      keyboard,
      mouse,
      pcTower,
      pcGlow,
      lampArm,
      lampHead,
    );
    labelY = 3.55;
  } else if (f.kind === 'design_laptop') {
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), makeStdMat('#475569', 0.55, 0.2));
    tableTop.position.y = 1.15;
    const legMat = makeStdMat('#1E293B', 0.45, 0.6);
    for (const sx of [-w / 2 + 0.18, w / 2 - 0.18]) {
      for (const sz of [-d / 2 + 0.18, d / 2 - 0.18]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), legMat);
        leg.position.set(sx, 0.55, sz);
        g.add(leg);
      }
    }
    const lapBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.92), makeStdMat('#CBD5E1', 0.3, 0.7));
    lapBase.position.set(-0.35, 1.27, 0.1);
    const lapScreenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.92, 0.07), makeStdMat('#94A3B8', 0.3, 0.7));
    lapScreenFrame.position.set(-0.35, 1.7, -0.34);
    lapScreenFrame.rotation.x = -0.22;
    const lapScreenMat = makeStdMat('#A7F3D0', 0.12, 0.1, {
      emissive: '#10B981',
      emissiveIntensity: 0.85,
    });
    monitorScreenMats.push(lapScreenMat);
    const lapScreen = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.78, 0.09), lapScreenMat);
    lapScreen.position.set(-0.35, 1.7, -0.32);
    lapScreen.rotation.x = -0.22;
    const sketchPad = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 0.65), makeStdMat('#0F172A', 0.45, 0.3));
    sketchPad.position.set(0.88, 1.26, 0.12);
    g.add(tableTop, lapBase, lapScreenFrame, lapScreen, sketchPad);
    labelY = 2.65;
  } else if (f.kind === 'studio_shelf') {
    const rackMat = makeStdMat('#334155', 0.45, 0.55);
    const plankMat = makeStdMat('#B45309', 0.7);
    for (const sx of [-w / 2 + 0.1, w / 2 - 0.1]) {
      for (const sz of [-d / 2 + 0.1, d / 2 - 0.1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.14), rackMat);
        post.position.set(sx, 1.275, sz);
        g.add(post);
      }
    }
    const itemCols = ['#F43F5E', '#38BDF8', '#FACC15', '#22C55E', '#A855F7'];
    for (let tier = 0; tier < 3; tier++) {
      const py = 0.55 + tier * 0.88;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), plankMat);
      plank.position.y = py;
      g.add(plank);
      for (let i = 0; i < 3; i++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.55, 0.44, d * 0.24),
          makeStdMat(itemCols[(tier * 2 + i) % itemCols.length], 0.5),
        );
        box.position.set(0, py + 0.27, -d * 0.3 + i * d * 0.3);
        g.add(box);
      }
    }
    labelY = 3.2;
  } else if (f.kind === 'nightstand') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, d), makeStdMat('#78350F', 0.74));
    body.position.y = 0.475;
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.34, 0.08), makeStdMat('#92400E', 0.7));
    drawer.position.set(0, 0.58, d / 2 + 0.02);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), makeStdMat('#FACC15', 0.25, 0.8));
    knob.position.set(0, 0.58, d / 2 + 0.09);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 10), makeStdMat('#D97706', 0.3, 0.7));
    lampBase.position.set(-0.25, 1.08, 0);
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.32, 0.38, 12),
      makeStdMat('#FEF3C7', 0.35, 0.05, { emissive: '#FDE047', emissiveIntensity: 0.6 }),
    );
    lampShade.position.set(-0.25, 1.4, 0);
    const clock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.16), makeStdMat('#0F172A', 0.4, 0.4));
    clock.position.set(0.38, 1.07, 0.15);
    g.add(body, drawer, knob, lampBase, lampShade, clock);
    labelY = 2.15;
  } else if (f.kind === 'welcome_mat') {
    const matTex = createSignTexture('WELCOME', '#92400E', '#FEF3C7', maxAnisotropy, '#D97706');
    const matMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), [
      makeStdMat('#78350F', 0.9),
      makeStdMat('#78350F', 0.9),
      new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.88 }),
      makeStdMat('#78350F', 0.9),
      makeStdMat('#78350F', 0.9),
      makeStdMat('#78350F', 0.9),
    ]);
    matMesh.position.y = 0.045;
    g.add(matMesh);
    labelY = 1.45;
  } else if (f.kind === 'flower_pot') {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.38, 0.74, 12),
      makeStdMat('#C2410C', 0.76, 0.05),
    );
    pot.position.y = 0.37;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.56, 0.14, 12),
      makeStdMat('#EA580C', 0.72),
    );
    rim.position.y = 0.74;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.08, 10),
      makeStdMat('#451A03', 0.92),
    );
    soil.position.y = 0.78;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), makeStdMat('#16A34A', 0.68));
    bush.position.y = 1.18;
    g.add(pot, rim, soil, bush);
    const bloomOffsets: Array<[number, number, number, string]> = [
      [-0.24, 1.56, 0.18, '#F43F5E'],
      [0.24, 1.62, -0.1, '#FACC15'],
      [0.02, 1.72, 0.22, '#EC4899'],
      [-0.18, 1.46, -0.25, '#FB923C'],
    ];
    bloomOffsets.forEach(([bx, by, bz, col]) => {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), makeStdMat(col, 0.45));
      bloom.position.set(bx, by, bz);
      g.add(bloom);
    });
    labelY = 2.35;
  } else if (f.kind === 'family_car') {
    // Detailed Composite 3D Metallic-Blue Family SUV/Sedan facing South (+Z) toward the Garage Door
    const carW = Math.min(w * 0.68, 4.6);
    const carL = Math.min(d * 0.76, 9.8);
    const paintMat = makeStdMat('#2563EB', 0.26, 0.48);
    const paintDarkMat = makeStdMat('#1D4ED8', 0.3, 0.45);
    const bumperMat = makeStdMat('#1E293B', 0.55, 0.35);
    const glassMat = makeStdMat('#BAE6FD', 0.12, 0.25, {
      emissive: '#0284C7',
      emissiveIntensity: 0.25,
    });
    const tireMat = makeStdMat('#0F172A', 0.85, 0.08);
    const rimMat = makeStdMat('#E2E8F0', 0.25, 0.82);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(carW, 1.05, carL), paintMat);
    chassis.position.y = 1.02;
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.12, 0.36, 0.32), bumperMat);
    bumperF.position.set(0, 0.68, carL / 2 + 0.04);
    const bumperR = bumperF.clone();
    bumperR.position.z = -carL / 2 - 0.04;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.88, 1.08, carL * 0.52), paintDarkMat);
    cabin.position.set(0, 2.04, -carL * 0.06);
    const roofRackL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, carL * 0.44), rimMat);
    roofRackL.position.set(-carW * 0.36, 2.64, -carL * 0.06);
    const roofRackR = roofRackL.clone();
    roofRackR.position.x = carW * 0.36;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.8, 0.82, 0.14), glassMat);
    windshield.position.set(0, 2.02, carL * 0.2 + 0.02);
    windshield.rotation.x = -0.22;
    const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.8, 0.78, 0.14), glassMat);
    rearWindow.position.set(0, 2.02, -carL * 0.32 - 0.02);
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.9, 0.72, carL * 0.44), glassMat);
    sideGlass.position.set(0, 2.02, -carL * 0.06);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.5, 0.42, 0.14), bumperMat);
    grille.position.set(0, 1.05, carL / 2 + 0.05);
    g.add(chassis, bumperF, bumperR, cabin, roofRackL, roofRackR, windshield, rearWindow, sideGlass, grille);

    // Headlights (South front +Z), Taillights (North back -Z), Side Mirrors & 4 Alloy Wheels
    const headLightMat = makeStdMat('#FEF08A', 0.15, 0.1, {
      emissive: '#FDE047',
      emissiveIntensity: 0.95,
    });
    const tailLightMat = makeStdMat('#EF4444', 0.2, 0.1, {
      emissive: '#DC2626',
      emissiveIntensity: 0.75,
    });
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.32, 0.12), headLightMat);
      hl.position.set(sx * (carW * 0.34), 1.15, carL / 2 + 0.06);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.3, 0.12), tailLightMat);
      tl.position.set(sx * (carW * 0.33), 1.18, -carL / 2 - 0.06);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.26), paintMat);
      mirror.position.set(sx * (carW * 0.52), 1.72, carL * 0.16);
      g.add(hl, tl, mirror);

      for (const wz of [-carL * 0.31, carL * 0.31]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.48, 16), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(sx * (carW * 0.48), 0.62, wz);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.52, 12), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(sx * (carW * 0.48), 0.62, wz);
        g.add(tire, rim);
      }
    }
    labelY = 3.45;
  } else if (f.kind === 'motorcycle') {
    // Sporty Red & Black 3D Motorcycle facing South (+Z)
    const bodyRed = makeStdMat('#EF4444', 0.28, 0.45);
    const chromeMat = makeStdMat('#CBD5E1', 0.22, 0.85);
    const darkMat = makeStdMat('#1E293B', 0.65, 0.25);
    const tireMat = makeStdMat('#0F172A', 0.86, 0.05);

    for (const wz of [-1.42, 1.48]) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.16, 10, 18), tireMat);
      tire.rotation.y = Math.PI / 2;
      tire.position.set(0, 0.72, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 10), chromeMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(0, 0.72, wz);
      g.add(tire, hub);
    }
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 1.25), darkMat);
    engine.position.set(0, 0.92, -0.05);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 1.15), bodyRed);
    tank.position.set(0, 1.48, 0.38);
    tank.rotation.x = 0.12;
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 1.32), darkMat);
    saddle.position.set(0, 1.38, -0.78);
    const tailFender = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.76), bodyRed);
    tailFender.position.set(0, 1.42, -1.55);
    tailFender.rotation.x = -0.22;
    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.32, 8), chromeMat);
    forkL.position.set(-0.24, 1.32, 1.24);
    forkL.rotation.x = 0.34;
    const forkR = forkL.clone();
    forkR.position.x = 0.24;
    const handlebar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.11, 0.12), chromeMat);
    handlebar.position.set(0, 1.88, 1.02);
    const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.44), bodyRed);
    frontCowl.position.set(0, 1.72, 1.24);
    const headlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 8),
      makeStdMat('#FEF08A', 0.15, 0.1, { emissive: '#FDE047', emissiveIntensity: 0.95 }),
    );
    headlight.position.set(0, 1.7, 1.48);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.55, 10), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.12;
    exhaust.position.set(0.46, 0.78, -0.82);
    g.add(engine, tank, saddle, tailFender, forkL, forkR, handlebar, frontCowl, headlight, exhaust);
    labelY = 2.65;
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
    labelY = 3.3;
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
    labelY = 3.3;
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
  } else if (f.kind === 'swivel_chair') {
    const chromeMat = makeStdMat('#CBD5E1', 0.25, 0.8);
    const cushionMat = makeStdMat('#0284C7', 0.58, 0.08);
    const darkMat = makeStdMat('#1E293B', 0.48, 0.35);
    // 5-spoke rolling star base
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.78), darkMat);
      spoke.position.set(Math.sin(ang) * 0.34, 0.14, Math.cos(ang) * 0.34);
      spoke.rotation.y = ang;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 8), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(Math.sin(ang) * 0.68, 0.08, Math.cos(ang) * 0.68);
      g.add(spoke, wheel);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.62, 10), chromeMat);
    stem.position.y = 0.45;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 1.05), cushionMat);
    seat.position.y = 0.8;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.15, 0.18), cushionMat);
    backrest.position.set(0, 1.44, 0.44);
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.2), darkMat);
    headrest.position.set(0, 2.08, 0.44);
    for (const sx of [-0.56, 0.56]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.68), darkMat);
      arm.position.set(sx, 1.08, 0.08);
      g.add(arm);
    }
    g.add(stem, seat, backrest, headrest);
    labelY = 2.65;
  } else if (f.kind === 'wall_map') {
    // Framed World Map canvas texture mounted on wooden gallery legs/frame
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(0, 0, 512, 256);
    // Subtle lat/lon grid lines
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let y = 0; y <= 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Stylized continents
    ctx.fillStyle = '#22C55E';
    const blobs: Array<[number, number, number, number]> = [
      [115, 92, 62, 42],
      [148, 178, 36, 46],
      [272, 82, 74, 38],
      [276, 152, 44, 52],
      [388, 102, 70, 44],
      [424, 188, 40, 26],
    ];
    blobs.forEach(([bx, by, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, 0.15, 0, Math.PI * 2);
      ctx.fill();
    });
    // Golden explorer route pins
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(118, 92);
    ctx.quadraticCurveTo(205, 50, 278, 95);
    ctx.quadraticCurveTo(340, 128, 402, 105);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#EF4444';
    for (const [px, py] of [
      [118, 92],
      [278, 95],
      [402, 105],
      [424, 186],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    const mapTex = new THREE.CanvasTexture(canvas);
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = maxAnisotropy;

    const frameMat = makeStdMat('#78350F', 0.58, 0.12);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, 2.25, 0.24), frameMat);
    back.position.y = 1.95;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.34, 1.92),
      new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.42 }),
    );
    face.position.set(0, 1.95, 0.13);
    for (const sx of [-w * 0.36, w * 0.36]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.36), frameMat);
      stand.position.set(sx, 0.5, 0);
      g.add(stand);
    }
    g.add(back, face);
    labelY = 3.35;
  } else if (f.kind === 'display_shelf') {
    const frameMat = makeStdMat('#0F172A', 0.35, 0.55);
    const glassMat = makeStdMat('#BAE6FD', 0.12, 0.25, {
      transparent: true,
      opacity: 0.42,
      emissive: '#38BDF8',
      emissiveIntensity: 0.28,
    });
    const ledMat = makeStdMat('#22D3EE', 0.15, 0.2, {
      emissive: '#06B6D4',
      emissiveIntensity: 0.95,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, d), frameMat);
    base.position.y = 0.16;
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), frameMat);
    topCap.position.y = 2.86;
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.08, 0.14), ledMat);
    ledBar.position.set(0, 2.7, d * 0.22);
    g.add(base, topCap, ledBar);
    for (const sx of [-w / 2 + 0.1, w / 2 - 0.1]) {
      const postF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.14), frameMat);
      postF.position.set(sx, 1.48, d / 2 - 0.1);
      const postB = postF.clone();
      postB.position.z = -d / 2 + 0.1;
      g.add(postF, postB);
    }
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 2.55, 0.08), glassMat);
    backGlass.position.set(0, 1.52, -d / 2 + 0.12);
    g.add(backGlass);
    const gemCols = ['#38BDF8', '#FACC15', '#A855F7', '#F43F5E', '#34D399'];
    for (let tier = 0; tier < 3; tier++) {
      const sy = 0.85 + tier * 0.68;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.07, d - 0.2), glassMat);
      shelf.position.y = sy;
      g.add(shelf);
      for (let i = 0; i < 3; i++) {
        const cx = -w * 0.3 + i * (w * 0.3);
        const col = gemCols[(tier * 2 + i) % gemCols.length];
        const obj =
          (tier + i) % 2 === 0
            ? new THREE.Mesh(
                new THREE.OctahedronGeometry(0.22, 0),
                makeStdMat(col, 0.18, 0.6, { emissive: col, emissiveIntensity: 0.5 }),
              )
            : new THREE.Mesh(
                new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8),
                makeStdMat(col, 0.22, 0.72),
              );
        obj.position.set(cx, sy + 0.25, 0);
        g.add(obj);
      }
    }
    labelY = 3.35;
  } else if (f.kind === 'trophy_cabinet') {
    const woodMat = makeStdMat('#451A03', 0.42, 0.18);
    const goldMat = makeStdMat('#FACC15', 0.18, 0.88, {
      emissive: '#D97706',
      emissiveIntensity: 0.36,
    });
    const velvetMat = makeStdMat('#7F1D1D', 0.85, 0.04);
    const glassMat = makeStdMat('#FEF9C3', 0.1, 0.2, {
      transparent: true,
      opacity: 0.26,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.52, d), woodMat);
    base.position.y = 0.26;
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 2.55, 0.14), velvetMat);
    backPanel.position.set(0, 1.72, -d / 2 + 0.12);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.28, d + 0.18), goldMat);
    crown.position.y = 3.08;
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 2.45, 0.06), glassMat);
    frontGlass.position.set(0, 1.72, d / 2 - 0.06);
    g.add(base, backPanel, crown, frontGlass);
    for (const sx of [-w / 2 + 0.12, w / 2 - 0.12]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, d), woodMat);
      side.position.set(sx, 1.72, 0);
      g.add(side);
    }
    // Two tiers of gleaming Golden Trophies
    for (let row = 0; row < 2; row++) {
      const sy = 1.18 + row * 0.96;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.1, d - 0.2), goldMat);
      plank.position.y = sy;
      g.add(plank);
      for (let i = 0; i < 4; i++) {
        const tx = -w * 0.34 + i * ((w * 0.68) / 3);
        const ped = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.32), woodMat);
        ped.position.set(tx, sy + 0.14, 0);
        const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.26, 8), goldMat);
        cupStem.position.set(tx, sy + 0.34, 0);
        const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.1, 0.34, 10), goldMat);
        cupBowl.position.set(tx, sy + 0.58, 0);
        g.add(ped, cupStem, cupBowl);
      }
    }
    labelY = 3.6;
  } else if (f.kind === 'grand_sofa') {
    const velvetMat = makeStdMat('#991B1B', 0.78, 0.06);
    const goldMat = makeStdMat('#FACC15', 0.22, 0.82);
    const pillowMat = makeStdMat('#FEF3C7', 0.72, 0.04);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), goldMat);
    base.position.y = 0.14;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.56, d - 0.14), velvetMat);
    seat.position.y = 0.54;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.42), velvetMat);
    back.position.set(0, 1.28, -d / 2 + 0.22);
    const backTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.12, 0.48), goldMat);
    backTrim.position.set(0, 1.82, -d / 2 + 0.22);
    for (const sx of [-w / 2 + 0.28, w / 2 - 0.28]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, d), velvetMat);
      arm.position.set(sx, 0.85, 0);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.26), pillowMat);
      pillow.position.set(sx * 0.74, 1.06, -d * 0.12);
      pillow.rotation.z = sx < 0 ? 0.18 : -0.18;
      g.add(arm, pillow);
    }
    g.add(base, seat, back, backTrim);
    labelY = 2.45;
  } else if (f.kind === 'grand_desk') {
    const marbleMat = makeStdMat('#FFFBEB', 0.22, 0.14);
    const goldMat = makeStdMat('#FACC15', 0.2, 0.84);
    const darkMat = makeStdMat('#0F172A', 0.35, 0.5);
    const screenMat = makeStdMat('#7DD3FC', 0.12, 0.15, {
      emissive: '#38BDF8',
      emissiveIntensity: 0.9,
    });
    monitorScreenMats.push(screenMat);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), marbleMat);
    top.position.y = 1.24;
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.1, d + 0.1), goldMat);
    goldTrim.position.y = 1.12;
    const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, d - 0.2), marbleMat);
    pedL.position.set(-w / 2 + 0.52, 0.55, 0);
    const pedR = pedL.clone();
    pedR.position.x = w / 2 - 0.52;
    const frontModesty = new THREE.Mesh(new THREE.BoxGeometry(w - 1.6, 0.95, 0.16), goldMat);
    frontModesty.position.set(0, 0.58, -d / 2 + 0.22);
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.28, 0.12), darkMat);
    monFrame.position.set(0, 2.08, -d * 0.18);
    const monScreen = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.12, 0.15), screenMat);
    monScreen.position.set(0, 2.08, -d * 0.16);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.72, 8), goldMat);
    lampStem.position.set(-w / 2 + 0.7, 1.7, -d * 0.15);
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.3, 12),
      makeStdMat('#FEF08A', 0.2, 0.2, { emissive: '#FACC15', emissiveIntensity: 0.8 }),
    );
    lampShade.position.set(-w / 2 + 0.7, 2.1, -d * 0.15);
    g.add(top, goldTrim, pedL, pedR, frontModesty, monFrame, monScreen, lampStem, lampShade);
    labelY = 3.25;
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

  const label = createNameplateSprite(f.nameEn, '#E2E8F0', 'rgba(15, 23, 42, 0.88)', 1.75, {
    kind: 'furniture',
    showRadius: f.kind === 'family_car' || f.kind === 'motorcycle' ? 8.5 : 6.2,
  });
  label.position.y = labelY;
  g.add(label);

  return g;
}

export function buildInteriorRoom(
  zone: Exclude<ZoneId, 'outside'>,
  maxAnisotropy: number,
  customRoom?: InteriorRoomDef,
): InteriorWorldRefs {
  const room = customRoom ?? INTERIOR_ROOMS[zone];
  const group = new THREE.Group();
  const rw = room.width * WORLD_SCALE;
  const rd = room.height * WORLD_SCALE;
  const monitorScreenMats: THREE.MeshStandardMaterial[] = [];

  // Support dynamic personalized house footprints (Lv.1 compact -> Lv.4 grand mansion)
  const hasDynamicHouseBounds = zone === 'house' && Boolean(room.bounds);
  const bMinX = room.bounds ? (room.bounds.minX - room.width / 2) * WORLD_SCALE : -rw / 2;
  const bMaxX = room.bounds ? (room.bounds.maxX - room.width / 2) * WORLD_SCALE : rw / 2;
  const bMinZ = room.bounds ? (room.bounds.minY - room.height / 2) * WORLD_SCALE : -rd / 2;
  const bMaxZ = room.bounds ? (room.bounds.maxY - room.height / 2) * WORLD_SCALE : rd / 2;
  const floorW = bMaxX - bMinX;
  const floorD = bMaxZ - bMinZ;
  const floorCx = (bMinX + bMaxX) / 2;
  const floorCz = (bMinZ + bMaxZ) / 2;

  const tileCols = Math.max(6, Math.round(floorW / 2.2));
  const tileRows = Math.max(6, Math.round(floorD / 2.2));
  const floorTex = createFloorTileTexture(
    maxAnisotropy,
    room.floorPrimary,
    room.floorSecondary,
    tileCols,
    tileRows,
  );
  const floorRough =
    room.floorStyle === 'golden_marble'
      ? 0.24
      : room.floorStyle === 'cyber_tile'
        ? 0.42
        : 0.78;
  const floorMetal =
    room.floorStyle === 'golden_marble'
      ? 0.16
      : room.floorStyle === 'cyber_tile'
        ? 0.1
        : 0.02;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(floorW, 0.5, floorD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: floorRough, metalness: floorMetal }),
  );
  floor.position.set(floorCx, -0.25, floorCz);
  floor.receiveShadow = true;
  group.add(floor);

  // For Lv.4 PRO Golden-Marble Suite: inlay gleaming golden marble border strip around the floor
  if (hasDynamicHouseBounds && room.floorStyle === 'golden_marble') {
    const goldInlayMat = makeStdMat('#FACC15', 0.2, 0.82, {
      emissive: '#D97706',
      emissiveIntensity: 0.22,
    });
    const inN = new THREE.Mesh(new THREE.BoxGeometry(floorW - 1.2, 0.03, 0.22), goldInlayMat);
    inN.position.set(floorCx, 0.015, bMinZ + 0.8);
    const inS = inN.clone();
    inS.position.z = bMaxZ - 0.8;
    const inW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, floorD - 1.2), goldInlayMat);
    inW.position.set(bMinX + 0.8, 0.015, floorCz);
    const inE = inW.clone();
    inE.position.x = bMaxX - 0.8;
    group.add(inN, inS, inW, inE);
  }

  // Per-room Zone Floor Surfaces (Wooden Front Porch, Concrete Garage Bay with yellow stripes, cozy area rugs)
  if (room.zoneSurfaces && room.zoneSurfaces.length > 0) {
    const porchWoodTex = createWoodPlankTexture(maxAnisotropy);
    room.zoneSurfaces.forEach((surf, idx) => {
      const sc = gameToWorld(surf.x + surf.w / 2, surf.y + surf.h / 2, zone);
      const sw = surf.w * WORLD_SCALE;
      const sd = surf.h * WORLD_SCALE;
      let mat: THREE.MeshStandardMaterial;
      if (surf.kind === 'porch') {
        mat = new THREE.MeshStandardMaterial({
          map: porchWoodTex,
          color: surf.color,
          roughness: 0.82,
        });
      } else if (surf.kind === 'garage') {
        mat = makeStdMat(surf.color, 0.88, 0.04);
      } else {
        mat = makeStdMat(surf.color, 0.88, 0.02);
      }
      const slab = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.06, sd), mat);
      slab.position.set(sc.x, 0.03, sc.z);
      slab.receiveShadow = true;
      group.add(slab);

      if (surf.accentColor) {
        const borderMat = makeStdMat(surf.accentColor, 0.78, 0.04);
        const stripN = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.075, 0.22), borderMat);
        stripN.position.set(sc.x, 0.038, sc.z - sd / 2 + 0.11);
        const stripS = stripN.clone();
        stripS.position.z = sc.z + sd / 2 - 0.11;
        const stripW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, sd), borderMat);
        stripW.position.set(sc.x - sw / 2 + 0.11, 0.038, sc.z);
        const stripE = stripW.clone();
        stripE.position.x = sc.x + sw / 2 - 0.11;
        group.add(stripN, stripS, stripW, stripE);
      }

      if (surf.kind === 'garage') {
        // Painted yellow safety parking lines for the Family Car & Motorcycle bays
        const stripeMat = makeStdMat('#FACC15', 0.65, 0.05);
        const carCenter = gameToWorld(1197, 465, zone);
        for (const ox of [-4.2, 4.2]) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 15.2), stripeMat);
          line.position.set(carCenter.x + ox, 0.045, carCenter.z);
          group.add(line);
        }
        const stopBar = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.08, 0.26), stripeMat);
        stopBar.position.set(carCenter.x, 0.045, carCenter.z - 7.5);
        group.add(stopBar);
      }

      if (surf.labelEn) {
        const roomTag = createNameplateSprite(
          surf.labelEn,
          '#FEF3C7',
          'rgba(15, 23, 42, 0.78)',
          2.25,
          {
            kind: 'pier',
            ownerId: `room_${zone}_${idx}`,
            showRadius: 19.0,
          },
        );
        roomTag.position.set(sc.x, 2.75, sc.z - sd * 0.26);
        group.add(roomTag);
      }
    });
  }

  // ==================== RESIDENTIAL INTERIOR HELPERS (WALL FADE, ARCHWAYS, DECOR) ====================
  const wallFadeSegments: WallFadeSegment[] = [];
  const wallHitMeshes: THREE.Object3D[] = [];
  let clockMinuteHand: THREE.Object3D | null = null;
  let clockHourHand: THREE.Object3D | null = null;

  /**
   * Registers an independent wall or archway group for per-segment 360° raycast occlusion fading.
   * Clones materials per segment so fading one wall to 25% opacity NEVER affects any neighboring wall.
   */
  const registerFadeSegment = (segGroup: THREE.Group, hitTargets?: THREE.Object3D[]) => {
    const segIdx = wallFadeSegments.length;
    const matMap = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    const segMats: THREE.MeshStandardMaterial[] = [];

    segGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const cloneMat = (m: THREE.Material): THREE.Material => {
        if (matMap.has(m)) return matMap.get(m)!;
        if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          const cloned = (m as THREE.MeshStandardMaterial).clone();
          matMap.set(m, cloned);
          segMats.push(cloned);
          return cloned;
        }
        return m;
      };
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(cloneMat);
      } else if (mesh.material) {
        mesh.material = cloneMat(mesh.material);
      }
    });

    const targets = hitTargets && hitTargets.length > 0 ? hitTargets : [segGroup];
    targets.forEach((t) => {
      t.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.userData.wallSegIdx = segIdx;
          wallHitMeshes.push(obj);
        }
      });
    });

    wallFadeSegments.push({
      group: segGroup,
      materials: segMats,
      currentOpacity: 1.0,
    });
    group.add(segGroup);
  };

  /** Procedural framed canvas art texture (zero external files) */
  const createPaintingTexture = (
    theme: 'sunset' | 'space' | 'blueprint' | 'floral',
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    if (theme === 'sunset') {
      const g = ctx.createLinearGradient(0, 0, 0, 192);
      g.addColorStop(0, '#0284C7');
      g.addColorStop(0.55, '#FB923C');
      g.addColorStop(1, '#FDE047');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 192);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(178, 72, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E3A8A';
      ctx.beginPath();
      ctx.moveTo(0, 155);
      ctx.lineTo(74, 82);
      ctx.lineTo(148, 155);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.moveTo(95, 165);
      ctx.lineTo(185, 92);
      ctx.lineTo(256, 165);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(0, 152, 256, 40);
    } else if (theme === 'space') {
      const g = ctx.createLinearGradient(0, 0, 256, 192);
      g.addColorStop(0, '#0F172A');
      g.addColorStop(1, '#312E81');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 192);
      ctx.fillStyle = '#FEF08A';
      for (let i = 0; i < 24; i++) {
        ctx.fillRect((i * 53) % 246 + 4, (i * 37) % 180 + 6, 3, 3);
      }
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(72, 118, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(72, 118, 56, 14, -0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(188, 36);
      ctx.lineTo(208, 76);
      ctx.lineTo(168, 76);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(172, 76, 32, 48);
    } else if (theme === 'blueprint') {
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.25)';
      ctx.lineWidth = 1;
      for (let x = 0; x < 256; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 192);
        ctx.stroke();
      }
      for (let y = 0; y < 192; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 3;
      ctx.strokeRect(42, 64, 172, 88);
      ctx.beginPath();
      ctx.moveTo(32, 64);
      ctx.lineTo(128, 24);
      ctx.lineTo(224, 64);
      ctx.stroke();
      ctx.strokeRect(72, 92, 44, 60);
      ctx.strokeRect(142, 86, 50, 36);
    } else {
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(128, 178);
      ctx.quadraticCurveTo(118, 118, 128, 56);
      ctx.stroke();
      const petals: Array<[number, number, string]> = [
        [128, 54, '#F43F5E'],
        [98, 72, '#FB7185'],
        [158, 72, '#FB7185'],
        [106, 102, '#F59E0B'],
        [150, 102, '#F59E0B'],
      ];
      petals.forEach(([px, py, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, 19, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(128, 78, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const buildFramedPainting = (
    theme: 'sunset' | 'space' | 'blueprint' | 'floral',
    w3: number,
    h3: number,
    frameHex = '#78350F',
  ): THREE.Group => {
    const pg = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w3 + 0.24, h3 + 0.24, 0.1),
      makeStdMat(frameHex, 0.55, 0.14),
    );
    const matBorder = new THREE.Mesh(
      new THREE.BoxGeometry(w3 + 0.08, h3 + 0.08, 0.115),
      makeStdMat('#F8FAFC', 0.8),
    );
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(w3, h3),
      new THREE.MeshStandardMaterial({ map: createPaintingTexture(theme), roughness: 0.45 }),
    );
    art.position.z = 0.064;
    pg.add(frame, matBorder, art);
    return pg;
  };

  const buildWallClock = (): THREE.Group => {
    const cg = new THREE.Group();
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.12, 22),
      makeStdMat('#78350F', 0.42, 0.28),
    );
    rim.rotation.x = Math.PI / 2;
    const brassRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.045, 8, 24),
      makeStdMat('#FACC15', 0.25, 0.8),
    );
    brassRing.position.z = 0.06;
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.49, 0.49, 0.05, 22),
      makeStdMat('#FFFBEB', 0.35),
    );
    face.rotation.x = Math.PI / 2;
    face.position.z = 0.045;
    cg.add(rim, brassRing, face);

    const tickMat = makeStdMat('#0F172A', 0.4);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(i % 3 === 0 ? 0.05 : 0.028, i % 3 === 0 ? 0.11 : 0.065, 0.03),
        tickMat,
      );
      tick.position.set(Math.sin(ang) * 0.39, Math.cos(ang) * 0.39, 0.075);
      tick.rotation.z = -ang;
      cg.add(tick);
    }

    const hourPivot = new THREE.Group();
    hourPivot.position.z = 0.088;
    const hourMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.025), tickMat);
    hourMesh.position.y = 0.1;
    hourPivot.add(hourMesh);
    hourPivot.rotation.z = -0.85;

    const minPivot = new THREE.Group();
    minPivot.position.z = 0.098;
    const minMesh = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.34, 0.025), makeStdMat('#DC2626', 0.35));
    minMesh.position.y = 0.14;
    minPivot.add(minMesh);
    minPivot.rotation.z = 0.45;

    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), makeStdMat('#FACC15', 0.2, 0.85));
    pin.position.z = 0.11;
    cg.add(hourPivot, minPivot, pin);
    clockHourHand = hourPivot;
    clockMinuteHand = minPivot;
    return cg;
  };

  const buildWallShelf = (w3: number, accentCols: string[]): THREE.Group => {
    const sg = new THREE.Group();
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(w3, 0.1, 0.42),
      makeStdMat('#92400E', 0.65, 0.06),
    );
    const brMat = makeStdMat('#1E293B', 0.4, 0.65);
    const brL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.34), brMat);
    brL.position.set(-w3 * 0.36, -0.16, -0.02);
    const brR = brL.clone();
    brR.position.x = w3 * 0.36;
    sg.add(plank, brL, brR);

    // Mini books & tiny potted succulent on shelf
    accentCols.forEach((col, i) => {
      const bx = -w3 * 0.34 + i * 0.24;
      const bh = 0.32 + (i % 2) * 0.08;
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, bh, 0.24), makeStdMat(col, 0.55));
      bk.position.set(bx, 0.05 + bh / 2, 0);
      sg.add(bk);
    });
    const miniPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.08, 0.16, 8),
      makeStdMat('#EA580C', 0.72),
    );
    miniPot.position.set(w3 * 0.32, 0.13, 0.02);
    const miniLeaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 6),
      makeStdMat('#16A34A', 0.62),
    );
    miniLeaf.position.set(w3 * 0.32, 0.26, 0.02);
    sg.add(miniPot, miniLeaf);
    return sg;
  };

  const buildWindowWithCurtains = (
    winW: number,
    winH: number,
    curtainColor: string,
  ): THREE.Group => {
    const wg = new THREE.Group();
    const trimMat = makeStdMat('#FFFFFF', 0.5);
    const paneMat = makeStdMat('#BAE6FD', 0.14, 0.18, {
      emissive: '#7DD3FC',
      emissiveIntensity: 0.4,
    });
    const rodMat = makeStdMat('#D97706', 0.25, 0.78);
    const drapeMat = makeStdMat(curtainColor, 0.85, 0.02);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.14), trimMat);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.26, winH - 0.26, 0.16), paneMat);
    const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, winH - 0.2, 0.18), trimMat);
    const mulH = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.2, 0.08, 0.18), trimMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.26, 0.11, 0.28), trimMat);
    sill.position.set(0, -winH / 2 - 0.04, 0.08);
    wg.add(frame, pane, mulV, mulH, sill);

    // Brass Curtain Rod + Finials + Twin Pleated Fabric Side Curtains
    const rodW = winW + 0.9;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, rodW, 10), rodMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, winH / 2 + 0.18, 0.18);
    wg.add(rod);
    for (const sx of [-1, 1]) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), rodMat);
      finial.position.set(sx * (rodW / 2 + 0.04), winH / 2 + 0.18, 0.18);
      // Pleated 2-fold drape on each side
      const drapeOuter = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, winH + 0.45, 0.14),
        drapeMat,
      );
      drapeOuter.position.set(sx * (winW / 2 + 0.16), -0.04, 0.18);
      const drapeFold = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, winH + 0.42, 0.18),
        drapeMat,
      );
      drapeFold.position.set(sx * (winW / 2 + 0.04), -0.04, 0.22);
      const tieBand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.22), rodMat);
      tieBand.position.set(sx * (winW / 2 + 0.14), -0.28, 0.2);
      wg.add(finial, drapeOuter, drapeFold, tieBand);
    }
    return wg;
  };

  const buildCeilingPendantLamp = (
    gx: number,
    gy: number,
    style: 'warm' | 'studio' | 'bedroom' | 'garage',
  ): THREE.Group => {
    const lg = new THREE.Group();
    const pos = gameToWorld(gx, gy, zone);
    lg.position.set(pos.x, 0, pos.z);
    const ceilY = 3.72;

    if (style === 'garage') {
      // Industrial dual-tube garage shop light suspended on twin rods
      const barMat = makeStdMat('#334155', 0.4, 0.65);
      const tubeMat = makeStdMat('#F8FAFC', 0.12, 0.1, {
        emissive: '#E0F2FE',
        emissiveIntensity: 0.95,
      });
      for (const sx of [-0.95, 0.95]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), barMat);
        rod.position.set(sx, ceilY - 0.28, 0);
        lg.add(rod);
      }
      const hood = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 0.56), barMat);
      hood.position.y = ceilY - 0.56;
      const tube = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.08, 0.34), tubeMat);
      tube.position.y = ceilY - 0.64;
      lg.add(hood, tube);
    } else {
      const rodMat = makeStdMat(style === 'studio' ? '#1E293B' : '#B45309', 0.3, 0.72);
      const shadeColor =
        style === 'warm' ? '#F59E0B' : style === 'studio' ? '#0EA5E9' : '#38BDF8';
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), rodMat);
      canopy.position.y = ceilY;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), rodMat);
      cord.position.y = ceilY - 0.32;
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 0.36, 16, 1, true),
        makeStdMat(shadeColor, 0.36, 0.28, { side: THREE.DoubleSide }),
      );
      shade.position.y = ceilY - 0.72;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 10, 8),
        makeStdMat('#FEF9C3', 0.1, 0.05, { emissive: '#FDE047', emissiveIntensity: 1.0 }),
      );
      bulb.position.y = ceilY - 0.82;
      lg.add(canopy, cord, shade, bulb);
    }
    return lg;
  };

  /** Full-height wooden doorframe archway + overhead transom connecting rooms */
  const buildDoorframeArchway = (
    cxGame: number,
    cyGame: number,
    openingWidthGame: number,
    orientation: 'horizontal' | 'vertical',
    wallH: number,
    wallHex: string,
    capHex: string,
    frameHex = '#78350F',
    isFrontEntrance = false,
  ): THREE.Group => {
    const ag = new THREE.Group();
    const c = gameToWorld(cxGame, cyGame, zone);
    ag.position.set(c.x, 0, c.z);
    if (orientation === 'vertical') {
      ag.rotation.y = Math.PI / 2;
    }

    const openW = openingWidthGame * WORLD_SCALE;
    const clearH = 2.34;
    const thick = 0.88;
    const jambW = 0.26;
    const woodMat = makeStdMat(frameHex, 0.56, 0.08);
    const woodTrimMat = makeStdMat('#92400E', 0.52, 0.1);
    const upperWallMatLocal = makeStdMat(wallHex, 0.76, 0.03);
    const capMatLocal = makeStdMat(capHex, 0.58, 0.08);

    // Left & Right wooden doorframe jambs
    for (const sx of [-1, 1]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(jambW, clearH, thick + 0.12), woodMat);
      jamb.position.set(sx * (openW / 2 - jambW / 2), clearH / 2, 0);
      jamb.castShadow = true;
      jamb.receiveShadow = true;
      const casing = new THREE.Mesh(
        new THREE.BoxGeometry(jambW + 0.1, clearH + 0.08, thick + 0.2),
        woodTrimMat,
      );
      casing.position.set(sx * (openW / 2 - jambW / 2), clearH / 2, 0);
      ag.add(jamb, casing);
    }

    // Wooden door header lintel beam
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(openW + 0.26, 0.22, thick + 0.22),
      woodTrimMat,
    );
    lintel.position.set(0, clearH + 0.1, 0);
    lintel.castShadow = true;
    ag.add(lintel);

    // Solid transom wall above the wooden doorframe up to ceiling height
    const transomH = Math.max(0.24, wallH - (clearH + 0.2));
    const transom = new THREE.Mesh(
      new THREE.BoxGeometry(openW + 0.08, transomH, thick - 0.06),
      upperWallMatLocal,
    );
    transom.position.set(0, clearH + 0.2 + transomH / 2, 0);
    transom.castShadow = true;
    const transomCap = new THREE.Mesh(
      new THREE.BoxGeometry(openW + 0.2, 0.14, thick + 0.08),
      capMatLocal,
    );
    transomCap.position.set(0, wallH + 0.07, 0);
    ag.add(transom, transomCap);

    // Warm twin porch lanterns on the Main Front Entrance doorframe
    if (isFrontEntrance) {
      const lanternBodyMat = makeStdMat('#1E293B', 0.35, 0.65);
      const lanternGlowMat = makeStdMat('#FEF08A', 0.15, 0.1, {
        emissive: '#FACC15',
        emissiveIntensity: 0.9,
      });
      for (const sx of [-1, 1]) {
        const lx = sx * (openW / 2 + 0.24);
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.22), lanternBodyMat);
        housing.position.set(lx, 1.98, thick / 2 + 0.16);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.24), lanternGlowMat);
        glow.position.set(lx, 1.98, thick / 2 + 0.17);
        ag.add(housing, glow);
      }
    }

    return ag;
  };

  /** Composite 3D Residential Roller Garage Door (side tracks, overhead rolled steel drum, corrugated slats) */
  const buildRollerGarageDoor = (cx: number, cz: number, doorW: number, wallH: number): THREE.Group => {
    const rg = new THREE.Group();
    rg.position.set(cx, 0, cz);
    const trackMat = makeStdMat('#334155', 0.35, 0.72);
    const drumMat = makeStdMat('#475569', 0.32, 0.75);
    const slatMat = makeStdMat('#CBD5E1', 0.42, 0.45);
    const ribMat = makeStdMat('#64748B', 0.45, 0.55);
    const stripeMat = makeStdMat('#FACC15', 0.45, 0.12);

    // Side steel guide tracks + bottom hazard bumper blocks
    for (const sx of [-1, 1]) {
      const track = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallH, 0.42), trackMat);
      track.position.set(sx * (doorW / 2 + 0.12), wallH / 2, 0);
      const hazard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.46), stripeMat);
      hazard.position.set(sx * (doorW / 2 + 0.12), 0.24, 0);
      rg.add(track, hazard);
    }

    // Overhead cylindrical rolled shutter drum housing
    const drumBox = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.52, 0.54, 0.66), drumMat);
    drumBox.position.set(0, wallH - 0.16, 0);
    const rollerCoil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, doorW + 0.1, 14),
      slatMat,
    );
    rollerCoil.rotation.z = Math.PI / 2;
    rollerCoil.position.set(0, wallH - 0.22, -0.18);
    rg.add(drumBox, rollerCoil);

    // Partially rolled-up corrugated steel slats above headroom (y = 2.18..2.75) so cars & player walk right under!
    const shutterPanel = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.64, 0.16), slatMat);
    shutterPanel.position.set(0, wallH - 0.68, 0);
    rg.add(shutterPanel);
    for (let s = 0; s < 4; s++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.08, 0.045, 0.21), ribMat);
      rib.position.set(0, wallH - 0.94 + s * 0.16, 0);
      rg.add(rib);
    }
    const rubberSeal = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.04, 0.08, 0.2), trackMat);
    rubberSeal.position.set(0, wallH - 1.0, 0);
    const statusLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.12, 0.24),
      makeStdMat('#4ADE80', 0.2, 0.1, { emissive: '#22C55E', emissiveIntensity: 0.9 }),
    );
    statusLed.position.set(-doorW / 2 - 0.12, wallH - 0.34, -0.22);
    rg.add(rubberSeal, statusLed);

    return rg;
  };

  // ==================== FULL-HEIGHT RESIDENTIAL WALLS & DECOR ====================
  const wallPalette =
    zone === 'house'
      ? { upper: '#EFE0C6', wainscot: '#8B4513', trim: '#78350F', cap: '#A16207' }
      : zone === 'school'
        ? { upper: '#BFDBFE', wainscot: '#1E3A8A', trim: '#1E293B', cap: '#3B82F6' }
        : { upper: '#FDE68A', wainscot: '#0F766E', trim: '#92400E', cap: '#0D9488' };

  const isHouse = zone === 'house';
  const wainscotH = isHouse ? 0.86 : 1.05;
  const upperWallH = isHouse ? 2.09 : 3.65;
  const fullWallH = wainscotH + upperWallH; // 2.95 units for realistic residential room scale!
  const upperWallMat = makeStdMat(wallPalette.upper, 0.78, 0.02);
  const wainscotMat = makeStdMat(wallPalette.wainscot, 0.72, 0.04);
  const crownTrimMat = makeStdMat(wallPalette.trim, 0.65, 0.06);
  const southCapMat = makeStdMat(wallPalette.cap, 0.58, 0.08);
  const winGlowMat = makeStdMat('#BAE6FD', 0.15, 0.15, {
    emissive: '#7DD3FC',
    emissiveIntensity: 0.36,
  });
  const winTrimMat = makeStdMat('#FFFFFF', 0.55);

  const buildOuterWallSection = (
    cx: number,
    cz: number,
    lenX: number,
    lenZ: number,
    heightTotal: number,
    upperHex?: string,
    wainscotHex?: string,
  ): THREE.Group => {
    const sg = new THREE.Group();
    const wH = Math.min(wainscotH, heightTotal * 0.34);
    const uH = Math.max(0.2, heightTotal - wH);
    const wMat = wainscotHex ? makeStdMat(wainscotHex, 0.72, 0.04) : wainscotMat;
    const uMat = upperHex ? makeStdMat(upperHex, 0.78, 0.02) : upperWallMat;

    const wain = new THREE.Mesh(new THREE.BoxGeometry(lenX, wH, lenZ), wMat);
    wain.position.set(cx, wH / 2, cz);
    wain.castShadow = true;
    wain.receiveShadow = true;

    const upper = new THREE.Mesh(new THREE.BoxGeometry(lenX, uH, lenZ), uMat);
    upper.position.set(cx, wH + uH / 2, cz);
    upper.castShadow = true;
    upper.receiveShadow = true;

    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(lenX + 0.08, 0.18, lenZ + 0.08),
      crownTrimMat,
    );
    crown.position.set(cx, heightTotal + 0.07, cz);
    sg.add(wain, upper, crown);
    return sg;
  };

  if (isHouse && hasDynamicHouseBounds) {
    // ==================== DYNAMIC PERSONALIZED PLAYER HOUSE (LV.1 - LV.4) ====================
    const lvl = room.houseLevel ?? 1;
    const wallUpperHex = room.wallColor || '#FEF3C7';
    const wallAccentHex = room.accentColor || '#78350F';
    const wainscotHex =
      lvl === 4 ? '#B45309' : lvl === 3 ? '#0F172A' : lvl === 2 ? wallAccentHex : '#78350F';
    const dynWallH = lvl >= 3 ? 3.25 : 2.95;

    // 1. NORTH BACK WALL with personalized wall plaque & themed wall art
    const segNorth = buildOuterWallSection(
      floorCx,
      bMinZ - 0.28,
      floorW + 1.0,
      0.66,
      dynWallH,
      wallUpperHex,
      wainscotHex,
    );

    const plaqueText = room.wallPlaqueText || `${room.ownerDisplayName ?? 'Player'}'s Room`;
    const plaqueBg = lvl === 4 ? '#1E1B4B' : lvl === 3 ? '#0F172A' : '#1E293B';
    const plaqueFg = lvl === 4 ? '#FEF08A' : '#F8FAFC';
    const plaqueBorder = lvl === 4 ? '#FACC15' : lvl === 3 ? '#22D3EE' : wallAccentHex;
    const plaqueTex = createSignTexture(plaqueText, plaqueBg, plaqueFg, maxAnisotropy, plaqueBorder);
    const plaqueW = Math.min(floorW * 0.56, lvl === 4 ? 10.2 : 7.6);
    const plaqueH = lvl === 4 ? 1.28 : 1.02;
    const plaqueMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35 }),
    );
    plaqueMesh.position.set(floorCx, dynWallH - 0.72, bMinZ + 0.14);
    segNorth.add(plaqueMesh);

    // Gilded frame around the Lv.4 PRO "[displayName]'s Private Room" wall plaque
    if (lvl === 4) {
      const goldFrameMat = makeStdMat('#FACC15', 0.18, 0.88, {
        emissive: '#D97706',
        emissiveIntensity: 0.3,
      });
      const plaqueBacking = new THREE.Mesh(
        new THREE.BoxGeometry(plaqueW + 0.36, plaqueH + 0.32, 0.12),
        goldFrameMat,
      );
      plaqueBacking.position.set(floorCx, dynWallH - 0.72, bMinZ + 0.06);
      segNorth.add(plaqueBacking);
    }

    // Add level-appropriate wall decor (never Kenzo-static)
    if (lvl === 1) {
      const clock = buildWallClock();
      clock.position.set(bMinX + 2.4, 2.05, bMinZ + 0.14);
      const art = buildFramedPainting('floral', 1.9, 1.25, '#78350F');
      art.position.set(bMaxX - 2.4, 1.92, bMinZ + 0.14);
      segNorth.add(clock, art);
    } else if (lvl === 2) {
      const clock = buildWallClock();
      clock.position.set(bMinX + 3.0, 2.1, bMinZ + 0.14);
      const shelf = buildWallShelf(2.6, ['#38BDF8', '#FACC15', '#22C55E', '#F43F5E']);
      shelf.position.set(bMaxX - 3.2, 1.95, bMinZ + 0.24);
      segNorth.add(clock, shelf);
    } else if (lvl === 3) {
      const neonTrim = new THREE.Mesh(
        new THREE.BoxGeometry(floorW - 0.4, 0.1, 0.12),
        makeStdMat('#22D3EE', 0.15, 0.3, { emissive: '#06B6D4', emissiveIntensity: 0.92 }),
      );
      neonTrim.position.set(floorCx, dynWallH - 0.08, bMinZ + 0.1);
      const bpArt = buildFramedPainting('blueprint', 2.4, 1.45, '#0F172A');
      bpArt.position.set(bMinX + 3.2, 2.05, bMinZ + 0.14);
      const spArt = buildFramedPainting('space', 2.4, 1.45, '#0F172A');
      spArt.position.set(bMaxX - 3.2, 2.05, bMinZ + 0.14);
      segNorth.add(neonTrim, bpArt, spArt);
    } else {
      const goldRail = new THREE.Mesh(
        new THREE.BoxGeometry(floorW - 0.4, 0.14, 0.14),
        makeStdMat('#FACC15', 0.2, 0.85),
      );
      goldRail.position.set(floorCx, dynWallH - 0.08, bMinZ + 0.1);
      const artL = buildFramedPainting('sunset', 2.8, 1.6, '#B45309');
      artL.position.set(bMinX + 4.4, 2.12, bMinZ + 0.14);
      const artR = buildFramedPainting('space', 2.8, 1.6, '#B45309');
      artR.position.set(bMaxX - 4.4, 2.12, bMinZ + 0.14);
      segNorth.add(goldRail, artL, artR);
    }
    registerFadeSegment(segNorth);

    // 2. WEST OUTER WALL with curtained window
    const segWest = buildOuterWallSection(
      bMinX - 0.28,
      floorCz,
      0.66,
      floorD + 0.8,
      dynWallH,
      wallUpperHex,
      wainscotHex,
    );
    const westWin = buildWindowWithCurtains(2.6, 1.5, wallAccentHex);
    westWin.rotation.y = Math.PI / 2;
    westWin.position.set(bMinX + 0.14, 1.95, floorCz);
    segWest.add(westWin);
    registerFadeSegment(segWest);

    // 3. EAST OUTER WALL with curtained window
    const segEast = buildOuterWallSection(
      bMaxX + 0.28,
      floorCz,
      0.66,
      floorD + 0.8,
      dynWallH,
      wallUpperHex,
      wainscotHex,
    );
    const eastWin = buildWindowWithCurtains(2.6, 1.5, wallAccentHex);
    eastWin.rotation.y = -Math.PI / 2;
    eastWin.position.set(bMaxX - 0.14, 1.95, floorCz);
    segEast.add(eastWin);
    registerFadeSegment(segEast);

    // 4. INTERIOR PARTITION WALLS (Lv.3 2-section divider & Lv.4 royal gallery dividers)
    if (room.partitionWalls && room.partitionWalls.length > 0) {
      room.partitionWalls.forEach((pw) => {
        const pc = gameToWorld(pw.x + pw.w / 2, pw.y + pw.h / 2, zone);
        const pw3 = pw.w * WORLD_SCALE;
        const pd3 = pw.h * WORLD_SCALE;
        const segPart = buildOuterWallSection(
          pc.x,
          pc.z,
          pw3,
          pd3,
          dynWallH - 0.12,
          pw.wallColor ?? wallUpperHex,
          pw.capColor ?? wainscotHex,
        );
        registerFadeSegment(segPart);
      });
    }

    // 5. CEILING PENDANT LAMPS matched to houseLevel
    if (lvl === 1) {
      group.add(buildCeilingPendantLamp(680, 600, 'warm'));
    } else if (lvl === 2) {
      group.add(
        buildCeilingPendantLamp(460, 540, 'warm'),
        buildCeilingPendantLamp(900, 540, 'bedroom'),
      );
    } else if (lvl === 3) {
      group.add(
        buildCeilingPendantLamp(380, 440, 'studio'),
        buildCeilingPendantLamp(960, 440, 'studio'),
      );
    } else {
      group.add(
        buildCeilingPendantLamp(260, 400, 'warm'),
        buildCeilingPendantLamp(680, 380, 'warm'),
        buildCeilingPendantLamp(1100, 400, 'warm'),
      );
    }
  } else if (isHouse) {
    // Legacy fallback if customRoom bounds are absent
    const xSplit1 = (465 - room.width / 2) * WORLD_SCALE;
    const xSplit2 = (945 - room.width / 2) * WORLD_SCALE;
    const northZ = -rd / 2 - 0.24;

    // 1a. Player's Bedroom North Wall + Space Poster + Floating Bedroom Wall Shelf
    const bedNorthW = xSplit1 - -rw / 2 + 0.5;
    const bedNorthCx = (-rw / 2 - 0.5 + xSplit1) / 2;
    const segNorthBed = buildOuterWallSection(
      bedNorthCx,
      northZ,
      bedNorthW,
      0.66,
      fullWallH,
      '#DBEAFE',
      '#1E40AF',
    );
    const spaceArt = buildFramedPainting('space', 2.4, 1.55, '#1E3A8A');
    spaceArt.position.set(bedNorthCx - 3.6, 1.98, -rd / 2 + 0.14);
    const bedShelf = buildWallShelf(2.6, ['#EF4444', '#38BDF8', '#FACC15', '#22C55E']);
    bedShelf.position.set(bedNorthCx + 3.2, 1.92, -rd / 2 + 0.24);
    segNorthBed.add(spaceArt, bedShelf);
    registerFadeSegment(segNorthBed);

    // 1b. Dad's Creative Studio North Wall + Home Title Plaque + Architectural Blueprint Art + Studio Shelf
    const studNorthW = xSplit2 - xSplit1;
    const studNorthCx = (xSplit1 + xSplit2) / 2;
    const segNorthStudio = buildOuterWallSection(
      studNorthCx,
      northZ,
      studNorthW,
      0.66,
      fullWallH,
      '#E2E8F0',
      '#334155',
    );
    const titleTex = createSignTexture(
      `${room.titleEn} (${room.titleId})`,
      '#0F172A',
      '#F8FAFC',
      maxAnisotropy,
      '#38BDF8',
    );
    const titleBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 0.95),
      new THREE.MeshStandardMaterial({ map: titleTex, roughness: 0.4 }),
    );
    titleBanner.position.set(studNorthCx, 2.38, -rd / 2 + 0.14);
    const blueprintArt = buildFramedPainting('blueprint', 2.5, 1.55, '#0F172A');
    blueprintArt.position.set(studNorthCx - 6.8, 1.92, -rd / 2 + 0.14);
    const studioShelf = buildWallShelf(2.8, ['#0EA5E9', '#F43F5E', '#FACC15', '#A855F7']);
    studioShelf.position.set(studNorthCx + 6.6, 1.96, -rd / 2 + 0.24);
    segNorthStudio.add(titleBanner, blueprintArt, studioShelf);
    registerFadeSegment(segNorthStudio);

    // 1c. Home Garage North Wall + Wall Tool Pegboard & Hazard Trim
    const garNorthW = rw / 2 + 0.5 - xSplit2;
    const garNorthCx = (xSplit2 + rw / 2 + 0.5) / 2;
    const segNorthGarage = buildOuterWallSection(
      garNorthCx,
      northZ,
      garNorthW,
      0.66,
      fullWallH,
      '#CBD5E1',
      '#475569',
    );
    const pegboard = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.35, 0.1),
      makeStdMat('#334155', 0.5, 0.45),
    );
    pegboard.position.set(garNorthCx, 1.92, -rd / 2 + 0.15);
    const pegTrim = new THREE.Mesh(
      new THREE.BoxGeometry(5.36, 0.12, 0.13),
      makeStdMat('#FACC15', 0.4, 0.2),
    );
    pegTrim.position.set(garNorthCx, 2.62, -rd / 2 + 0.15);
    segNorthGarage.add(pegboard, pegTrim);
    registerFadeSegment(segNorthGarage);

    // 2. WEST OUTER WALL split into 2 segments (Player's Bedroom + Master Bedroom) with Curtained Windows & Floral Art
    const zSplitWest = (490 - room.height / 2) * WORLD_SCALE;
    const westX = -rw / 2 - 0.24;

    const segWestBed = buildOuterWallSection(
      westX,
      (-rd / 2 - 0.35 + zSplitWest) / 2,
      0.66,
      zSplitWest - (-rd / 2 - 0.35),
      fullWallH,
      '#DBEAFE',
      '#1E40AF',
    );
    const bedWin = buildWindowWithCurtains(2.8, 1.55, '#38BDF8');
    bedWin.rotation.y = Math.PI / 2;
    bedWin.position.set(-rw / 2 + 0.14, 1.88, -11.8);
    segWestBed.add(bedWin);
    registerFadeSegment(segWestBed);

    const segWestMaster = buildOuterWallSection(
      westX,
      (zSplitWest + rd / 2 + 0.35) / 2,
      0.66,
      rd / 2 + 0.35 - zSplitWest,
      fullWallH,
      '#FDE68A',
      '#92400E',
    );
    const masterWin = buildWindowWithCurtains(2.8, 1.55, '#BE123C');
    masterWin.rotation.y = Math.PI / 2;
    masterWin.position.set(-rw / 2 + 0.14, 1.88, 11.4);
    const floralArt = buildFramedPainting('floral', 1.85, 1.38, '#78350F');
    floralArt.rotation.y = Math.PI / 2;
    floralArt.position.set(-rw / 2 + 0.14, 1.9, 5.2);
    segWestMaster.add(masterWin, floralArt);
    registerFadeSegment(segWestMaster);

    // 3. EAST OUTER WALL (Home Garage East Wall split into North & South sections with Industrial Windows & Wall Shutter Accent)
    const eastX = rw / 2 + 0.24;
    const segEastGarN = buildOuterWallSection(
      eastX,
      -rd / 4,
      0.66,
      rd / 2 + 0.4,
      fullWallH,
      '#CBD5E1',
      '#475569',
    );
    const garWinN = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 3.2), winTrimMat);
    garWinN.position.set(rw / 2 - 0.12, 2.08, -10.5);
    const garPaneN = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 2.95), winGlowMat);
    garPaneN.position.set(rw / 2 - 0.13, 2.08, -10.5);
    segEastGarN.add(garWinN, garPaneN);
    registerFadeSegment(segEastGarN);

    const segEastGarS = buildOuterWallSection(
      eastX,
      rd / 4,
      0.66,
      rd / 2 + 0.4,
      fullWallH,
      '#CBD5E1',
      '#475569',
    );
    // Decorative recessed steel service roller-shutter bay on the East Garage wall
    const serviceFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.25, 4.4),
      makeStdMat('#334155', 0.4, 0.65),
    );
    serviceFrame.position.set(rw / 2 - 0.12, 1.18, 9.8);
    const serviceDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.02, 4.05),
      makeStdMat('#E2E8F0', 0.4, 0.45),
    );
    serviceDoor.position.set(rw / 2 - 0.13, 1.12, 9.8);
    segEastGarS.add(serviceFrame, serviceDoor);
    for (let s = 0; s < 6; s++) {
      const slatLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 0.05, 3.98),
        makeStdMat('#94A3B8', 0.45, 0.55),
      );
      slatLine.position.set(rw / 2 - 0.14, 0.34 + s * 0.3, 9.8);
      segEastGarS.add(slatLine);
    }
    registerFadeSegment(segEastGarS);

    // 4. FULL-HEIGHT INTERIOR PARTITION WALLS (2.88 units) + REAL WALL DECOR + WOODEN DOORFRAME ARCHWAYS
    if (room.partitionWalls && room.partitionWalls.length > 0) {
      const porchFenceMat = makeStdMat('#F8FAFC', 0.52, 0.04);

      room.partitionWalls.forEach((pw, pIdx) => {
        const pc = gameToWorld(pw.x + pw.w / 2, pw.y + pw.h / 2, zone);
        const pw3 = pw.w * WORLD_SCALE;
        const pd3 = pw.h * WORLD_SCALE;
        // ONLY the vertical front terrace railing at x = 406, y = 800..932 is an exterior porch fence
        const isPorchRail = pw.y >= 796 && pw.h > pw.w && pw.x < 500;

        if (isPorchRail) {
          const railGroup = new THREE.Group();
          const wallH = 0.96;
          const railTop = new THREE.Mesh(new THREE.BoxGeometry(pw3, 0.14, pd3 + 0.1), porchFenceMat);
          railTop.position.set(pc.x, wallH, pc.z);
          const railMid = new THREE.Mesh(new THREE.BoxGeometry(pw3, 0.1, pd3), porchFenceMat);
          railMid.position.set(pc.x, 0.42, pc.z);
          railTop.castShadow = true;
          railGroup.add(railTop, railMid);
          const posts = Math.max(3, Math.round(Math.max(pw3, pd3) / 1.3));
          for (let i = 0; i <= posts; i++) {
            const frac = i / posts - 0.5;
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH, 0.18), porchFenceMat);
            post.position.set(pc.x, wallH / 2, pc.z + frac * (pd3 - 0.2));
            post.castShadow = true;
            railGroup.add(post);
          }
          group.add(railGroup);
          return;
        }

        // Full realistic residential wall height (2.88 units) with warm baseboard, plaster & crown molding
        const partWallH = 2.88;
        const segGroup = buildOuterWallSection(
          pc.x,
          pc.z,
          pw3,
          pd3,
          partWallH,
          pw.wallColor ?? '#EFE0C6',
          pw.capColor ?? '#8B4513',
        );

        // Attach room-authentic wall decor directly to the specific partition wall so it fades smoothly with the wall!
        if (pIdx === 3) {
          // South wall of Dad's Studio facing South into Living Room (directly behind Mama's Comfy Sofa!)
          const clock = buildWallClock();
          clock.position.set(pc.x - 1.5, 2.02, pc.z + pd3 / 2 + 0.08);
          const sunsetArt = buildFramedPainting('sunset', 2.4, 1.42, '#78350F');
          sunsetArt.position.set(pc.x + 1.8, 1.94, pc.z + pd3 / 2 + 0.08);
          segGroup.add(clock, sunsetArt);
        } else if (pIdx === 4) {
          // East studio/living divider wall: Floating Living Room Wall Shelf
          const livShelf = buildWallShelf(2.5, ['#F43F5E', '#38BDF8', '#FACC15', '#10B981']);
          livShelf.position.set(pc.x, 1.98, pc.z + pd3 / 2 + 0.2);
          segGroup.add(livShelf);
        } else if (pIdx === 8) {
          // South wall dividing Living Room & Master Bedroom from Front Porch (Y = 790)
          // Mount a sunlit Living Room Window with Draped Fabric Curtains overlooking the Front Porch!
          const livWinCenter = gameToWorld(575, 798, zone);
          const livWin = buildWindowWithCurtains(3.2, 1.55, '#0284C7');
          livWin.rotation.y = Math.PI; // Faces North (-Z) into the Living Room!
          livWin.position.set(livWinCenter.x, 1.85, pc.z - pd3 / 2 - 0.08);
          // Exterior side of the same window visible from Front Porch
          const porchWinOut = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.55, 0.12), winTrimMat);
          porchWinOut.position.set(livWinCenter.x, 1.85, pc.z + pd3 / 2 + 0.05);
          const porchPaneOut = new THREE.Mesh(new THREE.BoxGeometry(2.94, 1.3, 0.14), winGlowMat);
          porchPaneOut.position.set(livWinCenter.x, 1.85, pc.z + pd3 / 2 + 0.06);
          segGroup.add(livWin, porchWinOut, porchPaneOut);
        } else if (pIdx === 10) {
          // Main House <-> Connected Garage vertical wall (X = 945): Living Room Painting on West face!
          const hallArt = buildFramedPainting('sunset', 2.1, 1.38, '#92400E');
          hallArt.rotation.y = -Math.PI / 2;
          hallArt.position.set(pc.x - pw3 / 2 - 0.08, 1.92, pc.z + 5.2);
          segGroup.add(hallArt);
        }

        registerFadeSegment(segGroup);
      });
    }

    // 5. WOODEN DOORFRAME ARCHWAYS FOR EVERY ROOM & GARAGE CONNECTION
    const archways: Array<{
      cx: number;
      cy: number;
      width: number;
      orient: 'horizontal' | 'vertical';
      wallHex: string;
      capHex: string;
      frameHex: string;
      isFront?: boolean;
    }> = [
      // Player's Bedroom Doorway (X = 270..400, Y = 382)
      {
        cx: 335,
        cy: 382,
        width: 130,
        orient: 'horizontal',
        wallHex: '#E7CFA8',
        capHex: '#92400E',
        frameHex: '#78350F',
      },
      // Dad's Creative Studio Doorway (X = 640..780, Y = 382)
      {
        cx: 710,
        cy: 382,
        width: 140,
        orient: 'horizontal',
        wallHex: '#CBD5E1',
        capHex: '#0284C7',
        frameHex: '#334155',
      },
      // Master Bedroom Doorway (X = 412, Y = 570..700)
      {
        cx: 412,
        cy: 635,
        width: 130,
        orient: 'vertical',
        wallHex: '#E7CFA8',
        capHex: '#92400E',
        frameHex: '#78350F',
      },
      // Main Front Entrance Doorway (Living Room <-> Front Porch, X = 720..860, Y = 798)
      {
        cx: 790,
        cy: 798,
        width: 140,
        orient: 'horizontal',
        wallHex: '#E7CFA8',
        capHex: '#78350F',
        frameHex: '#713F12',
        isFront: true,
      },
      // Connected Home Garage Interior Doorway (X = 947, Y = 530..670)
      {
        cx: 947,
        cy: 600,
        width: 140,
        orient: 'vertical',
        wallHex: '#CBD5E1',
        capHex: '#475569',
        frameHex: '#475569',
      },
    ];
    archways.forEach((a) => {
      const archGroup = buildDoorframeArchway(
        a.cx,
        a.cy,
        a.width,
        a.orient,
        2.88,
        a.wallHex,
        a.capHex,
        a.frameHex,
        Boolean(a.isFront),
      );
      registerFadeSegment(archGroup);
    });

    // 6. CEILING PENDANT LAMPS SUSPENDED OVER EVERY ROOM & GARAGE BAY
    group.add(
      buildCeilingPendantLamp(605, 585, 'warm'), // Living Room
      buildCeilingPendantLamp(680, 225, 'studio'), // Dad's Creative Studio
      buildCeilingPendantLamp(240, 225, 'bedroom'), // Player's Bedroom
      buildCeilingPendantLamp(225, 640, 'warm'), // Master Bedroom
      buildCeilingPendantLamp(1150, 360, 'garage'), // Garage Car Bay
      buildCeilingPendantLamp(1150, 700, 'garage'), // Garage Entry Bay
    );
  } else {
    // STANDARD INTERIOR ROOMS (Smart School & Town Market): Solid 3-sided walls registered for smooth 360° raycast fade
    const segNorth = buildOuterWallSection(0, -rd / 2 - 0.24, rw + 1.0, 0.66, fullWallH);
    const titleTex = createSignTexture(
      `${room.titleEn} (${room.titleId})`,
      '#0F172A',
      '#F8FAFC',
      maxAnisotropy,
      '#38BDF8',
    );
    const titleBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 1.52),
      new THREE.MeshStandardMaterial({ map: titleTex, roughness: 0.4 }),
    );
    titleBanner.position.set(0, 3.55, -rd / 2 + 0.14);
    segNorth.add(titleBanner);
    registerFadeSegment(segNorth);

    const segWest = buildOuterWallSection(-rw / 2 - 0.24, 0, 0.66, rd + 0.7, fullWallH);
    for (const wz of [-4.2, 4.2]) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 2.6), winTrimMat);
      wf.position.set(-rw / 2 + 0.12, 2.75, wz);
      const wp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.56, 2.28), winGlowMat);
      wp.position.set(-rw / 2 + 0.13, 2.75, wz);
      segWest.add(wf, wp);
    }
    registerFadeSegment(segWest);

    const segEast = buildOuterWallSection(rw / 2 + 0.24, 0, 0.66, rd + 0.7, fullWallH);
    for (const wz of [-4.2, 4.2]) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 2.6), winTrimMat);
      wf.position.set(rw / 2 - 0.12, 2.75, wz);
      const wp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.56, 2.28), winGlowMat);
      wp.position.set(rw / 2 - 0.13, 2.75, wz);
      segEast.add(wf, wp);
    }
    registerFadeSegment(segEast);
  }

  // SOUTH BOUNDARY WALLS + EXIT PADS + ROLLER GARAGE DOOR (for House Garage)
  const exitPos = gameToWorld(room.exitX, room.exitY, zone);
  const exitOpenings: Array<{ cx: number; halfGap: number; isGarage?: boolean; label: string; z: number }> = [
    { cx: exitPos.x, halfGap: 2.3, label: isHouse ? 'FRONT EXIT' : 'EXIT DOOR', z: exitPos.z },
  ];
  if (room.secondaryExits) {
    room.secondaryExits.forEach((se) => {
      const sp = gameToWorld(se.x, se.y, zone);
      exitOpenings.push({
        cx: sp.x,
        halfGap: 3.25,
        isGarage: true,
        label: 'GARAGE EXIT',
        z: sp.z,
      });
    });
  }
  exitOpenings.sort((a, b) => a.cx - b.cx);

  const garageBoundaryX =
    isHouse && !hasDynamicHouseBounds ? (945 - room.width / 2) * WORLD_SCALE : Infinity;
  let cursorX = hasDynamicHouseBounds ? bMinX : -rw / 2;
  const southWallZ = hasDynamicHouseBounds ? bMaxZ + 0.22 : rd / 2 + 0.22;
  const addSouthSegment = (x0: number, x1: number) => {
    const segW = x1 - x0;
    if (segW < 0.25) return;
    const midX = (x0 + x1) / 2;
    const isGarageSouthWall = isHouse && !hasDynamicHouseBounds && midX >= garageBoundaryX - 0.2;

    if (isGarageSouthWall) {
      // Full-height Garage South wall flanking the Roller Garage Door (occludable via raycast!)
      const gWall = buildOuterWallSection(
        midX,
        southWallZ + 0.02,
        segW,
        0.64,
        fullWallH,
        '#CBD5E1',
        '#475569',
      );
      registerFadeSegment(gWall);
    } else if (isHouse && !hasDynamicHouseBounds && x1 > garageBoundaryX && x0 < garageBoundaryX) {
      // Split cleanly at the porch-to-garage corner
      addSouthSegment(x0, garageBoundaryX);
      addSouthSegment(garageBoundaryX, x1);
    } else {
      // Low South cutaway wall so camera sees clearly into the room from the front entrance
      const lowH = 1.02;
      const lowSeg = new THREE.Group();
      const southBaseColor = hasDynamicHouseBounds ? room.wallColor : isHouse ? '#F8FAFC' : wallPalette.wainscot;
      const southCapColor = hasDynamicHouseBounds
        ? room.houseLevel === 4
          ? '#FACC15'
          : room.accentColor || '#78350F'
        : isHouse
          ? '#78350F'
          : wallPalette.cap;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(segW, lowH, 0.58),
        makeStdMat(southBaseColor, 0.6, 0.06),
      );
      wall.position.set(midX, lowH / 2, southWallZ);
      wall.receiveShadow = true;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(segW + 0.1, 0.14, 0.68),
        makeStdMat(southCapColor, 0.52, room.houseLevel === 4 ? 0.72 : 0.1),
      );
      cap.position.set(midX, lowH + 0.07, southWallZ);
      lowSeg.add(wall, cap);
      group.add(lowSeg);
    }
  };
  exitOpenings.forEach((op) => {
    addSouthSegment(cursorX, op.cx - op.halfGap);
    cursorX = op.cx + op.halfGap;
  });
  addSouthSegment(cursorX, hasDynamicHouseBounds ? bMaxX : rw / 2);

  // Render glowing exit pads, Roller Garage Door, & exit signage
  const doorPostMat = makeStdMat('#059669', 0.4, 0.15, { emissive: '#047857', emissiveIntensity: 0.35 });
  exitOpenings.forEach((op, idx) => {
    const padW = op.halfGap * 2 - 0.25;
    const exitMat = new THREE.Mesh(
      new THREE.BoxGeometry(padW, 0.1, 1.6),
      makeStdMat(op.isGarage ? '#0EA5E9' : '#10B981', 0.4, 0.1, {
        emissive: op.isGarage ? '#0284C7' : '#059669',
        emissiveIntensity: 0.52,
      }),
    );
    exitMat.position.set(op.cx, 0.05, op.z);
    group.add(exitMat);

    if (op.isGarage && isHouse && !hasDynamicHouseBounds) {
      const rollerDoor = buildRollerGarageDoor(op.cx, southWallZ, op.halfGap * 2, fullWallH);
      registerFadeSegment(rollerDoor);
    } else {
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.24, 0.44), doorPostMat);
      postL.position.set(op.cx - op.halfGap, 0.62, southWallZ - 0.02);
      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.24, 0.44), doorPostMat);
      postR.position.set(op.cx + op.halfGap, 0.62, southWallZ - 0.02);
      group.add(postL, postR);
    }

    const exitSign = createNameplateSprite(
      op.label,
      '#FFFFFF',
      op.isGarage ? 'rgba(2, 132, 199, 0.94)' : 'rgba(5, 150, 105, 0.94)',
      1.95,
      {
        kind: 'pier',
        ownerId: `exit_${zone}_${idx}`,
        showRadius: 13.5,
      },
    );
    exitSign.position.set(op.cx, 1.5, op.z);
    group.add(exitSign);
  });

  const furnitureCenters = new Map<string, { x: number; z: number; rx: number; rz: number }>();
  room.furniture.forEach((f) => {
    const fm = buildFurniture3D(f, zone, maxAnisotropy, monitorScreenMats);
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

  // Animated Seated Family Members (Papa in Creative Studio, Mama on Living Room Sofa)
  const familyRigs: Array<{ def: FamilyNpcDef; rig: FamilyMemberRig }> = [];
  if (room.familyMembers && room.familyMembers.length > 0) {
    room.familyMembers.forEach((fm) => {
      const rig = createFamilyMemberModel(fm.id, maxAnisotropy);
      const fp = gameToWorld(fm.x, fm.y, zone);
      rig.root.position.set(fp.x, 0, fp.z);
      rig.root.rotation.y = fm.facingYaw;
      group.add(rig.root);
      familyRigs.push({ def: fm, rig });
    });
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
    familyRigs,
    monitorScreenMats,
    wallFadeSegments,
    wallHitMeshes,
    clockMinuteHand,
    clockHourHand,
    highlightRing,
    furnitureCenters,
    pickups,
  };
}
