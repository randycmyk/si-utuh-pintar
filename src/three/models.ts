import * as THREE from 'three';
import {
  AnimalId,
  CarryItemId,
  EquippedLoadout,
  NPCEntity,
  UNTIL_META,
  VehicleId,
} from '../types/game';
import {
  createKenzoFaceTexture,
  createKenzoTorsoTexture,
  createNameplateSprite,
  createUntilFaceTexture,
} from './textures';

/* ==================== SHARED HELPERS ==================== */
function makeMat(
  color: string | number,
  roughness = 0.65,
  metalness = 0.05,
  extras?: THREE.MeshStandardMaterialParameters,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extras,
  });
}

function setShadow(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/* ==================== 3D CARRYABLE ITEM MODELS ==================== */
export function createCarryItemMesh(itemId: CarryItemId): THREE.Group {
  const g = new THREE.Group();

  if (itemId === 'apple') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), makeMat('#EF4444', 0.35, 0.05));
    body.position.y = 0.24;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6), makeMat('#78350F', 0.85));
    stem.position.set(0, 0.48, 0);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.08), makeMat('#22C55E', 0.5));
    leaf.position.set(0.08, 0.5, 0);
    leaf.rotation.z = 0.35;
    g.add(body, stem, leaf);
  } else if (itemId === 'golden_key') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 8, 14), makeMat('#FACC15', 0.22, 0.85));
    ring.position.set(-0.16, 0.24, 0);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.06), makeMat('#FACC15', 0.22, 0.85));
    shaft.position.set(0.12, 0.24, 0);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.06), makeMat('#EAB308', 0.25, 0.85));
    tooth1.position.set(0.18, 0.17, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.06), makeMat('#EAB308', 0.25, 0.85));
    tooth2.position.set(0.27, 0.16, 0);
    g.add(ring, shaft, tooth1, tooth2);
  } else if (itemId === 'wrench') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.07), makeMat('#CBD5E1', 0.25, 0.8));
    handle.position.y = 0.24;
    const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), makeMat('#94A3B8', 0.25, 0.85));
    jawL.position.set(-0.08, 0.52, 0);
    const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), makeMat('#94A3B8', 0.25, 0.85));
    jawR.position.set(0.08, 0.52, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), makeMat('#94A3B8', 0.25, 0.85));
    base.position.set(0, 0.44, 0);
    g.add(handle, jawL, jawR, base);
  } else if (itemId === 'blue_book') {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.11), makeMat('#2563EB', 0.55, 0.05));
    cover.position.y = 0.24;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.09), makeMat('#F8FAFC', 0.85));
    pages.position.set(0.03, 0.24, 0);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), makeMat('#FACC15', 0.3, 0.6));
    goldBand.position.set(-0.02, 0.32, 0);
    g.add(cover, pages, goldBand);
  } else if (itemId === 'watering_can') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.32, 10), makeMat('#10B981', 0.45, 0.15));
    body.position.y = 0.2;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.34, 8), makeMat('#059669', 0.45, 0.2));
    spout.position.set(0.22, 0.28, 0);
    spout.rotation.z = -0.75;
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.06, 8), makeMat('#34D399', 0.35, 0.3));
    rose.position.set(0.35, 0.4, 0);
    rose.rotation.z = -0.75;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI), makeMat('#047857', 0.5));
    handle.position.set(-0.18, 0.22, 0);
    handle.rotation.z = Math.PI / 2;
    g.add(body, spout, rose, handle);
  } else {
    // medicine bottle
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 10), makeMat('#F8FAFC', 0.3, 0.05));
    bottle.position.y = 0.2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 10), makeMat('#EC4899', 0.4, 0.1));
    cap.position.y = 0.42;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.04), makeMat('#EF4444', 0.4));
    crossV.position.set(0, 0.2, 0.15);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.04), makeMat('#EF4444', 0.4));
    crossH.position.set(0, 0.2, 0.15);
    g.add(bottle, cap, crossV, crossH);
  }

  setShadow(g, true, false);
  return g;
}

/* ==================== 3D KENZO BLOCKY ROBLOX MODEL ==================== */
export interface KenzoRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  capeMesh: THREE.Mesh | null;
}

