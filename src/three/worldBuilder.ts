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
  CarryItemId,
  CHEST,
  NPCEntity,
  RIVER,
  TREES,
  WORLD_H,
  WORLD_W,
  ZoneId,
} from '../types/game';
import { createCarryItemMesh, createNPCModel, NPCRig } from './models';
import {
  createFloorTileTexture,
  createGrassStudTexture,
  createNameplateSprite,
  createRoadTexture,
  createSignTexture,
  createWoodPlankTexture,
} from './textures';

export const WORLD_SCALE = 0.05;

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

function makeStdMat(
  color: string | number,
  roughness = 0.7,
  metalness = 0.05,
  extras?: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras });
}

export interface PickupVisual {
  itemId: CarryItemId;
  zone: ZoneId;
  group: THREE.Group;
  mesh: THREE.Group;
  baseY: number;
}

export interface OutsideWorldRefs {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  oceanMesh: THREE.Mesh;
  brokenBridgeGroup: THREE.Group;
  repairedBridgeGroup: THREE.Group;
  bridgeBeaconMat: THREE.MeshStandardMaterial;
  chestLidPivot: THREE.Group;
  pickups: PickupVisual[];
}

export interface InteriorWorldRefs {
  zone: Exclude<ZoneId, 'outside'>;
  group: THREE.Group;
  npcRig: NPCRig | null;
  highlightRing: THREE.Mesh;
  furnitureCenters: Map<string, { x: number; z: number; rx: number; rz: number }>;
  pickups: PickupVisual[];
}

function buildOutsideBuilding3D(b: BuildingDef, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const center = gameToWorld(b.x + b.w / 2, b.y + b.h / 2, 'outside');
  const w = b.w * WORLD_SCALE;
  const d = b.h * WORLD_SCALE;
  const wallH = 3.8;
  g.position.set(center.x, 0, center.z);

  // Foundation plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.35, 0.3, d + 0.35),
    makeStdMat('#64748B', 0.85),
  );
  plinth.position.y = 0.15;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main walls
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, wallH, d),
    makeStdMat(b.wallColor, 0.75, 0.02),
  );
  walls.position.y = 0.3 + wallH / 2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Overhanging colorful Roblox roof + trim band
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.65, 0.36, d + 0.65),
    makeStdMat(b.trimColor, 0.45, 0.12),
  );
  trim.position.y = 0.3 + wallH + 0.18;
  trim.castShadow = true;
  g.add(trim);

  const roofLower = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.85, 0.9, d + 0.85),
    makeStdMat(b.roofColor, 0.52, 0.08),
  );
  roofLower.position.y = 0.3 + wallH + 0.8;
  roofLower.castShadow = true;
  g.add(roofLower);

  const roofUpper = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.72, 0.65, d * 0.72),
    makeStdMat(b.roofColor, 0.48, 0.1),
  );
  roofUpper.position.y = 0.3 + wallH + 1.55;
  roofUpper.castShadow = true;
  g.add(roofUpper);

  // Illuminated front windows (left & right of door, on +Z south face)
  const winMat = makeStdMat('#38BDF8', 0.15, 0.25, {
    emissive: '#0284C7',
    emissiveIntensity: 0.35,
  });
  const frameMat = makeStdMat('#FFFFFF', 0.6);
  const winX = w * 0.3;
  for (const side of [-1, 1]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 0.14), frameMat);
    frame.position.set(side * winX, 2.25, d / 2 + 0.04);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 0.18), winMat);
    pane.position.set(side * winX, 2.25, d / 2 + 0.05);
    g.add(frame, pane);
  }

  // Front wooden door with brass knob
  const doorOffsetX = (b.doorX - (b.x + b.w / 2)) * WORLD_SCALE;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.45, 0.16), makeStdMat('#451A03', 0.8));
  doorFrame.position.set(doorOffsetX, 1.48, d / 2 + 0.04);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.28, 0.2), makeStdMat('#92400E', 0.7));
  door.position.set(doorOffsetX, 1.42, d / 2 + 0.06);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), makeStdMat('#FACC15', 0.2, 0.85));
  knob.position.set(doorOffsetX + 0.5, 1.35, d / 2 + 0.2);
  g.add(doorFrame, door, knob);

  // Glowing emerald entry welcome mat
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 1.0),
    makeStdMat('#10B981', 0.45, 0.1, { emissive: '#059669', emissiveIntensity: 0.45 }),
  );
  matMesh.position.set(doorOffsetX, 0.05, d / 2 + 0.72);
  matMesh.receiveShadow = true;
  g.add(matMesh);

  // Prominent signboard mounted above roof trim
  const signTex = createSignTexture(b.signText, '#0F172A', '#FDE047', maxAnisotropy, b.trimColor);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(w * 0.82, 6.2), 1.25, 0.22),
    [
      makeStdMat('#1E293B'),
      makeStdMat('#1E293B'),
      makeStdMat('#1E293B'),
      makeStdMat('#1E293B'),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }),
      makeStdMat('#1E293B'),
    ],
  );
  signMesh.position.set(0, 0.3 + wallH + 0.9, d / 2 + 0.5);
  signMesh.castShadow = true;
  g.add(signMesh);

  return g;
}