export function createKenzoModel(
  loadout: EquippedLoadout,
  heldItem: CarryItemId | null,
  maxAnisotropy: number,
): KenzoRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = makeMat('#FFCC99', 0.65, 0.02);
  const hairMat = makeMat('#3E2723', 0.8, 0.02);
  const legColor = loadout.outfit === 'outfit_cyber' ? '#475569' : '#1E293B';
  const legMat = makeMat(legColor, 0.7, 0.1);

  const sleeveColor =
    loadout.outfit === 'outfit_scout'
      ? '#15803D'
      : loadout.outfit === 'outfit_cyber'
        ? '#CBD5E1'
        : '#1D4ED8';
  const sleeveMat = makeMat(sleeveColor, loadout.outfit === 'outfit_cyber' ? 0.3 : 0.65, loadout.outfit === 'outfit_cyber' ? 0.6 : 0.05);

  const shoeColor =
    loadout.shoes === 'shoes_rocket'
      ? '#FACC15'
      : loadout.shoes === 'shoes_turbo'
        ? '#0EA5E9'
        : '#EF4444';
  const shoeMat = makeMat(shoeColor, 0.4, loadout.shoes === 'shoes_rocket' ? 0.45 : 0.1);
  const soleMat = makeMat(loadout.shoes === 'shoes_rocket' ? '#38BDF8' : '#FFFFFF', 0.45, 0.1);

  // Legs (pivoted at hip y = 0.72)
  const buildLeg = (xOff: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.34), legMat);
    leg.position.y = -0.28;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.44), shoeMat);
    shoe.position.set(0, -0.63, 0.05);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.05, 0.45), soleMat);
    sole.position.set(0, -0.7, 0.05);
    pivot.add(leg, shoe, sole);
    return pivot;
  };
  const leftLegPivot = buildLeg(-0.19);
  const rightLegPivot = buildLeg(0.19);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Torso with 'K' logo on front (+Z)
  const torsoFrontTex = createKenzoTorsoTexture(maxAnisotropy, loadout.outfit);
  const torsoBaseColor =
    loadout.outfit === 'outfit_scout'
      ? '#15803D'
      : loadout.outfit === 'outfit_cyber'
        ? '#CBD5E1'
        : '#2563EB';
  const torsoSideMat = makeMat(
    torsoBaseColor,
    loadout.outfit === 'outfit_cyber' ? 0.28 : 0.62,
    loadout.outfit === 'outfit_cyber' ? 0.65 : 0.05,
  );
  const torsoFrontMat = new THREE.MeshStandardMaterial({
    map: torsoFrontTex,
    roughness: loadout.outfit === 'outfit_cyber' ? 0.28 : 0.6,
    metalness: loadout.outfit === 'outfit_cyber' ? 0.55 : 0.05,
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.42), [
    torsoSideMat,
    torsoSideMat,
    torsoSideMat,
    torsoSideMat,
    torsoFrontMat, // +Z front
    torsoSideMat,
  ]);
  torso.position.y = 1.1;
  bodyGroup.add(torso);

  // Hero Cape (on back -Z)
  let capeMesh: THREE.Mesh | null = null;
  if (loadout.outfit === 'cape') {
    capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.96, 0.06), makeMat('#DC2626', 0.75, 0.05));
    capeMesh.position.set(0, 0.96, -0.25);
    capeMesh.rotation.x = 0.14;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.09), makeMat('#FACC15', 0.3, 0.7));
    clasp.position.set(0, 1.42, -0.22);
    bodyGroup.add(capeMesh, clasp);
  }

  // Explorer Backpack (on back -Z)
  if (loadout.accessory === 'acc_pack') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.28), makeMat('#B45309', 0.75, 0.08));
    pack.position.set(0, 1.12, -0.34);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.1), makeMat('#D97706', 0.7));
    pocket.position.set(0, 1.0, -0.49);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6), makeMat('#CBD5E1', 0.3, 0.8));
    antenna.position.set(0.2, 1.56, -0.32);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      makeMat('#38BDF8', 0.2, 0.1, { emissive: '#38BDF8', emissiveIntensity: 0.9 }),
    );
    beacon.position.set(0.2, 1.74, -0.32);
    bodyGroup.add(pack, pocket, antenna, beacon);
  }

  // Arms (pivoted at shoulder y = 1.42)
  const buildArm = (xOff: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.42, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.28), sleeveMat);
    sleeve.position.y = -0.14;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.4, 0.24), skinMat);
    hand.position.y = -0.46;
    pivot.add(sleeve, hand);
    return pivot;
  };
  const leftArmPivot = buildArm(-0.52);
  const rightArmPivot = buildArm(0.52);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Held world item in Kenzo's right hand (or Golden Hero Blade when empty-handed)
  if (heldItem) {
    const itemMesh = createCarryItemMesh(heldItem);
    itemMesh.position.set(0.02, -0.62, 0.26);
    itemMesh.scale.setScalar(1.05);
    rightArmPivot.add(itemMesh);
    rightArmPivot.rotation.x = -0.55; // Hold forward visibly
  } else if (loadout.accessory === 'sword') {
    const sword = new THREE.Group();
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.07), makeMat('#78350F', 0.8));
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.1), makeMat('#F59E0B', 0.25, 0.8));
    guard.position.y = 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.05), makeMat('#FACC15', 0.2, 0.85));
    blade.position.y = 0.54;
    sword.add(hilt, guard, blade);
    sword.position.set(0, -0.64, 0.18);
    sword.rotation.x = 0.85;
    rightArmPivot.add(sword);
  }

  // Blocky Roblox Head
  const faceTex = createKenzoFaceTexture(maxAnisotropy);
  const headFaceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.65 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.64), [
    skinMat,
    skinMat,
    skinMat,
    skinMat,
    headFaceMat, // +Z face
    skinMat,
  ]);
  head.position.y = 1.82;
  bodyGroup.add(head);

  // Hair cap (top + back + sides)
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.18, 0.7), hairMat);
  hairTop.position.set(0, 2.15, -0.02);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.46, 0.18), hairMat);
  hairBack.position.set(0, 1.9, -0.28);
  const hairTuft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.24), hairMat);
  hairTuft.position.set(0, 2.26, 0.04);
  bodyGroup.add(hairTop, hairBack, hairTuft);

  // Cyber Visor accessory
  if (loadout.accessory === 'visor') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.68), makeMat('#0F172A', 0.3, 0.6));
    frame.position.set(0, 1.86, 0.01);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.15, 0.08),
      makeMat('#22D3EE', 0.1, 0.2, { emissive: '#06B6D4', emissiveIntensity: 0.65 }),
    );
    glass.position.set(0, 1.86, 0.34);
    bodyGroup.add(frame, glass);
  }

  // Shop Hats
  if (loadout.hat === 'cap') {
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.72), makeMat('#EF4444', 0.55));
    crown.position.set(0, 2.25, -0.01);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.42), makeMat('#B91C1C', 0.6));
    brim.position.set(0, 2.15, 0.42);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), makeMat('#FACC15', 0.3, 0.6));
    emblem.position.set(0, 2.25, 0.36);
    bodyGroup.add(crown, brim, emblem);
  } else if (loadout.hat === 'hat_ranger') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.08, 12), makeMat('#047857', 0.75));
    brim.position.set(0, 2.18, 0);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.3, 12), makeMat('#10B981', 0.7));
    top.position.set(0, 2.34, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.09, 12), makeMat('#F59E0B', 0.5));
    band.position.set(0, 2.24, 0);
    bodyGroup.add(brim, top, band);
  } else if (loadout.hat === 'hat_crown') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.22, 8), makeMat('#FACC15', 0.2, 0.85));
    base.position.set(0, 2.28, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), makeMat('#FDE047', 0.2, 0.85));
      spike.position.set(Math.cos(a) * 0.28, 2.48, Math.sin(a) * 0.28);
      bodyGroup.add(spike);
    }
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09),
      makeMat('#EF4444', 0.15, 0.2, { emissive: '#DC2626', emissiveIntensity: 0.4 }),
    );
    gem.position.set(0, 2.3, 0.36);
    bodyGroup.add(base, gem);
  }

  // Compact zoom-locked Nameplate
  const label = createNameplateSprite('Kenzo', '#38BDF8', 'rgba(15, 23, 42, 0.86)', 1.6, {
    kind: 'player',
    screenSize: 0.027,
  });
  label.position.set(0, 2.78, 0);
  bodyGroup.add(label);

  setShadow(bodyGroup, true, true);
  return { root, bodyGroup, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, capeMesh };
}

/* ==================== 3D UNTIL ROBOT CAT (4 EVOLUTIONS) ==================== */
export interface UntilRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  orbitRing: THREE.Group | null;
}

export function createUntilModel(rankIndex: number, maxAnisotropy: number): UntilRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const brownMat = makeMat('#4E342E', 0.65, 0.1);
  const whiteMat = makeMat('#FFFFFF', 0.6, 0.05);
  const goldMat = makeMat('#FACC15', 0.22, 0.85);
  const armorMat = makeMat(rankIndex >= 3 ? '#E2E8F0' : '#CBD5E1', 0.28, 0.72);

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.46), brownMat);
  body.position.y = 0.64;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.05), whiteMat);
  chest.position.set(0, 0.6, 0.24);
  bodyGroup.add(body, chest);

  // Thruster or Legs
  if (rankIndex === 0) {
    const thrust = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.36, 8),
      makeMat('#38BDF8', 0.2, 0.1, { emissive: '#0EA5E9', emissiveIntensity: 0.9, transparent: true, opacity: 0.82 }),
    );
    thrust.rotation.x = Math.PI;
    thrust.position.y = 0.24;
    bodyGroup.add(thrust);
  } else {
    const footMat = rankIndex === 1 ? whiteMat : armorMat;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.18), brownMat);
    legL.position.set(-0.15, 0.26, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.18), brownMat);
    legR.position.set(0.15, 0.26, 0);
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.24), footMat);
    bootL.position.set(-0.15, 0.1, 0.02);
    const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.24), footMat);
    bootR.position.set(0.15, 0.1, 0.02);
    bodyGroup.add(legL, legR, bootL, bootR);
  }

  // Head with LED face
  const faceTex = createUntilFaceTexture(maxAnisotropy, rankIndex);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.56), [
    brownMat,
    brownMat,
    brownMat,
    brownMat,
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.45 }),
    brownMat,
  ]);
  head.position.y = 1.16;
  bodyGroup.add(head);

  // Cat Ears with white tips
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), brownMat);
    ear.position.set(side * 0.24, 1.54, 0);
    ear.rotation.z = -side * 0.15;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 4), whiteMat);
    tip.position.set(side * 0.26, 1.66, 0);
    tip.rotation.z = -side * 0.15;
    bodyGroup.add(ear, tip);
  }

  // Tail with white tip
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.44, 6), brownMat);
  tail.position.set(0, 0.72, -0.34);
  tail.rotation.x = -0.7;
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), whiteMat);
  tailTip.position.set(0, 0.88, -0.49);
  bodyGroup.add(tail, tailTip);

  // Evolution-specific gear
  let leftWing: THREE.Object3D | null = null;
  let rightWing: THREE.Object3D | null = null;
  let orbitRing: THREE.Group | null = null;

  if (rankIndex === 1) {
    // Explorer scarf + radar backpack
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.52), makeMat('#0EA5E9', 0.5));
    scarf.position.y = 0.86;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.2), makeMat('#0284C7', 0.45, 0.2));
    pack.position.set(0, 0.68, -0.3);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6), makeMat('#94A3B8', 0.3, 0.7));
    ant.position.set(0.1, 1.0, -0.32);
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      makeMat('#4ADE80', 0.2, 0.1, { emissive: '#22C55E', emissiveIntensity: 1 }),
    );
    led.position.set(0.1, 1.18, -0.32);
    bodyGroup.add(scarf, pack, ant, led);
  } else if (rankIndex === 2) {
    // Adventurer shoulder pauldrons + holo visor + tool pack
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.42), armorMat);
      pauldron.position.set(side * 0.36, 0.78, 0);
      bodyGroup.add(pauldron);
    }
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.2, 0.12),
      makeMat('#22D3EE', 0.1, 0.2, { emissive: '#06B6D4', emissiveIntensity: 0.7, transparent: true, opacity: 0.78 }),
    );
    visor.position.set(0, 1.22, 0.3);
    bodyGroup.add(visor);
  } else if (rankIndex >= 3) {
    // PRO Guardian golden crown crest + holographic energy wings + orbiting sparkles
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), goldMat);
    crest.position.set(0, 1.56, 0.18);
    bodyGroup.add(crest);

    const wingMat = makeMat('#38BDF8', 0.15, 0.3, {
      emissive: '#38BDF8',
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.72,
    });
    const makeWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.28, 0.82, -0.2);
      const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.05), wingMat);
      blade1.position.set(side * 0.36, 0.14, -0.05);
      blade1.rotation.z = side * 0.32;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.07), goldMat);
      trim.position.set(side * 0.36, 0.25, -0.05);
      trim.rotation.z = side * 0.32;
      pivot.add(blade1, trim);
      return pivot;
    };
    leftWing = makeWing(-1);
    rightWing = makeWing(1);
    bodyGroup.add(leftWing, rightWing);

    orbitRing = new THREE.Group();
    orbitRing.position.y = 0.9;
    const sparkMat = makeMat('#FDE047', 0.2, 0.5, { emissive: '#FACC15', emissiveIntensity: 1 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), sparkMat);
      s.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
      orbitRing.add(s);
    }
    bodyGroup.add(orbitRing);
  }

  const uMeta = UNTIL_META[Math.min(rankIndex, UNTIL_META.length - 1)];
  const label = createNameplateSprite(
    uMeta.ver,
    rankIndex >= 3 ? '#FDE047' : '#BAE6FD',
    'rgba(15, 23, 42, 0.82)',
    1.4,
    {
      kind: 'until',
      hiddenByDefault: true,
    },
  );
  label.position.set(0, 1.96, 0);
  bodyGroup.add(label);

  setShadow(bodyGroup, true, false);
  return { root, bodyGroup, leftWing, rightWing, orbitRing };
}