function buildPickupVisual(
  itemId: CarryItemId,
  zone: ZoneId,
  gx: number,
  gy: number,
): PickupVisual {
  const pos = gameToWorld(gx, gy, zone);
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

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

  const label = createNameplateSprite(CARRY_ITEMS[itemId].nameEn, '#FEF08A', 'rgba(15, 23, 42, 0.86)', 1.9);
  label.position.y = 1.55;
  group.add(label);

  return { itemId, zone, group, mesh, baseY: 0.45 };
}

export function buildOutsideWorld(maxAnisotropy: number): OutsideWorldRefs {
  const group = new THREE.Group();
  const worldW = WORLD_W * WORLD_SCALE;
  const worldD = WORLD_H * WORLD_SCALE;

  // Extended surrounding Ocean Plane (eliminates horizon void)
  const oceanMat = makeStdMat('#0284C7', 0.25, 0.15, {
    emissive: '#0369A1',
    emissiveIntensity: 0.18,
  });
  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -0.65;
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);

  // Sandy coastal rim beneath island
  const beachRim = new THREE.Mesh(
    new THREE.BoxGeometry(worldW + 3.2, 0.9, worldD + 3.2),
    makeStdMat('#FDE68A', 0.88),
  );
  beachRim.position.y = -0.68;
  beachRim.receiveShadow = true;
  group.add(beachRim);

  // Main Island Grass Block (split around river for clean sunken water channel)
  const grassTex = createGrassStudTexture(maxAnisotropy);
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.82,
    metalness: 0.02,
  });

  const riverLeftW = RIVER.x * WORLD_SCALE;
  const riverW = RIVER.w * WORLD_SCALE;
  const riverRightW = (WORLD_W - (RIVER.x + RIVER.w)) * WORLD_SCALE;

  const westIsland = new THREE.Mesh(new THREE.BoxGeometry(riverLeftW, 1.0, worldD), grassMat);
  westIsland.position.set(-worldW / 2 + riverLeftW / 2, -0.5, 0);
  westIsland.receiveShadow = true;
  group.add(westIsland);

  const eastIsland = new THREE.Mesh(new THREE.BoxGeometry(riverRightW, 1.0, worldD), grassMat);
  eastIsland.position.set(worldW / 2 - riverRightW / 2, -0.5, 0);
  eastIsland.receiveShadow = true;
  group.add(eastIsland);

  // Riverbed + Shimmering Animated 3D River Water + Embankments
  const riverCenterX = -worldW / 2 + riverLeftW + riverW / 2;
  const waterMat = makeStdMat('#0EA5E9', 0.15, 0.2, {
    emissive: '#0284C7',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(riverW + 0.6, worldD + 4), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(riverCenterX, -0.18, 0);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  const bankMat = makeStdMat('#92400E', 0.82);
  for (const bx of [riverCenterX - riverW / 2 - 0.18, riverCenterX + riverW / 2 + 0.18]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, worldD), bankMat);
    bank.position.set(bx, -0.08, 0);
    bank.receiveShadow = true;
    group.add(bank);
  }

  // Stone Roads & Spawn Pad
  const roadTex = createRoadTexture(maxAnisotropy);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const addRoad = (gx: number, gy: number, gw: number, gh: number) => {
    const c = gameToWorld(gx + gw / 2, gy + gh / 2, 'outside');
    const m = new THREE.Mesh(new THREE.BoxGeometry(gw * WORLD_SCALE, 0.06, gh * WORLD_SCALE), roadMat);
    m.position.set(c.x, 0.03, c.z);
    m.receiveShadow = true;
    group.add(m);
  };
  addRoad(190, 520, 740, 70);
  addRoad(310, 415, 70, 140);
  addRoad(644, 245, 68, 290);
  addRoad(172, 570, 62, 235);
  addRoad(1050, 520, 260, 70);

  // Spawn Pad
  const spawnCenter = gameToWorld(420, 560, 'outside');
  const spawnPad = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 0.14, 5.5),
    makeStdMat('#E2E8F0', 0.55, 0.1),
  );
  spawnPad.position.set(spawnCenter.x, 0.07, spawnCenter.z);
  spawnPad.receiveShadow = true;
  group.add(spawnPad);

  const spawnSignTex = createSignTexture('SPAWN PAD', '#E2E8F0', '#334155', maxAnisotropy, '#38BDF8');
  const spawnDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.5),
    new THREE.MeshStandardMaterial({ map: spawnSignTex, roughness: 0.6 }),
  );
  spawnDecal.rotation.x = -Math.PI / 2;
  spawnDecal.position.set(spawnCenter.x, 0.15, spawnCenter.z);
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
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 6), makeStdMat('#451A03', 0.85));
        post.position.set(c.x + sx, 0.1, c.z + sz);
        group.add(post);
      }
    }
    const sign = createNameplateSprite(label, '#FEF3C7', 'rgba(120, 53, 15, 0.88)', 2.1);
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

  const beaconPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 8), makeStdMat('#334155', 0.5, 0.4));
  beaconPole.position.set(-bW / 2 - 0.3, 1.1, -bD / 2 - 0.2);
  const bridgeBeaconMat = makeStdMat('#EF4444', 0.25, 0.2, {
    emissive: '#EF4444',
    emissiveIntensity: 0.9,
  });
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), bridgeBeaconMat);
  beaconBulb.position.set(-bW / 2 - 0.3, 2.35, -bD / 2 - 0.2);
  const brokenTag = createNameplateSprite('BROKEN BRIDGE', '#FCA5A5', 'rgba(127, 29, 29, 0.9)', 2.7);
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
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.0, 8), makeStdMat('#334155', 0.5, 0.4));
    post.position.set(lx, 1.0, -bD / 2 + 0.25);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), greenLampMat);
    bulb.position.set(lx, 2.15, -bD / 2 + 0.25);
    repairedBridgeGroup.add(post, bulb);
  }
  const onlineTag = createNameplateSprite('SIGNAL ONLINE', '#A7F3D0', 'rgba(6, 78, 59, 0.9)', 2.6);
  onlineTag.position.set(0, 2.5, 0);
  repairedBridgeGroup.add(onlineTag);
  repairedBridgeGroup.visible = false;
  group.add(repairedBridgeGroup);

  // All 3 Enterable Buildings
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

  // Blocky 3D Trees (varied height & subtle scale variation)
  const trunkMat = makeStdMat('#78350F', 0.88);
  const leafDarkMat = makeStdMat('#15803D', 0.75);
  const leafLightMat = makeStdMat('#22C55E', 0.72);
  const trunkGeo = new THREE.BoxGeometry(0.7, 2.2, 0.7);
  const canopy1Geo = new THREE.BoxGeometry(2.6, 1.8, 2.6);
  const canopy2Geo = new THREE.BoxGeometry(1.8, 1.3, 1.8);

  TREES.forEach((tr, idx) => {
    const tp = gameToWorld(tr.x, tr.y, 'outside');
    const tree = new THREE.Group();
    const scaleVar = 0.9 + ((idx * 37) % 25) * 0.01;
    tree.position.set(tp.x, 0, tp.z);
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
    const pv = buildPickupVisual(spawn.itemId, 'outside', spawn.x, spawn.y);
    pickups.push(pv);
    group.add(pv.group);
  });

  return {
    group,
    waterMesh,
    oceanMesh,
    brokenBridgeGroup,
    repairedBridgeGroup,
    bridgeBeaconMat,
    chestLidPivot,
    pickups,
  };
}

/* ==================== 3D INTERIOR ROOMS ==================== */
function buildFurniture3D(f: InteriorFurniture, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const c = gameToWorld(f.x + f.w / 2, f.y + f.h / 2, 'house'); // all rooms share INTERIOR_W/H
  const w = f.w * WORLD_SCALE;
  const d = f.h * WORLD_SCALE;
  g.position.set(c.x, 0, c.z);

  if (f.kind === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, d), makeStdMat('#78350F', 0.8));
    frame.position.y = 0.275;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, d), makeStdMat('#5C2709', 0.82));
    headboard.position.set(-w / 2 + 0.14, 0.675, 0);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, d * 0.72), makeStdMat('#F8FAFC', 0.85));
    pillow.position.set(-w / 2 + 0.9, 0.72, 0);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(w - 1.5, 0.32, d - 0.18), makeStdMat('#2563EB', 0.75));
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
    const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.75, 0.7, d * 0.75), makeStdMat('#78350F', 0.82));
    base.position.y = 0.35;
    g.add(seat, back, base);
  } else if (f.kind === 'toolbox') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, d), makeStdMat('#DC2626', 0.4, 0.35));
    box.position.y = 0.525;
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.14), makeStdMat('#FACC15', 0.25, 0.8));
    latch.position.set(0, 0.65, d / 2 + 0.04);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.22), makeStdMat('#1E293B', 0.5, 0.5));
    handle.position.set(0, 1.18, 0);
    g.add(box, latch, handle);
  } else if (f.kind === 'blackboard') {
    const boardTex = createSignTexture('ENGLISH CLASS · A B C', '#14532D', '#F8FAFC', maxAnisotropy, '#B45309');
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
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.85, 10), makeStdMat('#78350F', 0.75));
    stand.position.y = 0.425;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 12), makeStdMat('#0EA5E9', 0.45, 0.1));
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
      const redApple = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), makeStdMat('#EF4444', 0.35));
      redApple.position.set(fx, 1.35, -0.45);
      const greenFruit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), makeStdMat('#22C55E', 0.4));
      greenFruit.position.set(fx, 1.32, 0.45);
      g.add(redApple, greenFruit);
    }
  } else if (f.kind === 'register') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), makeStdMat('#78350F', 0.78));
    counter.position.y = 0.6;
    const reg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 0.95), makeStdMat('#334155', 0.4, 0.5));
    reg.position.set(0, 1.56, 0);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.35, 0.08),
      makeStdMat('#4ADE80', 0.2, 0.1, { emissive: '#22C55E', emissiveIntensity: 0.7 }),
    );
    screen.position.set(0, 1.68, 0.49);
    g.add(counter, reg, screen);
  } else if (f.kind === 'medicine_counter') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, d), makeStdMat('#F8FAFC', 0.4, 0.1));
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

  const label = createNameplateSprite(f.nameEn, '#E2E8F0', 'rgba(15, 23, 42, 0.84)', 2.1);
  label.position.y = f.kind === 'bookshelf' || f.kind === 'blackboard' || f.kind === 'snack_shelf' ? 3.35 : 2.25;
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

  // Floor
  const floorTex = createFloorTileTexture(maxAnisotropy, room.floorPrimary, room.floorSecondary, 8, 6);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(rw, 0.5, rd),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 }),
  );
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  group.add(floor);

  // Cozy rug inside Kenzo's House
  if (zone === 'house') {
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.05, 5.8),
      makeStdMat('#0284C7', 0.9),
    );
    rug.position.set(0, 0.03, 2.0);
    rug.receiveShadow = true;
    group.add(rug);
  }

  // 3 Tall Walls (North, West, East) + Low Cutaway South Wall so 3D camera never clips
  const wallMat = makeStdMat(room.wallColor, 0.78);
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(rw + 1.0, 4.6, 0.6), wallMat);
  northWall.position.set(0, 2.3, -rd / 2 - 0.2);
  northWall.receiveShadow = true;

  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.6, rd + 0.6), wallMat);
  westWall.position.set(-rw / 2 - 0.2, 2.3, 0);
  westWall.receiveShadow = true;

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.6, rd + 0.6), wallMat);
  eastWall.position.set(rw / 2 + 0.2, 2.3, 0);
  eastWall.receiveShadow = true;

  const southTrimL = new THREE.Mesh(new THREE.BoxGeometry(rw / 2 - 2.6, 0.65, 0.5), wallMat);
  southTrimL.position.set(-rw / 4 - 1.3, 0.325, rd / 2 + 0.15);
  const southTrimR = new THREE.Mesh(new THREE.BoxGeometry(rw / 2 - 2.6, 0.65, 0.5), wallMat);
  southTrimR.position.set(rw / 4 + 1.3, 0.325, rd / 2 + 0.15);
  group.add(northWall, westWall, eastWall, southTrimL, southTrimR);

  // Room title sign on North Wall
  const titleTex = createSignTexture(
    `${room.titleEn} (${room.titleId})`,
    '#0F172A',
    '#F8FAFC',
    maxAnisotropy,
    '#38BDF8',
  );
  const titleBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(10.5, 1.55),
    new THREE.MeshStandardMaterial({ map: titleTex, roughness: 0.4 }),
  );
  titleBanner.position.set(0, 3.65, -rd / 2 + 0.15);
  group.add(titleBanner);

  // Glowing Exit Door Mat on South Edge
  const exitPos = gameToWorld(room.exitX, room.exitY, zone);
  const exitMat = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.1, 1.6),
    makeStdMat('#10B981', 0.4, 0.1, { emissive: '#059669', emissiveIntensity: 0.55 }),
  );
  exitMat.position.set(exitPos.x, 0.05, exitPos.z);
  const exitSign = createNameplateSprite('EXIT DOOR', '#FFFFFF', 'rgba(5, 150, 105, 0.92)', 2.4);
  exitSign.position.set(exitPos.x, 1.35, exitPos.z);
  group.add(exitMat, exitSign);

  // Furniture + Highlight Ring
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

  // Indoor NPC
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

  // Indoor Pickable Items
  const pickups: PickupVisual[] = [];
  WORLD_ITEM_SPAWNS.filter((s) => s.zone === zone).forEach((spawn) => {
    const pv = buildPickupVisual(spawn.itemId, zone, spawn.x, spawn.y);
    pickups.push(pv);
    group.add(pv.group);
  });

  return { zone, group, npcRig, highlightRing, furnitureCenters, pickups };
}