/* ==================== 3D NPC MODEL ==================== */
export interface NPCRig {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  questMarker: THREE.Group | null;
}

export function createNPCModel(npc: NPCEntity, maxAnisotropy: number): NPCRig {
  const root = new THREE.Group();
  const skinMat = makeMat(npc.skinColor, 0.65);
  const shirtMat = makeMat(npc.shirtColor, 0.6);
  const pantsMat = makeMat('#334155', 0.75);
  const hatMat = makeMat(npc.hatColor, 0.55);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.68, 0.32), pantsMat);
  leftLeg.position.set(-0.18, 0.34, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.68, 0.32), pantsMat);
  rightLeg.position.set(0.18, 0.34, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.74, 0.4), shirtMat);
  torso.position.y = 1.05;

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.24), skinMat);
  armL.position.set(-0.5, 1.05, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.24), skinMat);
  armR.position.set(0.5, 1.05, 0);

  const faceTex = createKenzoFaceTexture(maxAnisotropy, npc.skinColor);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.62, 0.62), [
    skinMat,
    skinMat,
    skinMat,
    skinMat,
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.65 }),
    skinMat,
  ]);
  head.position.y = 1.76;

  const hat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.68), hatMat);
  hat.position.y = 2.14;
  root.add(leftLeg, rightLeg, torso, armL, armR, head, hat);

  if (npc.isMissionNPC) {
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.34), hatMat);
    brim.position.set(0, 2.05, 0.34);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.06), makeMat('#FACC15', 0.25, 0.8));
    badge.position.set(0, 2.16, 0.35);
    root.add(brim, badge);
  }

  const label = createNameplateSprite(
    npc.name,
    npc.isMissionNPC ? '#FDE047' : '#E2E8F0',
    'rgba(15, 23, 42, 0.88)',
    1.9,
    {
      kind: 'npc',
      ownerId: npc.id ? `npc_${npc.id}` : undefined,
      showRadius: npc.isMissionNPC ? 16.0 : 10.5,
    },
  );
  label.position.set(0, 2.68, 0);
  root.add(label);

  // Mission marker is now handled globally by GlobalMissionBeaconRig so it moves dynamically to any active mission target
  const questMarker: THREE.Group | null = null;

  setShadow(root, true, true);
  return { root, leftLeg, rightLeg, questMarker };
}

/* ==================== 3D RIDEABLE VEHICLES ==================== */
export interface VehicleRig {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  oars: THREE.Object3D[];
}

export function createVehicleModel(vehicleId: VehicleId, showLabel = true): VehicleRig {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const oars: THREE.Object3D[] = [];

  if (vehicleId === 'bicycle') {
    const tireMat = makeMat('#0F172A', 0.85, 0.1);
    const rimMat = makeMat('#CBD5E1', 0.25, 0.8);
    const frameMat = makeMat('#EF4444', 0.35, 0.4);

    for (const zOff of [-0.72, 0.72]) {
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(0, 0.42, zOff);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 16), tireMat);
      tire.rotation.y = Math.PI / 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.06), rimMat);
      wheelGrp.add(tire, spoke);
      wheels.push(wheelGrp);
      root.add(wheelGrp);
    }

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.38), frameMat);
    topBar.position.set(0, 0.82, 0);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), frameMat);
    stem.position.set(0, 0.92, 0.66);
    stem.rotation.x = -0.18;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.09), rimMat);
    handle.position.set(0, 1.24, 0.6);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.44), makeMat('#1E293B', 0.75));
    seat.position.set(0, 0.94, -0.22);
    root.add(topBar, stem, handle, seat);
  } else if (vehicleId === 'scooter') {
    const deckMat = makeMat('#06B6D4', 0.3, 0.35);
    const yellowMat = makeMat('#FACC15', 0.3, 0.5);
    const tireMat = makeMat('#0F172A', 0.85);

    for (const zOff of [-0.55, 0.58]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.22, zOff);
      wheels.push(w);
      root.add(w);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 1.35), deckMat);
    deck.position.set(0, 0.32, 0);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.98, 0.11), yellowMat);
    stem.position.set(0, 0.82, 0.56);
    stem.rotation.x = -0.14;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.09), makeMat('#1E293B', 0.6));
    handle.position.set(0, 1.3, 0.5);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      makeMat('#FEF08A', 0.15, 0.1, { emissive: '#FDE047', emissiveIntensity: 0.9 }),
    );
    lamp.position.set(0, 1.16, 0.64);
    root.add(deck, stem, handle, lamp);
  } else {
    // Wooden Boat (oriented along +Z forward)
    const hullMat = makeMat('#92400E', 0.78, 0.05);
    const trimMat = makeMat('#B45309', 0.72, 0.05);
    const oarMat = makeMat('#FDE68A', 0.65);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 2.3), hullMat);
    floor.position.y = 0.15;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 2.3), trimMat);
    sideL.position.set(-0.72, 0.38, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 2.3), trimMat);
    sideR.position.set(0.72, 0.38, 0);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.54, 0.24), trimMat);
    bow.position.set(0, 0.4, 1.15);
    const stern = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 0.2), trimMat);
    stern.position.set(0, 0.38, -1.12);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.44), makeMat('#78350F', 0.8));
    bench.position.set(0, 0.44, -0.1);
    root.add(floor, sideL, sideR, bow, stern, bench);

    for (const side of [-1, 1]) {
      const oar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.14), oarMat);
      oar.position.set(side * 1.1, 0.55, 0.1);
      oar.rotation.z = -side * 0.25;
      oars.push(oar);
      root.add(oar);
    }
  }

  if (showLabel) {
    const title = vehicleId === 'bicycle' ? 'Bicycle' : vehicleId === 'boat' ? 'Wooden Boat' : 'Scooter';
    const label = createNameplateSprite(title, '#38BDF8', 'rgba(15, 23, 42, 0.88)', 1.8, {
      kind: 'vehicle',
      ownerId: `vehicle_${vehicleId}`,
      showRadius: 7.2,
    });
    label.position.set(0, vehicleId === 'boat' ? 1.55 : 1.9, 0);
    root.add(label);
  }

  setShadow(root, true, true);
  return { root, wheels, oars };
}

/* ==================== 3D ROAMING ANIMALS ==================== */
export interface AnimalRig {
  root: THREE.Group;
  legs: THREE.Mesh[];
  bodyGroup: THREE.Group;
}

export function createAnimalModel(animalId: AnimalId): AnimalRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const legs: THREE.Mesh[] = [];

  if (animalId === 'chicken') {
    const whiteMat = makeMat('#FFFFFF', 0.65);
    const orangeMat = makeMat('#F59E0B', 0.55);
    const redMat = makeMat('#EF4444', 0.5);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.56), whiteMat);
    body.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), whiteMat);
    head.position.set(0, 0.72, 0.24);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.16), orangeMat);
    beak.position.set(0, 0.68, 0.44);
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.2), redMat);
    comb.position.set(0, 0.94, 0.24);
    bodyGroup.add(body, head, beak, comb);

    for (const side of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), orangeMat);
      leg.position.set(side, 0.12, 0);
      legs.push(leg);
      bodyGroup.add(leg);
    }
  } else if (animalId === 'cat') {
    const orangeMat = makeMat('#FB923C', 0.7);
    const darkMat = makeMat('#EA580C', 0.75);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.72), orangeMat);
    body.position.y = 0.44;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.38), orangeMat);
    head.position.set(0, 0.72, 0.4);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), darkMat);
    earL.position.set(-0.14, 0.98, 0.38);
    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 4), darkMat);
    earR.position.set(0.14, 0.98, 0.38);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.1), darkMat);
    tail.position.set(0, 0.72, -0.4);
    tail.rotation.x = -0.35;
    bodyGroup.add(body, head, earL, earR, tail);

    for (const [lx, lz] of [[-0.14, 0.24], [0.14, 0.24], [-0.14, -0.24], [0.14, -0.24]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.12), orangeMat);
      leg.position.set(lx, 0.14, lz);
      legs.push(leg);
      bodyGroup.add(leg);
    }
  } else if (animalId === 'duck') {
    const yellowMat = makeMat('#FACC15', 0.55);
    const orangeMat = makeMat('#F97316', 0.55);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.6), yellowMat);
    body.position.y = 0.38;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), makeMat('#FDE047', 0.55));
    head.position.set(0, 0.7, 0.26);
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.22), orangeMat);
    bill.position.set(0, 0.64, 0.48);
    bodyGroup.add(body, head, bill);

    for (const side of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.16), orangeMat);
      leg.position.set(side, 0.11, 0);
      legs.push(leg);
      bodyGroup.add(leg);
    }
  } else {
    // Majestic Chestnut Horse
    const brownMat = makeMat('#92400E', 0.72);
    const maneMat = makeMat('#451A03', 0.85);
    const saddleMat = makeMat('#EF4444', 0.6);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.76, 1.56), brownMat);
    body.position.y = 1.12;
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.68), saddleMat);
    saddle.position.set(0, 1.44, 0);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, 0.44), brownMat);
    neck.position.set(0, 1.66, 0.72);
    neck.rotation.x = 0.25;
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.84, 0.18), maneMat);
    mane.position.set(0, 1.72, 0.5);
    mane.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.74), brownMat);
    head.position.set(0, 1.98, 1.04);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.18), maneMat);
    tail.position.set(0, 1.0, -0.84);
    tail.rotation.x = 0.28;
    bodyGroup.add(body, saddle, neck, mane, head, tail);

    for (const [lx, lz] of [[-0.28, 0.54], [0.28, 0.54], [-0.28, -0.54], [0.28, -0.54]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), makeMat('#78350F', 0.75));
      leg.position.set(lx, 0.39, lz);
      legs.push(leg);
      bodyGroup.add(leg);
    }
  }

  const labelText =
    animalId === 'chicken' ? 'Chicken' : animalId === 'cat' ? 'Cat' : animalId === 'duck' ? 'Duck' : 'Horse';
  const label = createNameplateSprite(labelText, '#A7F3D0', 'rgba(15, 23, 42, 0.86)', 1.5, {
    kind: 'animal',
    ownerId: `animal_${animalId}`,
    showRadius: 7.0,
  });
  label.position.set(0, animalId === 'horse' ? 2.68 : 1.45, 0);
  bodyGroup.add(label);

  setShadow(bodyGroup, true, true);
  return { root, legs, bodyGroup };
}
