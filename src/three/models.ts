import * as THREE from 'three';
import {
  getStarterHairColors,
  getStarterOutfitCombo,
  sanitizeStarterFields,
} from '../data/starterAvatar';
import {
  AnimalId,
  CarryItemId,
  EquippedLoadout,
  FamilyMemberId,
  NPCEntity,
  RANKS,
  StarterBodyStyle,
  UNTIL_META,
  VehicleId,
} from '../types/game';
import {
  createExpressiveFaceOverlayTexture,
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

/* ==================== SHARED CLASSIC ROBLOX HEAD & SOCKET ANCHOR SYSTEM ==================== */
export interface AvatarAnchors {
  headTopAnchor: THREE.Group;
  faceAnchor: THREE.Group;
  backAnchor: THREE.Group;
  feetAnchor: THREE.Group;
  leftFootAnchor: THREE.Group;
  rightFootAnchor: THREE.Group;
}

/**
 * Builds the iconic classic Roblox rounded-cylinder head (smoothly beveled top & bottom caps
 * with a clean vertical cylindrical face wall so face decals stay 100% symmetrical and crisp).
 */
export function createClassicRobloxHeadGeometry(
  radius = 0.34,
  height = 0.64,
  bevel = 0.105,
  radialSegments = 28,
): THREE.LatheGeometry {
  const halfH = height * 0.5;
  const rInner = Math.max(0.05, radius - bevel);
  const pts: THREE.Vector2[] = [];

  // Bottom center -> bottom flat ring
  pts.push(new THREE.Vector2(0.001, -halfH));
  pts.push(new THREE.Vector2(rInner, -halfH));

  // Bottom rounded bevel fillet
  const filletSteps = 6;
  for (let i = 1; i <= filletSteps; i++) {
    const a = -Math.PI * 0.5 + (i / filletSteps) * (Math.PI * 0.5);
    pts.push(new THREE.Vector2(rInner + Math.cos(a) * bevel, -halfH + bevel + Math.sin(a) * bevel));
  }

  // Straight vertical cylinder side wall -> top bevel start
  pts.push(new THREE.Vector2(radius, halfH - bevel));

  // Top rounded bevel fillet
  for (let i = 1; i <= filletSteps; i++) {
    const a = (i / filletSteps) * (Math.PI * 0.5);
    pts.push(new THREE.Vector2(rInner + Math.cos(a) * bevel, halfH - bevel + Math.sin(a) * bevel));
  }

  // Top flat cap -> top center
  pts.push(new THREE.Vector2(0.001, halfH));

  return new THREE.LatheGeometry(pts, radialSegments);
}

/**
 * Shared helper that mounts a flush curved classic Roblox face decal onto the front (+Z)
 * vertical cylindrical wall of a classic Roblox head with zero z-fighting or distortion.
 */
function createClassicFaceDecalMesh(
  radius: number,
  height: number,
  bevel: number,
  maxAnisotropy: number,
  faceId: string | null,
): THREE.Mesh {
  const tex = createExpressiveFaceOverlayTexture(maxAnisotropy, faceId);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.44,
    metalness: 0.02,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const decalH = Math.max(0.32, height - bevel * 1.42);
  const arc = 1.76; // ~101° symmetrical front face window centered cleanly at +Z (theta = 0)
  const geo = new THREE.CylinderGeometry(
    radius + 0.006,
    radius + 0.006,
    decalH,
    24,
    1,
    true,
    -arc * 0.5,
    arc,
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -0.02;
  mesh.renderOrder = 2;
  return mesh;
}

/* ==================== 3D KENZO CUSTOMIZABLE AVATAR MODEL ==================== */
export interface KenzoRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  anchors: AvatarAnchors;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  capeMesh: THREE.Mesh | null;
  propellerPivot: THREE.Group | null;
  crownSparkleGroup: THREE.Group | null;
  leftWingPivot: THREE.Group | null;
  rightWingPivot: THREE.Group | null;
  stepAuraOuter: THREE.Group | null;
  stepAuraInner: THREE.Group | null;
  ponytailPivot: THREE.Group | null;
  twinTailLeftPivot: THREE.Group | null;
  twinTailRightPivot: THREE.Group | null;
  horrorEyeMats: THREE.MeshStandardMaterial[];
  neonHairMats: THREE.MeshStandardMaterial[];
  haloGroup: THREE.Group | null;
  dragonOrbitGroup: THREE.Group | null;
  flameHairMeshes: THREE.Object3D[];
  totalHeight: number;
}

interface BodyProportions {
  legH: number;
  legW: number;
  hipSpread: number;
  torsoW: number;
  torsoH: number;
  torsoD: number;
  armW: number;
  armH: number;
  headR: number;
  headH: number;
  headBevel: number;
  headScaleX: number;
  headScaleY: number;
  headScaleZ: number;
  roundedTorso: boolean;
  heroicShoulders: boolean;
}

function getBodyProportions(
  bodyId: string | null,
  starterBody?: StarterBodyStyle,
): BodyProportions {
  if (bodyId === 'body_mini') {
    return {
      legH: 0.34,
      legW: 0.28,
      hipSpread: 0.16,
      torsoW: 0.64,
      torsoH: 0.52,
      torsoD: 0.38,
      armW: 0.21,
      armH: 0.44,
      headR: 0.36,
      headH: 0.66,
      headBevel: 0.11,
      headScaleX: 1.03,
      headScaleY: 0.98,
      headScaleZ: 1.0,
      roundedTorso: false,
      heroicShoulders: false,
    };
  }
  if (bodyId === 'body_slim') {
    return {
      legH: 0.78,
      legW: 0.24,
      hipSpread: 0.15,
      torsoW: 0.58,
      torsoH: 0.88,
      torsoD: 0.32,
      armW: 0.18,
      armH: 0.76,
      headR: 0.31,
      headH: 0.60,
      headBevel: 0.095,
      headScaleX: 0.98,
      headScaleY: 1.02,
      headScaleZ: 0.98,
      roundedTorso: false,
      heroicShoulders: false,
    };
  }
  if (bodyId === 'body_chubby') {
    return {
      legH: 0.46,
      legW: 0.39,
      hipSpread: 0.25,
      torsoW: 1.06,
      torsoH: 0.78,
      torsoD: 0.72,
      armW: 0.30,
      armH: 0.58,
      headR: 0.36,
      headH: 0.64,
      headBevel: 0.11,
      headScaleX: 1.05,
      headScaleY: 0.98,
      headScaleZ: 1.02,
      roundedTorso: true,
      heroicShoulders: false,
    };
  }
  if (bodyId === 'body_giant') {
    return {
      legH: 0.90,
      legW: 0.42,
      hipSpread: 0.26,
      torsoW: 1.08,
      torsoH: 1.04,
      torsoD: 0.54,
      armW: 0.34,
      armH: 0.90,
      headR: 0.38,
      headH: 0.70,
      headBevel: 0.115,
      headScaleX: 1.02,
      headScaleY: 1.02,
      headScaleZ: 1.0,
      roundedTorso: false,
      heroicShoulders: true,
    };
  }
  if (bodyId === 'body_aether_titan') {
    return {
      legH: 0.84,
      legW: 0.38,
      hipSpread: 0.24,
      torsoW: 1.02,
      torsoH: 0.98,
      torsoD: 0.50,
      armW: 0.30,
      armH: 0.86,
      headR: 0.36,
      headH: 0.68,
      headBevel: 0.11,
      headScaleX: 1.01,
      headScaleY: 1.02,
      headScaleZ: 1.0,
      roundedTorso: false,
      heroicShoulders: true,
    };
  }
  if (bodyId === 'body_astral_knight') {
    return {
      legH: 0.88,
      legW: 0.40,
      hipSpread: 0.25,
      torsoW: 1.06,
      torsoH: 1.02,
      torsoD: 0.52,
      armW: 0.32,
      armH: 0.88,
      headR: 0.37,
      headH: 0.68,
      headBevel: 0.11,
      headScaleX: 1.02,
      headScaleY: 1.02,
      headScaleZ: 1.0,
      roundedTorso: false,
      heroicShoulders: true,
    };
  }
  // Free Starter Pack body shapes when using default 'body_standard' (or null)
  if (starterBody === 'girl_standard') {
    return {
      legH: 0.58,
      legW: 0.28,
      hipSpread: 0.17,
      torsoW: 0.66,
      torsoH: 0.74,
      torsoD: 0.37,
      armW: 0.21,
      armH: 0.66,
      headR: 0.33,
      headH: 0.63,
      headBevel: 0.105,
      headScaleX: 0.99,
      headScaleY: 1.0,
      headScaleZ: 0.99,
      roundedTorso: false,
      heroicShoulders: false,
    };
  }
  if (starterBody === 'athletic') {
    return {
      legH: 0.66,
      legW: 0.33,
      hipSpread: 0.20,
      torsoW: 0.84,
      torsoH: 0.82,
      torsoD: 0.44,
      armW: 0.26,
      armH: 0.74,
      headR: 0.34,
      headH: 0.64,
      headBevel: 0.105,
      headScaleX: 1.0,
      headScaleY: 1.0,
      headScaleZ: 1.0,
      roundedTorso: false,
      heroicShoulders: true,
    };
  }
  if (starterBody === 'chibi') {
    return {
      legH: 0.40,
      legW: 0.29,
      hipSpread: 0.17,
      torsoW: 0.66,
      torsoH: 0.56,
      torsoD: 0.39,
      armW: 0.22,
      armH: 0.48,
      headR: 0.37,
      headH: 0.66,
      headBevel: 0.11,
      headScaleX: 1.03,
      headScaleY: 0.98,
      headScaleZ: 1.01,
      roundedTorso: false,
      heroicShoulders: false,
    };
  }
  // Standard Classic Roblox Hero (boy_standard Default)
  return {
    legH: 0.56,
    legW: 0.32,
    hipSpread: 0.19,
    torsoW: 0.76,
    torsoH: 0.76,
    torsoD: 0.42,
    armW: 0.25,
    armH: 0.68,
    headR: 0.34,
    headH: 0.64,
    headBevel: 0.105,
    headScaleX: 1.0,
    headScaleY: 1.0,
    headScaleZ: 1.0,
    roundedTorso: false,
    heroicShoulders: false,
  };
}

export function createKenzoModel(
  loadout: EquippedLoadout,
  heldItem: CarryItemId | null,
  maxAnisotropy: number,
  showNameplate = true,
  displayName = 'Explorer',
): KenzoRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const starter = sanitizeStarterFields(loadout);
  const starterOutfit = getStarterOutfitCombo(starter.starterOutfitCombo);
  const starterHairColors = getStarterHairColors(starter.starterHairColor);

  const bp = getBodyProportions(loadout.body, starter.starterBody);
  const shoeH = 0.18;
  const hipY = bp.legH + shoeH;
  const torsoCenterY = hipY + bp.torsoH * 0.5;
  const shoulderY = hipY + bp.torsoH - 0.08;
  const neckY = hipY + bp.torsoH;

  // Classic Roblox proportional head dimensions (strictly consistent across all faces & bodies)
  const hSx = bp.headScaleX;
  const hSy = bp.headScaleY;
  const hSz = bp.headScaleZ;
  const hw = bp.headR * hSx;
  const hh = bp.headH * 0.5 * hSy;
  const hd = bp.headR * hSz;
  const headCenterY = neckY + hh + 0.05;

  // Kid-friendly warm Roblox skin tones across all expressions (Cool Ninja keeps warm healthy skin)
  const skinHex =
    loadout.face === 'face_pretty'
      ? '#FFE4CC'
      : loadout.face === 'face_chibi'
        ? '#FFD5B8'
        : loadout.face === 'face_handsome'
          ? '#F4B886'
          : loadout.face === 'face_goofy'
            ? '#FFCB8E'
            : !loadout.face && starter.starterFace === 'sweet'
              ? '#FFE0C4'
              : '#FFCC99';
  const skinMat = makeMat(skinHex, 0.56, 0.02);
  const handSkinMat = makeMat(skinHex, 0.6, 0.02);

  /* ==================== INDEPENDENT PANTS, SHIRTS & SHOES MATERIALS ==================== */
  const activeOutfit = loadout.outfit ?? 'outfit_classic';
  const activePants = loadout.pants ?? 'pants_navy';
  const activeShoes = loadout.shoes ?? 'shoes_classic';

  const pantsColor =
    activePants === 'pants_cargo'
      ? '#A16207'
      : activePants === 'pants_denim'
        ? '#1D4ED8'
        : activePants === 'pants_cyber' || activePants === 'pants_hyperdrive_quantum'
          ? '#0F172A'
          : starterOutfit.pantsHex;
  const legMat = makeMat(
    pantsColor,
    activePants === 'pants_cyber' || activePants === 'pants_hyperdrive_quantum' ? 0.3 : 0.72,
    activePants === 'pants_hyperdrive_quantum' ? 0.62 : activePants === 'pants_cyber' ? 0.45 : 0.06,
  );

  const sleeveColor =
    activeOutfit === 'outfit_hoodie'
      ? '#DC2626'
      : activeOutfit === 'outfit_scout'
        ? '#3F6212'
        : activeOutfit === 'outfit_cyber'
          ? '#1E293B'
          : activeOutfit === 'outfit_champion'
            ? '#F59E0B'
            : activeOutfit === 'outfit_galactic_emperor'
              ? '#4C1D95'
              : starterOutfit.sleeveHex;
  const sleeveMat = makeMat(
    sleeveColor,
    activeOutfit === 'outfit_cyber' ||
      activeOutfit === 'outfit_champion' ||
      activeOutfit === 'outfit_galactic_emperor'
      ? 0.28
      : 0.62,
    activeOutfit === 'outfit_champion'
      ? 0.72
      : activeOutfit === 'outfit_galactic_emperor'
        ? 0.58
        : activeOutfit === 'outfit_cyber'
          ? 0.55
          : 0.05,
  );

  // Distinct 3D Shoe Sets — all anchored strictly flush at y = 0.000 via leftFootAnchor / rightFootAnchor
  const shoeColor =
    activeShoes === 'shoes_phoenix_jet'
      ? '#DC2626'
      : activeShoes === 'shoes_rocket'
        ? '#F8FAFC'
        : activeShoes === 'shoes_turbo'
          ? '#78350F'
          : activeShoes === 'shoes_sprint'
            ? '#2563EB'
            : '#EF4444';
  const shoeMat = makeMat(
    shoeColor,
    activeShoes === 'shoes_rocket' || activeShoes === 'shoes_phoenix_jet'
      ? 0.22
      : activeShoes === 'shoes_turbo'
        ? 0.74
        : 0.42,
    activeShoes === 'shoes_phoenix_jet' ? 0.62 : activeShoes === 'shoes_rocket' ? 0.52 : 0.1,
  );
  const soleColor =
    activeShoes === 'shoes_phoenix_jet'
      ? '#FACC15'
      : activeShoes === 'shoes_rocket'
        ? '#38BDF8'
        : activeShoes === 'shoes_turbo'
          ? '#292524'
          : '#FFFFFF';
  const soleMat = makeMat(
    soleColor,
    activeShoes === 'shoes_turbo' ? 0.85 : 0.3,
    activeShoes === 'shoes_phoenix_jet' ? 0.65 : activeShoes === 'shoes_rocket' ? 0.25 : 0.08,
    activeShoes === 'shoes_phoenix_jet'
      ? { emissive: '#F97316', emissiveIntensity: 0.85 }
      : activeShoes === 'shoes_rocket'
        ? { emissive: '#0EA5E9', emissiveIntensity: 0.78 }
        : undefined,
  );

  /* ==================== EXACT GROUND FEET ANCHOR ==================== */
  const feetAnchor = new THREE.Group();
  feetAnchor.name = 'feetAnchor';
  feetAnchor.position.set(0, 0, 0);
  root.add(feetAnchor);

  /* ==================== LEGS (4 PANTS STYLES) & EXACT FOOT ANCHOR SHOES ==================== */
  const buildLeg = (xOff: number, side: number): { pivot: THREE.Group; footAnchor: THREE.Group } => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, hipY, 0);

    if (activePants === 'pants_cargo') {
      // Adventure Cargo Shorts: khaki upper shorts (55%) + 3D side cargo pocket + exposed lower leg skin (45%)
      const shortH = bp.legH * 0.55;
      const skinLegH = bp.legH - shortH;
      const shortsMesh = new THREE.Mesh(
        new THREE.BoxGeometry(bp.legW + 0.03, shortH, bp.legW + 0.04),
        legMat,
      );
      shortsMesh.position.y = -shortH * 0.5;
      const pocketBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, shortH * 0.48, bp.legW * 0.54),
        makeMat('#854D0E', 0.78, 0.04),
      );
      pocketBox.position.set(side * (bp.legW * 0.5 + 0.025), -shortH * 0.56, 0.01);
      const pocketFlap = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.04, bp.legW * 0.56),
        makeMat('#CA8A04', 0.7, 0.06),
      );
      pocketFlap.position.set(side * (bp.legW * 0.5 + 0.028), -shortH * 0.34, 0.01);
      const lowerSkin = new THREE.Mesh(
        new THREE.BoxGeometry(bp.legW * 0.86, skinLegH, bp.legW * 0.88),
        skinMat,
      );
      lowerSkin.position.y = -shortH - skinLegH * 0.5;
      pivot.add(shortsMesh, pocketBox, pocketFlap, lowerSkin);
    } else {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(bp.legW, bp.legH, bp.legW + 0.02),
        legMat,
      );
      leg.position.y = -bp.legH * 0.5;
      pivot.add(leg);

      if (activePants === 'pants_denim') {
        // Denim Explorer Jeans: 3D folded light-blue lower cuffs + golden side seam accents
        const cuffH = Math.min(0.11, bp.legH * 0.2);
        const cuff = new THREE.Mesh(
          new THREE.BoxGeometry(bp.legW + 0.038, cuffH, bp.legW + 0.055),
          makeMat('#60A5FA', 0.74, 0.04),
        );
        cuff.position.y = -bp.legH + cuffH * 0.52;
        const sideStitch = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, bp.legH * 0.78, 0.035),
          makeMat('#F59E0B', 0.5, 0.2),
        );
        sideStitch.position.set(side * (bp.legW * 0.5 + 0.005), -bp.legH * 0.44, 0);
        pivot.add(cuff, sideStitch);
      } else if (activePants === 'pants_cyber') {
        // Cyber Neon Trousers: glowing neon cyan vertical side strips + metallic knee plate
        const neonStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, bp.legH * 0.86, 0.055),
          makeMat('#22D3EE', 0.16, 0.25, { emissive: '#06B6D4', emissiveIntensity: 1.05 }),
        );
        neonStrip.position.set(side * (bp.legW * 0.5 + 0.012), -bp.legH * 0.5, 0);
        const kneePad = new THREE.Mesh(
          new THREE.BoxGeometry(bp.legW * 0.72, 0.1, 0.045),
          makeMat('#334155', 0.3, 0.7),
        );
        kneePad.position.set(0, -bp.legH * 0.48, bp.legW * 0.5 + 0.02);
        pivot.add(neonStrip, kneePad);
      } else if (activePants === 'pants_hyperdrive_quantum') {
        // Mythical Hyperdrive Quantum Pants: dual magenta/cyan quantum energy rails + gold knee shields
        const qColor = side < 0 ? '#E879F9' : '#38BDF8';
        const qEmissive = side < 0 ? '#D946EF' : '#0EA5E9';
        const quantumRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, bp.legH * 0.9, 0.065),
          makeMat(qColor, 0.14, 0.3, { emissive: qEmissive, emissiveIntensity: 1.25 }),
        );
        quantumRail.position.set(side * (bp.legW * 0.5 + 0.015), -bp.legH * 0.5, 0);
        const goldKnee = new THREE.Mesh(
          new THREE.BoxGeometry(bp.legW * 0.82, 0.13, 0.06),
          makeMat('#FACC15', 0.2, 0.88, { emissive: '#B45309', emissiveIntensity: 0.2 }),
        );
        goldKnee.position.set(0, -bp.legH * 0.46, bp.legW * 0.5 + 0.025);
        const thighRing = new THREE.Mesh(
          new THREE.BoxGeometry(bp.legW + 0.04, 0.045, bp.legW + 0.05),
          makeMat('#FACC15', 0.22, 0.85),
        );
        thighRing.position.set(0, -bp.legH * 0.16, 0);
        pivot.add(quantumRail, goldKnee, thighRing);
      }
    }

    // Exact foot socket sitting directly at the ankle (bottom of sole lands flush at world y = 0.000)
    const footAnchor = new THREE.Group();
    footAnchor.name = side < 0 ? 'leftFootAnchor' : 'rightFootAnchor';
    footAnchor.position.set(0, -bp.legH, 0);
    pivot.add(footAnchor);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(bp.legW + 0.05, shoeH - 0.04, bp.legW + 0.15),
      shoeMat,
    );
    shoe.position.set(0, -(shoeH - 0.04) * 0.5 + 0.01, 0.05);

    const soleH = activeShoes === 'shoes_sprint' ? 0.068 : 0.055;
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(bp.legW + 0.065, soleH, bp.legW + 0.17),
      soleMat,
    );
    sole.position.set(0, -shoeH + soleH * 0.5, 0.05);
    footAnchor.add(shoe, sole);

    if (activeShoes === 'shoes_classic') {
      // Red Classic Sneakers: crisp white toe cap & tongue accent
      const toeCap = new THREE.Mesh(
        new THREE.BoxGeometry(bp.legW + 0.045, 0.055, 0.06),
        makeMat('#F8FAFC', 0.45, 0.05),
      );
      toeCap.position.set(0, -shoeH + 0.075, bp.legW * 0.5 + 0.105);
      footAnchor.add(toeCap);
    } else if (activeShoes === 'shoes_sprint') {
      // Sporty Runner Shoes: electric blue body + bright side speed stripes & sky heel cushion
      const stripe1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.042, bp.legW + 0.06),
        makeMat('#38BDF8', 0.25, 0.2, { emissive: '#0EA5E9', emissiveIntensity: 0.25 }),
      );
      stripe1.position.set(side * (bp.legW * 0.5 + 0.03), -shoeH * 0.36, 0.04);
      const stripe2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.03, bp.legW + 0.02),
        makeMat('#FACC15', 0.28, 0.35),
      );
      stripe2.position.set(side * (bp.legW * 0.5 + 0.032), -shoeH * 0.54, 0.05);
      footAnchor.add(stripe1, stripe2);
    } else if (activeShoes === 'shoes_turbo') {
      // Jungle Trekker Boots: high brown ankle cuff collar + golden lace bars across front instep
      const bootCuff = new THREE.Mesh(
        new THREE.BoxGeometry(bp.legW + 0.065, 0.08, bp.legW + 0.07),
        makeMat('#92400E', 0.78, 0.06),
      );
      bootCuff.position.set(0, 0.03, 0);
      const laceMat = makeMat('#FACC15', 0.35, 0.65);
      const lace1 = new THREE.Mesh(new THREE.BoxGeometry(bp.legW * 0.58, 0.024, 0.032), laceMat);
      lace1.position.set(0, -0.02, bp.legW * 0.5 + 0.055);
      const lace2 = new THREE.Mesh(new THREE.BoxGeometry(bp.legW * 0.54, 0.024, 0.032), laceMat);
      lace2.position.set(0, -0.065, bp.legW * 0.5 + 0.085);
      footAnchor.add(bootCuff, lace1, lace2);
    } else if (activeShoes === 'shoes_rocket') {
      // Rocket Hover Boots: futuristic white-gold collar & side trim + glowing blue heel thrusters
      const goldTrim = new THREE.Mesh(
        new THREE.BoxGeometry(bp.legW + 0.07, 0.055, bp.legW + 0.09),
        makeMat('#FACC15', 0.2, 0.85),
      );
      goldTrim.position.set(0, 0.015, 0.01);
      const thrusterHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.072, 0.09, 10),
        makeMat('#F59E0B', 0.22, 0.82),
      );
      thrusterHousing.position.set(0, -shoeH * 0.42, -(bp.legW * 0.5 + 0.045));
      thrusterHousing.rotation.x = Math.PI * 0.42;
      const thrusterFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.058, 0.12, 10),
        makeMat('#38BDF8', 0.14, 0.1, { emissive: '#0EA5E9', emissiveIntensity: 1.25 }),
      );
      thrusterFlame.position.set(0, -shoeH * 0.5, -(bp.legW * 0.5 + 0.11));
      thrusterFlame.rotation.x = -Math.PI * 0.58;
      footAnchor.add(goldTrim, thrusterHousing, thrusterFlame);
    } else if (activeShoes === 'shoes_phoenix_jet') {
      // Mythical Phoenix Jet Boots: crimson-gold armored boots + golden ankle wings + plasma flame jets
      const phoenixGold = makeMat('#FACC15', 0.18, 0.9, { emissive: '#D97706', emissiveIntensity: 0.28 });
      const cuff = new THREE.Mesh(
        new THREE.BoxGeometry(bp.legW + 0.08, 0.075, bp.legW + 0.1),
        phoenixGold,
      );
      cuff.position.set(0, 0.02, 0.01);
      // Swept golden phoenix side wing-fin
      const wingFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.26), phoenixGold);
      wingFin.position.set(side * (bp.legW * 0.5 + 0.055), 0.02, -0.06);
      wingFin.rotation.set(0.38, side * 0.24, side * 0.28);
      const nozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 0.1, 10),
        makeMat('#F59E0B', 0.2, 0.85),
      );
      nozzle.position.set(0, -shoeH * 0.38, -(bp.legW * 0.5 + 0.055));
      nozzle.rotation.x = Math.PI * 0.42;
      const plasmaJet = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.22, 10),
        makeMat('#FDE047', 0.1, 0.1, { emissive: '#F97316', emissiveIntensity: 1.65 }),
      );
      plasmaJet.position.set(0, -shoeH * 0.48, -(bp.legW * 0.5 + 0.16));
      plasmaJet.rotation.x = -Math.PI * 0.58;
      footAnchor.add(cuff, wingFin, nozzle, plasmaJet);
    }

    return { pivot, footAnchor };
  };

  const leftLegBuilt = buildLeg(-bp.hipSpread, -1);
  const rightLegBuilt = buildLeg(bp.hipSpread, 1);
  const leftLegPivot = leftLegBuilt.pivot;
  const rightLegPivot = rightLegBuilt.pivot;
  const leftFootAnchor = leftLegBuilt.footAnchor;
  const rightFootAnchor = rightLegBuilt.footAnchor;
  bodyGroup.add(leftLegPivot, rightLegPivot);

  /* ==================== TORSO & 5 DISTINCT 3D SHIRTS ==================== */
  const cleanInitial = (displayName || 'K').trim().charAt(0).toUpperCase();
  const emblemChar = /[A-Z0-9]/.test(cleanInitial) ? cleanInitial : 'K';
  const torsoFrontTex = createKenzoTorsoTexture(maxAnisotropy, activeOutfit, {
    shirtHex: starterOutfit.shirtHex,
    collarHex: starterOutfit.collarHex,
    stripeHex: starterOutfit.stripeHex,
    emblemTextColor: starterOutfit.emblemTextColor,
    emblemChar,
  });
  const torsoBaseColor =
    activeOutfit === 'outfit_hoodie'
      ? '#DC2626'
      : activeOutfit === 'outfit_scout'
        ? '#3F6212'
        : activeOutfit === 'outfit_cyber'
          ? '#0F172A'
          : activeOutfit === 'outfit_champion'
            ? '#F59E0B'
            : activeOutfit === 'outfit_galactic_emperor'
              ? '#4C1D95'
              : starterOutfit.shirtHex;
  const isMetallicOutfit =
    activeOutfit === 'outfit_cyber' ||
    activeOutfit === 'outfit_champion' ||
    activeOutfit === 'outfit_galactic_emperor';
  const torsoSideMat = makeMat(
    torsoBaseColor,
    isMetallicOutfit ? 0.26 : 0.62,
    activeOutfit === 'outfit_champion'
      ? 0.72
      : activeOutfit === 'outfit_galactic_emperor'
        ? 0.52
        : activeOutfit === 'outfit_cyber'
          ? 0.58
          : 0.05,
  );
  const torsoFrontMat = new THREE.MeshStandardMaterial({
    map: torsoFrontTex,
    roughness: isMetallicOutfit ? 0.28 : 0.58,
    metalness:
      activeOutfit === 'outfit_champion'
        ? 0.55
        : activeOutfit === 'outfit_galactic_emperor'
          ? 0.48
          : activeOutfit === 'outfit_cyber'
            ? 0.45
            : 0.05,
  });

  const roundedTorsoHalfD = 0.54 * (bp.torsoD / 0.94);
  const frontSurfaceZ = bp.roundedTorso ? roundedTorsoHalfD + 0.01 : bp.torsoD * 0.5;

  if (bp.roundedTorso) {
    // Plump rounded Roblox-friendly torso for Chubby body
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.54, 20, 16), torsoSideMat);
    belly.scale.set(bp.torsoW / 1.02, bp.torsoH / 0.94, bp.torsoD / 0.94);
    belly.position.y = torsoCenterY;
    const emblemPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.52), torsoFrontMat);
    emblemPlate.position.set(0, torsoCenterY + 0.02, roundedTorsoHalfD + 0.012);
    bodyGroup.add(belly, emblemPlate);
  } else {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(bp.torsoW, bp.torsoH, bp.torsoD), [
      torsoSideMat,
      torsoSideMat,
      torsoSideMat,
      torsoSideMat,
      torsoFrontMat, // +Z front
      torsoSideMat,
    ]);
    torso.position.y = torsoCenterY;
    bodyGroup.add(torso);
  }

  /* ==================== EXACT BACK ANCHOR (FLUSH ON TORSO BACK SURFACE) ==================== */
  const backSurfaceZ = bp.roundedTorso ? -(roundedTorsoHalfD - 0.02) : -(bp.torsoD * 0.5);
  const backAnchor = new THREE.Group();
  backAnchor.name = 'backAnchor';
  backAnchor.position.set(0, torsoCenterY, backSurfaceZ);
  bodyGroup.add(backAnchor);

  // Distinct 3D Outfit Details visible from front, sides & back
  if (activeOutfit === 'outfit_hoodie') {
    // 3D folded red hoodie collar & resting back hood + raised white front drawstring cords
    const hoodCollar = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW * 0.72, 0.11, bp.torsoD + 0.07),
      makeMat('#B91C1C', 0.68, 0.04),
    );
    hoodCollar.position.set(0, hipY + bp.torsoH - 0.02, -0.02);
    const backHood = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW * 0.64, 0.24, 0.16),
      makeMat('#DC2626', 0.66, 0.04),
    );
    backHood.position.set(0, bp.torsoH * 0.34, -0.06);
    backAnchor.add(backHood);
    const cordMat = makeMat('#F8FAFC', 0.5, 0.05);
    for (const sx of [-0.11, 0.11]) {
      const cord = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.24, 0.03), cordMat);
      cord.position.set(sx, hipY + bp.torsoH - 0.18, frontSurfaceZ + 0.015);
      bodyGroup.add(cord);
    }
    bodyGroup.add(hoodCollar);
  } else if (activeOutfit === 'outfit_scout') {
    // 3D leather adventure belt + gold buckle + shoulder lapel straps
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW + 0.05, 0.1, bp.torsoD + 0.05),
      makeMat('#78350F', 0.74, 0.08),
    );
    belt.position.set(0, hipY + 0.08, 0);
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.11, 0.06),
      makeMat('#FACC15', 0.26, 0.78),
    );
    buckle.position.set(0, hipY + 0.08, frontSurfaceZ + 0.025);
    for (const side of [-1, 1]) {
      const epaulette = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.05, bp.torsoD + 0.04),
        makeMat('#A16207', 0.7, 0.1),
      );
      epaulette.position.set(side * (bp.torsoW * 0.38), hipY + bp.torsoH + 0.015, 0);
      bodyGroup.add(epaulette);
    }
    bodyGroup.add(belt, buckle);
  } else if (activeOutfit === 'outfit_cyber') {
    // 3D glowing neon cyan reactor core + armored dark-navy/cyan shoulder ridges + back power spine
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      makeMat('#22D3EE', 0.12, 0.2, { emissive: '#06B6D4', emissiveIntensity: 1.15 }),
    );
    core.scale.set(1, 1.15, 0.45);
    core.position.set(0, torsoCenterY + 0.02, frontSurfaceZ + 0.02);
    for (const side of [-1, 1]) {
      const shoulderBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.075, bp.torsoD + 0.06),
        makeMat('#22D3EE', 0.18, 0.35, { emissive: '#06B6D4', emissiveIntensity: 0.75 }),
      );
      shoulderBar.position.set(side * (bp.torsoW * 0.42), hipY + bp.torsoH + 0.02, 0);
      bodyGroup.add(shoulderBar);
    }
    const backSpine = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, bp.torsoH * 0.65, 0.05),
      makeMat('#22D3EE', 0.18, 0.3, { emissive: '#06B6D4', emissiveIntensity: 0.9 }),
    );
    backSpine.position.set(0, 0.02, -0.02);
    backAnchor.add(backSpine);
    bodyGroup.add(core);
  } else if (activeOutfit === 'outfit_champion') {
    // 3D golden champion suit lapels, waist belt & glowing 3D star chest badge
    const goldBelt = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW + 0.05, 0.1, bp.torsoD + 0.05),
      makeMat('#92400E', 0.38, 0.55),
    );
    goldBelt.position.set(0, hipY + 0.08, 0);
    const goldBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.11, 0.06),
      makeMat('#FEF08A', 0.18, 0.88, { emissive: '#F59E0B', emissiveIntensity: 0.35 }),
    );
    goldBuckle.position.set(0, hipY + 0.08, frontSurfaceZ + 0.025);
    const starBadge = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      makeMat('#FEF08A', 0.15, 0.9, { emissive: '#FACC15', emissiveIntensity: 0.65 }),
    );
    starBadge.scale.set(1.1, 1.1, 0.35);
    starBadge.position.set(0, torsoCenterY - 0.05, frontSurfaceZ + 0.022);
    for (const side of [-1, 1]) {
      const collarLapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.07, bp.torsoD + 0.05),
        makeMat('#1E293B', 0.4, 0.3),
      );
      collarLapel.position.set(side * (bp.torsoW * 0.34), hipY + bp.torsoH + 0.015, 0);
      bodyGroup.add(collarLapel);
    }
    bodyGroup.add(goldBelt, goldBuckle, starBadge);
  } else if (activeOutfit === 'outfit_galactic_emperor') {
    // Mythical Galactic Emperor Coat: high royal gold-trimmed collar, glowing star chest orb, gold pauldrons & flowing coat tail
    const empGold = makeMat('#FACC15', 0.16, 0.92, { emissive: '#D97706', emissiveIntensity: 0.25 });
    const empVelvet = makeMat('#3B0764', 0.42, 0.28);
    const highCollarBack = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW * 0.92, 0.24, 0.1),
      empVelvet,
    );
    highCollarBack.position.set(0, hipY + bp.torsoH + 0.08, -(bp.torsoD * 0.5 + 0.01));
    const highCollarRim = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW * 0.96, 0.05, 0.12),
      empGold,
    );
    highCollarRim.position.set(0, hipY + bp.torsoH + 0.2, -(bp.torsoD * 0.5 + 0.01));
    const starCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      makeMat('#38BDF8', 0.1, 0.2, { emissive: '#38BDF8', emissiveIntensity: 1.4 }),
    );
    starCore.scale.set(1.0, 1.0, 0.42);
    starCore.position.set(0, torsoCenterY + 0.04, frontSurfaceZ + 0.025);
    const empBelt = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW + 0.06, 0.11, bp.torsoD + 0.06),
      empGold,
    );
    empBelt.position.set(0, hipY + 0.07, 0);
    for (const side of [-1, 1]) {
      const empShoulder = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.12, bp.torsoD + 0.09),
        empGold,
      );
      empShoulder.position.set(side * (bp.torsoW * 0.48), hipY + bp.torsoH + 0.03, 0);
      bodyGroup.add(empShoulder);
    }
    // Flowing royal split coat-tail anchored flush on backAnchor
    const coatTail = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW * 0.88, bp.legH * 0.72, 0.06),
      empVelvet,
    );
    coatTail.position.set(0, -bp.torsoH * 0.5 - bp.legH * 0.26, -0.05);
    coatTail.rotation.x = 0.16;
    const coatTailGold = new THREE.Mesh(
      new THREE.BoxGeometry(bp.torsoW * 0.92, 0.07, 0.07),
      empGold,
    );
    coatTailGold.position.set(0, -bp.torsoH * 0.5 - bp.legH * 0.6, -0.1);
    backAnchor.add(coatTail, coatTailGold);
    bodyGroup.add(highCollarBack, highCollarRim, starCore, empBelt);
  }

  // Heroic shoulder pauldrons for Giant Hero, Aether Winged Titan, and Sovereign Astral Knight
  if (bp.heroicShoulders) {
    const isAetherTitan = loadout.body === 'body_aether_titan';
    const isAstralKnight = loadout.body === 'body_astral_knight';
    const pauldronMat = makeMat(
      isAstralKnight
        ? '#FACC15'
        : isAetherTitan
          ? '#38BDF8'
          : activeOutfit === 'outfit_cyber'
            ? '#22D3EE'
            : activeOutfit === 'outfit_champion'
              ? '#FEF08A'
              : sleeveColor,
      isAstralKnight || isAetherTitan ? 0.18 : 0.32,
      isAstralKnight ? 0.9 : isAetherTitan ? 0.65 : 0.45,
      isAetherTitan
        ? { emissive: '#0EA5E9', emissiveIntensity: 0.45 }
        : isAstralKnight
          ? { emissive: '#D97706', emissiveIntensity: 0.32 }
          : undefined,
    );
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, bp.torsoD * 0.96), pauldronMat);
      pad.position.set(side * (bp.torsoW * 0.52), shoulderY + 0.06, 0);
      bodyGroup.add(pad);

      if (isAetherTitan) {
        // Glowing sky-aether shoulder wing-fins
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.09, 0.06),
          makeMat('#E0F2FE', 0.12, 0.3, { emissive: '#38BDF8', emissiveIntensity: 1.25 }),
        );
        fin.position.set(side * (bp.torsoW * 0.58 + 0.12), shoulderY + 0.22, -0.04);
        fin.rotation.z = side * 0.52;
        bodyGroup.add(fin);
      } else if (isAstralKnight) {
        // Sovereign golden horned pauldrons + glowing astral star gem
        const horn = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.28, 4),
          makeMat('#FEF08A', 0.15, 0.92, { emissive: '#F59E0B', emissiveIntensity: 0.45 }),
        );
        horn.position.set(side * (bp.torsoW * 0.58), shoulderY + 0.25, 0);
        horn.rotation.z = -side * 0.45;
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.08, 0),
          makeMat('#818CF8', 0.1, 0.2, { emissive: '#6366F1', emissiveIntensity: 1.3 }),
        );
        gem.position.set(side * (bp.torsoW * 0.54), shoulderY + 0.08, bp.torsoD * 0.52);
        bodyGroup.add(horn, gem);
      }
    }
  }

  const capeMesh: THREE.Mesh | null = null;

  /* ==================== BACKPACKS (FLUSH ON backAnchor — ZERO AIR GAP) ==================== */
  if (loadout.accessory === 'acc_mini_backpack') {
    const bpGroup = new THREE.Group();
    // Depth = 0.22 -> center at z = -0.09 gives 0.02 snug contact into the shirt back!
    bpGroup.position.set(0, 0.02, -0.09);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.22), makeMat('#2563EB', 0.65, 0.05));
    const topFlap = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.12, 0.23),
      makeMat('#1D4ED8', 0.6),
    );
    topFlap.position.set(0, 0.22, -0.01);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.20, 0.08), makeMat('#FACC15', 0.55));
    pocket.position.set(0, -0.08, -0.13);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 0.04), makeMat('#F8FAFC', 0.3, 0.5));
    buckle.position.set(0, 0.05, -0.14);
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.20, 8), makeMat('#38BDF8', 0.3, 0.1));
    bottle.position.set(0.26, -0.06, 0);
    bpGroup.add(bag, topFlap, pocket, buckle, bottle);
    backAnchor.add(bpGroup);
  } else if (loadout.accessory === 'acc_pack') {
    const packGroup = new THREE.Group();
    // Depth = 0.26 -> center at z = -0.11 gives 0.02 snug contact into torso back!
    packGroup.position.set(0, 0.02, -0.11);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.60, 0.26), makeMat('#B45309', 0.75, 0.08));
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.24, 0.09), makeMat('#D97706', 0.7));
    pocket.position.set(0, -0.1, -0.15);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6), makeMat('#CBD5E1', 0.3, 0.8));
    antenna.position.set(0.19, 0.44, 0.01);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      makeMat('#38BDF8', 0.2, 0.1, { emissive: '#38BDF8', emissiveIntensity: 0.9 }),
    );
    beacon.position.set(0.19, 0.62, 0.01);
    packGroup.add(pack, pocket, antenna, beacon);
    backAnchor.add(packGroup);
  }

  /* ==================== CYBER HERO WINGS (FLUSH ON backAnchor) ==================== */
  let leftWingPivot: THREE.Group | null = null;
  let rightWingPivot: THREE.Group | null = null;
  if (loadout.backVfx === 'vfx_cyber_wings') {
    const strutMat = makeMat('#E2E8F0', 0.22, 0.88);
    const goldTrimMat = makeMat('#FACC15', 0.2, 0.9);
    const featherMat = makeMat('#38BDF8', 0.15, 0.2, {
      emissive: '#0EA5E9',
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.84,
    });
    const innerFeatherMat = makeMat('#A855F7', 0.15, 0.2, {
      emissive: '#A855F7',
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.78,
    });

    // Harness plate pressed tightly onto the back surface (z = -0.02)
    const harnessPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.07), strutMat);
    harnessPlate.position.set(0, 0.12, -0.02);
    const harnessCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldTrimMat);
    harnessCore.position.set(0, 0.12, -0.06);
    backAnchor.add(harnessPlate, harnessCore);

    const buildCyberWing = (side: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.13, 0.14, -0.04);

      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.06), strutMat);
      spar.position.set(side * 0.46, 0.22, -0.04);
      spar.rotation.z = side * 0.34;
      pivot.add(spar);

      const goldAccent = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.08), goldTrimMat);
      goldAccent.position.set(side * 0.42, 0.28, -0.04);
      goldAccent.rotation.z = side * 0.34;
      pivot.add(goldAccent);

      const f1 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.21, 0.04), featherMat);
      f1.position.set(side * 0.56, 0.12, -0.06);
      f1.rotation.z = side * 0.26;

      const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 0.04), innerFeatherMat);
      f2.position.set(side * 0.46, -0.09, -0.06);
      f2.rotation.z = side * 0.1;

      const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.15, 0.04), featherMat);
      f3.position.set(side * 0.33, -0.28, -0.06);
      f3.rotation.z = -side * 0.12;

      pivot.add(f1, f2, f3);
      return pivot;
    };

    leftWingPivot = buildCyberWing(-1);
    rightWingPivot = buildCyberWing(1);
    backAnchor.add(leftWingPivot, rightWingPivot);
  } else if (loadout.backVfx === 'vfx_archangel_wings') {
    // Mythical Archangel Mech Wings: 6-feather radiant golden & celestial white-cyan mechanical wings
    const goldFrameMat = makeMat('#FACC15', 0.16, 0.92, {
      emissive: '#D97706',
      emissiveIntensity: 0.35,
    });
    const divineFeatherMat = makeMat('#FEF9C3', 0.12, 0.2, {
      emissive: '#FDE047',
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.92,
    });
    const skyEnergyMat = makeMat('#E0F2FE', 0.1, 0.2, {
      emissive: '#38BDF8',
      emissiveIntensity: 1.25,
      transparent: true,
      opacity: 0.88,
    });

    const corePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.08), goldFrameMat);
    corePlate.position.set(0, 0.14, -0.02);
    const coreDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), skyEnergyMat);
    coreDiamond.position.set(0, 0.14, -0.08);
    backAnchor.add(corePlate, coreDiamond);

    const buildArchangelWing = (side: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.14, 0.16, -0.04);

      const mainSpar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 0.07), goldFrameMat);
      mainSpar.position.set(side * 0.58, 0.34, -0.04);
      mainSpar.rotation.z = side * 0.42;
      pivot.add(mainSpar);

      // 6 layered sweeping mechanical archangel blades
      const bladeSpecs: Array<[number, number, number, number, number, boolean]> = [
        [1.36, 0.19, 0.72, 0.42, 0.36, false],
        [1.24, 0.18, 0.68, 0.22, 0.24, true],
        [1.08, 0.17, 0.60, 0.02, 0.12, false],
        [0.90, 0.15, 0.50, -0.17, -0.02, true],
        [0.72, 0.14, 0.40, -0.34, -0.16, false],
        [0.54, 0.12, 0.30, -0.49, -0.28, true],
      ];
      for (const [len, h, xPos, yPos, rotZ, isSky] of bladeSpecs) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(len, h, 0.04),
          isSky ? skyEnergyMat : divineFeatherMat,
        );
        blade.position.set(side * xPos, yPos, -0.06);
        blade.rotation.z = side * rotZ;
        pivot.add(blade);
      }
      return pivot;
    };

    leftWingPivot = buildArchangelWing(-1);
    rightWingPivot = buildArchangelWing(1);
    backAnchor.add(leftWingPivot, rightWingPivot);
  }

  /* ==================== ARMS (SLEEVE LENGTH & CUFFS MATCH EACH SHIRT) ==================== */
  const shoulderX = bp.torsoW * 0.5 + bp.armW * 0.55;
  const isLongSleeve =
    activeOutfit === 'outfit_hoodie' ||
    activeOutfit === 'outfit_cyber' ||
    activeOutfit === 'outfit_champion' ||
    activeOutfit === 'outfit_galactic_emperor';
  const sleeveH = bp.armH * (isLongSleeve ? 0.78 : 0.44);
  const forearmH = bp.armH - sleeveH;

  const buildArm = (xOff: number, side: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, shoulderY, 0);
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(bp.armW + 0.025, sleeveH, bp.armW + 0.032),
      sleeveMat,
    );
    sleeve.position.y = -sleeveH * 0.5;
    const hand = new THREE.Mesh(
      new THREE.BoxGeometry(bp.armW, forearmH, bp.armW),
      handSkinMat,
    );
    hand.position.y = -sleeveH - forearmH * 0.5;
    pivot.add(sleeve, hand);

    if (activeOutfit === 'outfit_hoodie') {
      const cuff = new THREE.Mesh(
        new THREE.BoxGeometry(bp.armW + 0.036, 0.065, bp.armW + 0.042),
        makeMat('#F8FAFC', 0.6, 0.05),
      );
      cuff.position.y = -sleeveH + 0.03;
      pivot.add(cuff);
    } else if (activeOutfit === 'outfit_cyber') {
      const neonBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, sleeveH * 0.78, 0.055),
        makeMat('#22D3EE', 0.18, 0.25, { emissive: '#06B6D4', emissiveIntensity: 0.95 }),
      );
      neonBand.position.set(side * (bp.armW * 0.5 + 0.015), -sleeveH * 0.5, 0);
      pivot.add(neonBand);
    } else if (activeOutfit === 'outfit_champion' || activeOutfit === 'outfit_galactic_emperor') {
      const cuff = new THREE.Mesh(
        new THREE.BoxGeometry(bp.armW + 0.038, 0.07, bp.armW + 0.044),
        makeMat('#FEF08A', 0.2, 0.85),
      );
      cuff.position.y = -sleeveH + 0.03;
      pivot.add(cuff);
    }

    return pivot;
  };
  const leftArmPivot = buildArm(-shoulderX, -1);
  const rightArmPivot = buildArm(shoulderX, 1);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Held world item in right hand (or Golden Hero Blade when empty-handed)
  if (heldItem) {
    const itemMesh = createCarryItemMesh(heldItem);
    itemMesh.position.set(0.02, -bp.armH + 0.06, 0.26);
    itemMesh.scale.setScalar(1.05);
    rightArmPivot.add(itemMesh);
    rightArmPivot.rotation.x = -0.55;
  } else if (loadout.accessory === 'sword') {
    const sword = new THREE.Group();
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.07), makeMat('#78350F', 0.8));
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.1), makeMat('#F59E0B', 0.25, 0.8));
    guard.position.y = 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.05), makeMat('#FACC15', 0.2, 0.85));
    blade.position.y = 0.54;
    sword.add(hilt, guard, blade);
    sword.position.set(0, -bp.armH + 0.04, 0.18);
    sword.rotation.x = 0.85;
    rightArmPivot.add(sword);
  }

  /* ==================== CLASSIC ROBLOX ROUNDED-CYLINDER HEAD & EXACT FACE/HEAD SOCKETS ==================== */
  const headGroup = new THREE.Group();
  headGroup.position.set(0, headCenterY, 0);
  bodyGroup.add(headGroup);

  // Classic Roblox neck stud cylinder connecting torso & head cleanly
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 14), skinMat);
  neck.position.y = -hh - 0.02;
  headGroup.add(neck);

  // Iconic Classic Roblox Rounded-Cylinder Head (LatheGeometry with smooth top/bottom bevels)
  const headMesh = new THREE.Mesh(
    createClassicRobloxHeadGeometry(bp.headR, bp.headH, bp.headBevel, 28),
    skinMat,
  );
  headMesh.scale.set(hSx, hSy, hSz);
  headGroup.add(headMesh);

  // Flush curved classic Roblox face decal (zero z-fighting, 100% symmetrical, crisp from every angle)
  const resolvedFaceId: string | null =
    loadout.face ??
    (starter.starterFace === 'happy' ? null : `starter_${starter.starterFace}`);
  const facePatch = createClassicFaceDecalMesh(
    bp.headR,
    bp.headH,
    bp.headBevel,
    maxAnisotropy,
    resolvedFaceId,
  );
  facePatch.scale.set(hSx, hSy, hSz);
  headGroup.add(facePatch);

  // Exact Face Anchor flush on the front surface (+Z) of the head at eye level
  const faceAnchor = new THREE.Group();
  faceAnchor.name = 'faceAnchor';
  faceAnchor.position.set(0, 0.0, hd);
  headGroup.add(faceAnchor);

  // Kid-friendly Cool Ninja Face 3D headband wrap & glowing focused hero eye accents
  const horrorEyeMats: THREE.MeshStandardMaterial[] = [];
  if (loadout.face === 'face_horror') {
    const bandMat = makeMat('#1D4ED8', 0.48, 0.08);
    const headBand = new THREE.Mesh(
      new THREE.CylinderGeometry(bp.headR + 0.014, bp.headR + 0.014, 0.095, 24, 1, true),
      bandMat,
    );
    headBand.scale.set(hSx, hSy, hSz);
    headBand.position.y = hh * 0.42;
    headGroup.add(headBand);

    // Cute ninja headband ties fluttering cleanly at the back of the head
    for (const side of [-1, 1]) {
      const tieTail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.03), bandMat);
      tieTail.position.set(side * 0.07, hh * 0.22, -(hd + 0.06));
      tieTail.rotation.set(0.32, 0, side * 0.28);
      headGroup.add(tieTail);
    }

    // Subtle glowing cyan ninja eye highlights flush on faceAnchor
    for (const side of [-1, 1]) {
      const glowMat = makeMat('#38BDF8', 0.1, 0.1, {
        emissive: '#38BDF8',
        emissiveIntensity: 1.5,
      });
      horrorEyeMats.push(glowMat);
      const glint = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.014), glowMat);
      glint.position.set(side * hw * 0.34, 0.005, 0.006);
      faceAnchor.add(glint);
    }
  } else if (loadout.face === 'face_celestial_visor') {
    // Mythical Celestial Cyber Visor: gleaming gold wrap-around holo-frame + glowing celestial lens + brow star crest
    const cGoldMat = makeMat('#FACC15', 0.16, 0.92, { emissive: '#D97706', emissiveIntensity: 0.32 });
    const cGlassMat = makeMat('#38BDF8', 0.08, 0.2, {
      emissive: '#0EA5E9',
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.86,
    });
    horrorEyeMats.push(cGlassMat);

    const visorWrap = new THREE.Group();
    visorWrap.position.set(0, 0.015, 0);
    const goldBand = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2.22, 0.20, hd * 2.12),
      cGoldMat,
    );
    goldBand.position.set(0, 0, -hd);
    const holoLens = new THREE.Mesh(new THREE.BoxGeometry(hw * 2.02, 0.16, 0.075), cGlassMat);
    holoLens.position.set(0, 0, 0.025);
    const crestGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      makeMat('#FEF08A', 0.1, 0.3, { emissive: '#FACC15', emissiveIntensity: 1.4 }),
    );
    crestGem.position.set(0, 0.14, 0.035);
    for (const side of [-1, 1]) {
      const earWing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.24), cGoldMat);
      earWing.position.set(side * (hw + 0.08), 0.04, -hd * 0.45);
      earWing.rotation.x = 0.35;
      visorWrap.add(earWing);
    }
    visorWrap.add(goldBand, holoLens, crestGem);
    faceAnchor.add(visorWrap);
  } else if (loadout.face === 'face_dragon_mask') {
    // Mythical Golden Mecha Dragon Mask: sculpted gold mecha jaw/brow armor, blazing ruby eyes & swept dragon horns
    const dGoldMat = makeMat('#F59E0B', 0.16, 0.92, { emissive: '#B45309', emissiveIntensity: 0.26 });
    const dLightGoldMat = makeMat('#FDE047', 0.14, 0.94, { emissive: '#D97706', emissiveIntensity: 0.32 });
    const dEyeMat = makeMat('#EF4444', 0.1, 0.2, { emissive: '#EF4444', emissiveIntensity: 1.75 });
    horrorEyeMats.push(dEyeMat);

    const maskGroup = new THREE.Group();
    // Main sculpted mecha front armor plate snug on faceAnchor
    const browPlate = new THREE.Mesh(new THREE.BoxGeometry(hw * 2.16, 0.15, 0.10), dGoldMat);
    browPlate.position.set(0, 0.12, 0.025);
    const snoutPlate = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.45, 0.19, 0.16), dGoldMat);
    snoutPlate.position.set(0, -0.10, 0.06);
    const crestSpike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 4), dLightGoldMat);
    crestSpike.position.set(0, 0.24, 0.05);
    crestSpike.rotation.x = 0.28;
    maskGroup.add(browPlate, snoutPlate, crestSpike);

    for (const side of [-1, 1]) {
      // Cheek armor fins
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.16), dGoldMat);
      cheek.position.set(side * (hw * 0.88), -0.04, 0.02);
      cheek.rotation.z = side * 0.16;
      // Glowing mecha dragon eyes
      const dEye = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.04), dEyeMat);
      dEye.position.set(side * hw * 0.42, 0.02, 0.055);
      dEye.rotation.z = -side * 0.2;
      // Swept golden dragon horns
      const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.38, 5), dLightGoldMat);
      hornBase.position.set(side * (hw * 0.84), 0.28, -0.06);
      hornBase.rotation.set(-0.48, 0, -side * 0.56);
      maskGroup.add(cheek, dEye, hornBase);
    }
    faceAnchor.add(maskGroup);
  }

  /* ==================== LAYERED BLOCKY / VOXEL ROBLOX HAIRSTYLES (KID-FRIENDLY & NEAT) ==================== */
  const hasHat = Boolean(loadout.hat);
  let ponytailPivot: THREE.Group | null = null;
  let twinTailLeftPivot: THREE.Group | null = null;
  let twinTailRightPivot: THREE.Group | null = null;
  const neonHairMats: THREE.MeshStandardMaterial[] = [];
  const flameHairMeshes: THREE.Object3D[] = [];

  // Shared classic Roblox layered voxel hair base:
  // Covers top crown, upper temples/sides, back of head, and forehead top hairline cleanly —
  // ZERO cheek slivers, ZERO weird horns, and 100% open symmetrical face!
  const addLayeredBlockyHairBase = (
    mat: THREE.MeshStandardMaterial,
    options?: {
      skipUpperTop?: boolean;
      backDepth?: number;
      sideDrop?: number;
    },
  ) => {
    const backD = options?.backDepth ?? 0.15;
    const sideDrop = options?.sideDrop ?? hh * 1.06;

    // 1) Primary top crown slab — overlaps upper bevel slightly so there's ZERO gap
    const crownBase = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2.16, 0.13, hd * 2.16),
      mat,
    );
    crownBase.position.set(0, hh - 0.01, -0.015);
    headGroup.add(crownBase);

    // 2) Stepped upper Roblox hair layer (tucked neatly whenever a hat is worn!)
    if (!options?.skipUpperTop && !hasHat) {
      const crownTop = new THREE.Mesh(
        new THREE.BoxGeometry(hw * 1.88, 0.08, hd * 1.88),
        mat,
      );
      crownTop.position.set(0, hh + 0.085, -0.02);
      headGroup.add(crownTop);
    }

    // 3) Full neat blocky back wall covering -Z completely
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2.12, hh * 1.62, backD),
      mat,
    );
    backWall.position.set(0, 0.04, -(hd + backD * 0.25));
    headGroup.add(backWall);

    // 4) Left & Right upper side blocks (temples only — stops well behind eyes & cheeks!)
    for (const side of [-1, 1]) {
      const sideBlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, sideDrop, hd * 1.32),
        mat,
      );
      sideBlock.position.set(side * (hw + 0.02), hh - sideDrop * 0.5 + 0.02, -hd * 0.3);
      headGroup.add(sideBlock);
    }
  };

  if (loadout.hair === 'hair_spiky') {
    // Classic Roblox Layered Spiky Hair (blocky stepped voxel tufts — NO weird unicorn cone!)
    const spikeMat = makeMat('#241C1A', 0.58, 0.06);
    const spikeAccentMat = makeMat('#322623', 0.55, 0.06);
    addLayeredBlockyHairBase(spikeMat, { skipUpperTop: true });

    // Crisp side-parted Roblox forehead bangs (sits neatly high on forehead above brows)
    const bangLeft = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.92, 0.09, 0.11), spikeMat);
    bangLeft.position.set(-hw * 0.42, hh - 0.06, hd + 0.01);
    bangLeft.rotation.z = 0.08;
    const bangRight = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.72, 0.075, 0.10), spikeAccentMat);
    bangRight.position.set(hw * 0.52, hh - 0.05, hd + 0.005);
    bangRight.rotation.z = -0.1;
    headGroup.add(bangLeft, bangRight);

    // Layered Roblox blocky tufts on crown & back (cleanly lowered when wearing a hat)
    const topBlocks: Array<[number, number, number, number, number, number, number, number]> = hasHat
      ? [
          [-hw * 0.72, hh - 0.01, -0.22, 0.2, 0.11, 0.24, -0.2, 0.2],
          [hw * 0.72, hh - 0.01, -0.22, 0.2, 0.11, 0.24, -0.2, -0.2],
          [0, 0.08, -(hd + 0.12), 0.36, 0.18, 0.16, -0.35, 0],
        ]
      : [
          [-0.14, hh + 0.09, 0.06, 0.24, 0.14, 0.26, 0.14, 0.16],
          [0.14, hh + 0.11, 0.02, 0.22, 0.16, 0.26, 0.1, -0.18],
          [0, hh + 0.12, -0.14, 0.30, 0.16, 0.28, -0.16, 0.04],
          [-0.22, hh + 0.07, -0.16, 0.22, 0.14, 0.26, -0.14, 0.28],
          [0.22, hh + 0.07, -0.16, 0.22, 0.14, 0.26, -0.14, -0.28],
          [0, 0.10, -(hd + 0.11), 0.38, 0.18, 0.16, -0.32, 0],
        ];
    topBlocks.forEach(([x, y, z, w, h, d, rx, rz], idx) => {
      const tuft = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        idx % 2 === 0 ? spikeMat : spikeAccentMat,
      );
      tuft.position.set(x, y, z);
      tuft.rotation.set(rx, 0, rz);
      headGroup.add(tuft);
    });
  } else if (loadout.hair === 'hair_ponytail') {
    // Classic Roblox Blocky Long Ponytail
    const ponyMat = makeMat('#6D3B1A', 0.56, 0.05);
    const tieMat = makeMat('#FACC15', 0.28, 0.68);
    addLayeredBlockyHairBase(ponyMat, { sideDrop: hh * 1.24 });

    // Neat center-parted Roblox forehead fringe strictly on upper forehead
    for (const side of [-1, 1]) {
      const bang = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.86, 0.085, 0.10), ponyMat);
      bang.position.set(side * hw * 0.48, hh - 0.055, hd + 0.008);
      bang.rotation.z = -side * 0.08;
      headGroup.add(bang);
    }

    // Golden blocky hair tie + swaying stacked-voxel Roblox ponytail in back (-Z)
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), tieMat);
    tie.position.set(0, hh * 0.34, -(hd + 0.12));
    headGroup.add(tie);

    ponytailPivot = new THREE.Group();
    ponytailPivot.position.set(0, hh * 0.34, -(hd + 0.15));
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.20), ponyMat);
    p1.position.set(0, -0.12, -0.08);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.26, 0.18), ponyMat);
    p2.position.set(0, -0.34, -0.12);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.14), ponyMat);
    p3.position.set(0, -0.54, -0.13);
    ponytailPivot.add(p1, p2, p3);
    headGroup.add(ponytailPivot);
  } else if (loadout.hair === 'hair_afro') {
    // Classic Roblox Layered Voxel Curly Afro (symmetrical blocky-stepped silhouette, 100% open face!)
    const afroMat = makeMat('#27272A', 0.88, 0.02);
    const afroHighlightMat = makeMat('#333338', 0.86, 0.02);
    addLayeredBlockyHairBase(afroMat, { skipUpperTop: true, backDepth: 0.24, sideDrop: hh * 1.18 });

    // Layered stepped voxel afro canopy (compresses crown slightly when wearing a hat so hats sit snugly!)
    const topBoost = hasHat ? 0.0 : 0.10;
    const mainCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2.52, 0.24 + topBoost, hd * 2.28),
      afroMat,
    );
    mainCanopy.position.set(0, hh + 0.08 + topBoost * 0.5, -hd * 0.16);
    headGroup.add(mainCanopy);

    if (!hasHat) {
      const upperStep = new THREE.Mesh(
        new THREE.BoxGeometry(hw * 2.1, 0.14, hd * 1.9),
        afroHighlightMat,
      );
      upperStep.position.set(0, hh + 0.29, -hd * 0.18);
      headGroup.add(upperStep);
    }

    // Symmetrical blocky side & back curly clusters (never intruding onto the front face!)
    const sideBackClusters: Array<[number, number, number, number, number, number]> = [
      [-hw * 1.24, hh * 0.52, -hd * 0.22, 0.22, 0.34, hd * 1.5],
      [hw * 1.24, hh * 0.52, -hd * 0.22, 0.22, 0.34, hd * 1.5],
      [0, hh * 0.28, -(hd + 0.18), hw * 2.38, hh * 1.52, 0.22],
      [-hw * 0.62, hh - 0.03, hd + 0.01, hw * 0.86, 0.10, 0.10],
      [hw * 0.62, hh - 0.03, hd + 0.01, hw * 0.86, 0.10, 0.10],
      [0, hh - 0.02, hd + 0.02, hw * 0.92, 0.09, 0.10],
    ];
    sideBackClusters.forEach(([x, y, z, w, h, d], idx) => {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        idx % 2 === 0 ? afroHighlightMat : afroMat,
      );
      block.position.set(x, y, z);
      headGroup.add(block);
    });
  } else if (loadout.hair === 'hair_twintails') {
    // Classic Roblox Blocky Cute Twin-Tails
    const pinkHairMat = makeMat('#EC4899', 0.52, 0.05);
    const pinkLightMat = makeMat('#F472B6', 0.5, 0.05);
    const ribbonMat = makeMat('#38BDF8', 0.32, 0.15);
    addLayeredBlockyHairBase(pinkHairMat, { sideDrop: hh * 1.16 });

    // Clean straight Roblox forehead fringe above brows
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.92, 0.09, 0.10), pinkLightMat);
    fringe.position.set(0, hh - 0.055, hd + 0.01);
    headGroup.add(fringe);

    const buildTwinTail = (side: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * (hw + 0.09), hh * 0.46, -0.08);

      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), ribbonMat);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.22), pinkHairMat);
      t1.position.set(side * 0.11, -0.14, -0.02);
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.24, 0.19), pinkLightMat);
      t2.position.set(side * 0.15, -0.36, -0.03);
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.20, 0.15), pinkHairMat);
      t3.position.set(side * 0.16, -0.54, -0.03);
      pivot.add(bow, t1, t2, t3);
      return pivot;
    };

    twinTailLeftPivot = buildTwinTail(-1);
    twinTailRightPivot = buildTwinTail(1);
    headGroup.add(twinTailLeftPivot, twinTailRightPivot);
  } else if (loadout.hair === 'hair_cyber_neon') {
    // Classic Roblox Futuristic Layered Blocky Cyber Neon Hair
    const cyanMat = makeMat('#22D3EE', 0.22, 0.35, { emissive: '#06B6D4', emissiveIntensity: 0.72 });
    const violetMat = makeMat('#A855F7', 0.22, 0.35, { emissive: '#9333EA', emissiveIntensity: 0.68 });
    const magentaMat = makeMat('#EC4899', 0.22, 0.35, { emissive: '#DB2777', emissiveIntensity: 0.68 });
    neonHairMats.push(cyanMat, violetMat, magentaMat);
    addLayeredBlockyHairBase(violetMat, { skipUpperTop: true });

    // Glowing cyan forehead visor-fringe block strictly above brows
    const neonFringe = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.94, 0.09, 0.11), cyanMat);
    neonFringe.position.set(0, hh - 0.055, hd + 0.012);
    headGroup.add(neonFringe);

    // Layered stepped neon voxel ridges (cleanly lowered if wearing a hat)
    if (!hasHat) {
      const ridge1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, hd * 1.95), cyanMat);
      ridge1.position.set(0, hh + 0.09, -0.02);
      const ridgeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, hd * 1.75), magentaMat);
      ridgeL.position.set(-0.22, hh + 0.075, -0.04);
      const ridgeR = ridgeL.clone();
      ridgeR.position.x = 0.22;
      headGroup.add(ridge1, ridgeL, ridgeR);
    }

    const backAccent = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 1.65, hh * 0.95, 0.11),
      magentaMat,
    );
    backAccent.position.set(0, -0.02, -(hd + 0.11));
    headGroup.add(backAccent);
  } else if (loadout.hair === 'hair_supernova_flame') {
    // Mythical Supernova Flame Hair: blazing layered solar-gold, orange & crimson dynamic flame tufts
    const flameCoreMat = makeMat('#FEF08A', 0.15, 0.25, { emissive: '#FACC15', emissiveIntensity: 1.25 });
    const flameMidMat = makeMat('#F97316', 0.18, 0.2, { emissive: '#EA580C', emissiveIntensity: 1.05 });
    const flameTipMat = makeMat('#EF4444', 0.22, 0.2, { emissive: '#DC2626', emissiveIntensity: 0.95 });
    neonHairMats.push(flameCoreMat, flameMidMat, flameTipMat);
    addLayeredBlockyHairBase(flameMidMat, { skipUpperTop: true });

    const flameBang = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.9, 0.09, 0.11), flameCoreMat);
    flameBang.position.set(0, hh - 0.055, hd + 0.014);
    headGroup.add(flameBang);

    const flameSpikes: Array<[number, number, number, number, number, number, number]> = hasHat
      ? [
          [-hw * 0.85, hh, -0.1, 0.13, 0.22, 0.3, 0.25],
          [hw * 0.85, hh, -0.1, 0.13, 0.22, -0.3, 0.25],
          [0, 0.12, -(hd + 0.14), 0.16, 0.26, 0, -0.35],
        ]
      : [
          [0, hh + 0.24, -0.02, 0.18, 0.42, 0, 0.05],
          [-0.2, hh + 0.18, 0.04, 0.14, 0.34, 0.26, 0.12],
          [0.2, hh + 0.18, 0.04, 0.14, 0.34, -0.26, 0.12],
          [-0.24, hh + 0.16, -0.16, 0.15, 0.36, 0.32, -0.2],
          [0.24, hh + 0.16, -0.16, 0.15, 0.36, -0.32, -0.2],
          [0, hh + 0.18, -0.24, 0.16, 0.38, 0, -0.32],
        ];
    flameSpikes.forEach(([x, y, z, r, h, rz, rx], idx) => {
      const mat = idx === 0 ? flameCoreMat : idx % 2 === 1 ? flameMidMat : flameTipMat;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mat);
      cone.position.set(x, y, z);
      cone.rotation.set(rx, 0, rz);
      cone.userData.baseY = y;
      cone.userData.phase = idx * 1.15;
      flameHairMeshes.push(cone);
      headGroup.add(cone);
    });
  } else if (loadout.hair === 'hair_galaxy_aurora') {
    // Mythical Galaxy Aurora Crown-Hair: cosmic violet-indigo-teal crystal hair + integrated golden star crown
    const galaxyMat = makeMat('#4F46E5', 0.22, 0.45, { emissive: '#4338CA', emissiveIntensity: 0.65 });
    const auroraTealMat = makeMat('#2DD4BF', 0.16, 0.35, { emissive: '#14B8A6', emissiveIntensity: 0.95 });
    const auroraPinkMat = makeMat('#C084FC', 0.18, 0.35, { emissive: '#A855F7', emissiveIntensity: 0.85 });
    const crownGoldMat = makeMat('#FACC15', 0.15, 0.92, { emissive: '#D97706', emissiveIntensity: 0.35 });
    neonHairMats.push(auroraTealMat, auroraPinkMat);
    addLayeredBlockyHairBase(galaxyMat, { sideDrop: hh * 1.22 });

    const auroraFringe = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.94, 0.09, 0.11), auroraTealMat);
    auroraFringe.position.set(0, hh - 0.055, hd + 0.012);
    headGroup.add(auroraFringe);

    // Swept crystalline aurora back locks
    const backCrystal = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 1.9, hh * 1.1, 0.14),
      auroraPinkMat,
    );
    backCrystal.position.set(0, -0.05, -(hd + 0.12));
    headGroup.add(backCrystal);

    // Integrated Golden Aurora Crown tiara seated on upper crown (tucked gently when wearing a separate hat)
    if (!hasHat) {
      const tiaraBand = new THREE.Mesh(
        new THREE.TorusGeometry(hw * 0.98, 0.042, 8, 20),
        crownGoldMat,
      );
      tiaraBand.rotation.x = Math.PI / 2;
      tiaraBand.position.set(0, hh + 0.11, -0.01);
      headGroup.add(tiaraBand);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI * 0.38 + (i * Math.PI * 0.76) / 4;
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.06, i === 2 ? 0.24 : 0.16, 4),
          i === 2 ? auroraTealMat : crownGoldMat,
        );
        spire.position.set(Math.sin(a) * hw * 0.96, hh + (i === 2 ? 0.22 : 0.18), Math.cos(a) * hd * 0.96);
        headGroup.add(spire);
      }
    }
  } else {
    // Free Starter Pack Hairstyles tinted with player's chosen starterHairColor
    const hairMat = makeMat(starterHairColors.main, 0.64, 0.04);
    const hairLightMat = makeMat(starterHairColors.light, 0.6, 0.04);

    if (starter.starterHair === 'spiky') {
      // Starter Spiky: energetic layered blocky spikes in chosen color
      addLayeredBlockyHairBase(hairMat, { skipUpperTop: true });
      const bangLeft = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.9, 0.088, 0.105), hairMat);
      bangLeft.position.set(-hw * 0.42, hh - 0.058, hd + 0.01);
      bangLeft.rotation.z = 0.09;
      const bangRight = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.72, 0.075, 0.095), hairLightMat);
      bangRight.position.set(hw * 0.5, hh - 0.048, hd + 0.005);
      bangRight.rotation.z = -0.1;
      headGroup.add(bangLeft, bangRight);

      const starterTufts: Array<[number, number, number, number, number, number, number, number]> = hasHat
        ? [
            [-hw * 0.7, hh - 0.01, -0.2, 0.19, 0.10, 0.22, -0.18, 0.2],
            [hw * 0.7, hh - 0.01, -0.2, 0.19, 0.10, 0.22, -0.18, -0.2],
          ]
        : [
            [-0.14, hh + 0.09, 0.05, 0.22, 0.14, 0.24, 0.14, 0.16],
            [0.14, hh + 0.105, 0.02, 0.21, 0.15, 0.24, 0.1, -0.18],
            [0, hh + 0.115, -0.14, 0.28, 0.15, 0.26, -0.16, 0.04],
            [-0.21, hh + 0.065, -0.15, 0.20, 0.13, 0.24, -0.14, 0.26],
            [0.21, hh + 0.065, -0.15, 0.20, 0.13, 0.24, -0.14, -0.26],
          ];
      starterTufts.forEach(([x, y, z, w, h, d, rx, rz], idx) => {
        const tuft = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          idx % 2 === 0 ? hairMat : hairLightMat,
        );
        tuft.position.set(x, y, z);
        tuft.rotation.set(rx, 0, rz);
        headGroup.add(tuft);
      });
    } else if (starter.starterHair === 'bob') {
      // Starter Bob: neat rounded blocky bob framing sides & back (100% open face!)
      addLayeredBlockyHairBase(hairMat, { sideDrop: hh * 1.66, backDepth: 0.18 });
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.94, 0.095, 0.105), hairLightMat);
      fringe.position.set(0, hh - 0.055, hd + 0.012);
      const backBob = new THREE.Mesh(new THREE.BoxGeometry(hw * 2.22, hh * 0.56, 0.18), hairLightMat);
      backBob.position.set(0, -hh * 0.54, -(hd + 0.06));
      for (const side of [-1, 1]) {
        const cheekFrame = new THREE.Mesh(new THREE.BoxGeometry(0.125, hh * 0.62, hd * 1.16), hairLightMat);
        cheekFrame.position.set(side * (hw + 0.03), -hh * 0.42, -hd * 0.22);
        headGroup.add(cheekFrame);
      }
      headGroup.add(fringe, backBob);
    } else if (starter.starterHair === 'ponytail') {
      // Starter Ponytail: clean center-parted bangs + back hair band + animated ponytail
      const bandMat = makeMat(starterOutfit.shirtHex, 0.38, 0.15);
      addLayeredBlockyHairBase(hairMat, { sideDrop: hh * 1.24 });
      for (const side of [-1, 1]) {
        const bang = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.86, 0.085, 0.10), hairLightMat);
        bang.position.set(side * hw * 0.48, hh - 0.055, hd + 0.008);
        bang.rotation.z = -side * 0.08;
        headGroup.add(bang);
      }
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.11), bandMat);
      tie.position.set(0, hh * 0.34, -(hd + 0.12));
      headGroup.add(tie);

      ponytailPivot = new THREE.Group();
      ponytailPivot.position.set(0, hh * 0.34, -(hd + 0.15));
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.18), hairMat);
      p1.position.set(0, -0.11, -0.07);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.16), hairLightMat);
      p2.position.set(0, -0.31, -0.10);
      const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.13), hairMat);
      p3.position.set(0, -0.48, -0.11);
      ponytailPivot.add(p1, p2, p3);
      headGroup.add(ponytailPivot);
    } else {
      // Starter Neat Side-Swept Hair (Default)
      addLayeredBlockyHairBase(hairMat);
      const bangMain = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.48, 0.09, 0.10), hairLightMat);
      bangMain.position.set(-hw * 0.2, hh - 0.055, hd + 0.01);
      const bangSide = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.56, 0.075, 0.09), hairMat);
      bangSide.position.set(hw * 0.66, hh - 0.045, hd + 0.005);
      const backNape = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.78, 0.12, 0.12), hairLightMat);
      backNape.position.set(0, -hh * 0.62, -(hd + 0.05));
      headGroup.add(bangMain, bangSide, backNape);
    }
  }

  /* ==================== EYEWEAR ACCESSORIES (EXACT ATTACHMENT ON faceAnchor) ==================== */
  if (loadout.accessory === 'acc_shades') {
    const lensMat = makeMat('#020617', 0.08, 0.88);
    const frameMat = makeMat('#94A3B8', 0.25, 0.85);
    const shades = new THREE.Group();
    shades.position.set(0, 0.015, 0.014);

    const wScale = hw / 0.34;
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.22 * wScale, 0.13, 0.04), lensMat);
    lensL.position.set(-0.14 * wScale, 0, 0.01);
    const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.22 * wScale, 0.13, 0.04), lensMat);
    lensR.position.set(0.14 * wScale, 0, 0.01);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09 * wScale, 0.032, 0.035), frameMat);
    bridge.position.set(0, 0.025, 0.01);
    const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.54 * wScale, 0.028, 0.038), frameMat);
    browBar.position.set(0, 0.06, 0.01);
    const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, hd * 1.25), frameMat);
    templeL.position.set(-(hw + 0.015), 0.035, -hd * 0.6);
    const templeR = templeL.clone();
    templeR.position.x = hw + 0.015;
    shades.add(lensL, lensR, bridge, browBar, templeL, templeR);
    faceAnchor.add(shades);
  } else if (loadout.accessory === 'visor') {
    const visorGroup = new THREE.Group();
    visorGroup.position.set(0, 0.015, 0);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2.12, 0.19, hd * 2.06),
      makeMat('#0F172A', 0.3, 0.6),
    );
    band.position.set(0, 0, -hd);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 1.88, 0.14, 0.065),
      makeMat('#22D3EE', 0.1, 0.2, { emissive: '#06B6D4', emissiveIntensity: 0.72 }),
    );
    glass.position.set(0, 0, 0.022);
    visorGroup.add(band, glass);
    faceAnchor.add(visorGroup);
  }

  /* ==================== EXACT HEAD TOP ANCHOR (SNUG HAT ATTACHMENT — ZERO FLOATING!) ==================== */
  const headTopAnchor = new THREE.Group();
  headTopAnchor.name = 'headTopAnchor';
  // Exact crown surface height (slight snug overlap into top hair slab; afro canopy raises seat seamlessly)
  const headTopSocketY = hh + (loadout.hair === 'hair_afro' ? 0.16 : 0.04);
  headTopAnchor.position.set(0, headTopSocketY, 0);
  headGroup.add(headTopAnchor);

  const hatFitScale = Math.max(0.92, hw / 0.34);
  let propellerPivot: THREE.Group | null = null;
  let crownSparkleGroup: THREE.Group | null = null;

  if (loadout.hat === 'cap') {
    const capGroup = new THREE.Group();
    capGroup.scale.set(hatFitScale, 1, hatFitScale);
    // Crown bottom sits at y = -0.06 (snugly seated over the top hairline/scalp!)
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.40, 0.22, 18),
      makeMat('#EF4444', 0.55),
    );
    crown.position.set(0, 0.05, -0.01);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.055, 0.36), makeMat('#B91C1C', 0.6));
    brim.position.set(0, -0.04, 0.34);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.05), makeMat('#FACC15', 0.3, 0.6));
    emblem.position.set(0, 0.05, 0.38);
    capGroup.add(crown, brim, emblem);
    headTopAnchor.add(capGroup);
  } else if (loadout.hat === 'hat_propeller') {
    const propHat = new THREE.Group();
    propHat.scale.set(hatFitScale, 1, hatFitScale);
    const panelColors = ['#EF4444', '#FACC15', '#3B82F6', '#22C55E'];
    for (let i = 0; i < 4; i++) {
      const panel = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 12, 10, (i * Math.PI) / 2, Math.PI / 2, 0, Math.PI * 0.48),
        makeMat(panelColors[i], 0.52, 0.05),
      );
      panel.position.set(0, -0.07, 0);
      propHat.add(panel);
    }
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.06, 18), makeMat('#1D4ED8', 0.55));
    brim.position.set(0, -0.06, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 8), makeMat('#E2E8F0', 0.25, 0.8));
    stem.position.set(0, 0.31, 0);
    propHat.add(brim, stem);

    propellerPivot = new THREE.Group();
    propellerPivot.position.set(0, 0.38, 0);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), makeMat('#FACC15', 0.25, 0.75));
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.11), makeMat('#38BDF8', 0.3, 0.2));
    blade1.rotation.x = 0.2;
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.66), makeMat('#FACC15', 0.3, 0.2));
    blade2.rotation.z = 0.2;
    propellerPivot.add(hub, blade1, blade2);
    propHat.add(propellerPivot);
    headTopAnchor.add(propHat);
  } else if (loadout.hat === 'hat_ranger') {
    const rangerHat = new THREE.Group();
    rangerHat.scale.set(hatFitScale, 1, hatFitScale);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.62, 0.07, 18), makeMat('#047857', 0.75));
    brim.position.set(0, -0.02, 0);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.39, 0.28, 16), makeMat('#10B981', 0.7));
    top.position.set(0, 0.14, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.08, 16), makeMat('#F59E0B', 0.5));
    band.position.set(0, 0.04, 0);
    rangerHat.add(brim, top, band);
    headTopAnchor.add(rangerHat);
  } else if (loadout.hat === 'hat_crown') {
    const crownGrp = new THREE.Group();
    crownGrp.scale.set(hatFitScale, 1, hatFitScale);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.20, 12), makeMat('#FACC15', 0.2, 0.85));
    base.position.set(0, 0.06, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.22, 4), makeMat('#FDE047', 0.2, 0.85));
      spike.position.set(Math.cos(a) * 0.28, 0.24, Math.sin(a) * 0.28);
      crownGrp.add(spike);
    }
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085),
      makeMat('#EF4444', 0.15, 0.2, { emissive: '#DC2626', emissiveIntensity: 0.4 }),
    );
    gem.position.set(0, 0.08, 0.34);
    crownGrp.add(base, gem);
    headTopAnchor.add(crownGrp);
  } else if (loadout.hat === 'vfx_sparkle_crown') {
    // Sultan Golden Sparkle Crown seated snugly on headTopAnchor + Orbiting 3D Star Sparkles!
    const sultanCrown = new THREE.Group();
    sultanCrown.scale.set(hatFitScale, 1, hatFitScale);
    const goldMat = makeMat('#FDE047', 0.16, 0.92, { emissive: '#D97706', emissiveIntensity: 0.28 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 0.22, 14), goldMat);
    base.position.set(0, 0.06, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.042, 8, 18), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, -0.03, 0);
    sultanCrown.add(base, rim);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 4), goldMat);
      peak.position.set(Math.cos(a) * 0.30, 0.27, Math.sin(a) * 0.30);
      const pearl = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.052),
        makeMat(i % 2 === 0 ? '#38BDF8' : '#F43F5E', 0.1, 0.2, {
          emissive: i % 2 === 0 ? '#38BDF8' : '#F43F5E',
          emissiveIntensity: 0.9,
        }),
      );
      pearl.position.set(Math.cos(a) * 0.30, 0.41, Math.sin(a) * 0.30);
      sultanCrown.add(peak, pearl);
    }

    crownSparkleGroup = new THREE.Group();
    crownSparkleGroup.position.set(0, 0.36, 0);
    const starMat = makeMat('#FEF08A', 0.1, 0.4, { emissive: '#FACC15', emissiveIntensity: 1.4 });
    const starCyanMat = makeMat('#E0F2FE', 0.1, 0.4, { emissive: '#38BDF8', emissiveIntensity: 1.3 });
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const rad = 0.54 + (i % 2) * 0.16;
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(i % 2 === 0 ? 0.08 : 0.056),
        i % 3 === 0 ? starCyanMat : starMat,
      );
      star.position.set(Math.cos(a) * rad, (i % 3 - 1) * 0.14, Math.sin(a) * rad);
      star.userData.baseY = star.position.y;
      star.userData.phase = i * 1.1;
      crownSparkleGroup.add(star);
    }
    sultanCrown.add(crownSparkleGroup);
    headTopAnchor.add(sultanCrown);
  }

  /* ==================== LIGHTNING / FIRE STEP AURA (FLUSH ON feetAnchor AT GROUND LEVEL) ==================== */
  let stepAuraOuter: THREE.Group | null = null;
  let stepAuraInner: THREE.Group | null = null;
  if (loadout.auraVfx === 'vfx_step_aura') {
    const auraScale = Math.max(0.88, bp.torsoW / 0.76);
    stepAuraOuter = new THREE.Group();
    stepAuraOuter.position.y = 0.035;
    stepAuraOuter.scale.set(auraScale, 1, auraScale);
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.038, 8, 32),
      makeMat('#38BDF8', 0.15, 0.2, {
        emissive: '#0EA5E9',
        emissiveIntensity: 1.35,
        transparent: true,
        opacity: 0.88,
      }),
    );
    outerRing.rotation.x = Math.PI / 2;
    stepAuraOuter.add(outerRing);

    const boltMat = makeMat('#E0F2FE', 0.1, 0.2, { emissive: '#38BDF8', emissiveIntensity: 1.5 });
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), boltMat);
      shard.scale.set(0.65, 1.7, 0.65);
      shard.position.set(Math.cos(a) * 0.88, 0.14 + (i % 2) * 0.14, Math.sin(a) * 0.88);
      stepAuraOuter.add(shard);
    }
    feetAnchor.add(stepAuraOuter);

    stepAuraInner = new THREE.Group();
    stepAuraInner.position.y = 0.045;
    stepAuraInner.scale.set(auraScale, 1, auraScale);
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.042, 8, 28),
      makeMat('#F97316', 0.15, 0.2, {
        emissive: '#F59E0B',
        emissiveIntensity: 1.35,
        transparent: true,
        opacity: 0.88,
      }),
    );
    innerRing.rotation.x = Math.PI / 2;
    stepAuraInner.add(innerRing);

    const flameMat = makeMat('#FEF08A', 0.1, 0.2, { emissive: '#F97316', emissiveIntensity: 1.4 });
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const ember = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.20, 5), flameMat);
      ember.position.set(Math.cos(a) * 0.58, 0.10, Math.sin(a) * 0.58);
      stepAuraInner.add(ember);
    }
    feetAnchor.add(stepAuraInner);
  }

  /* ==================== MYTHICAL SUPREME DRAGON AURA & FLOATING GOLDEN HALO ==================== */
  let haloGroup: THREE.Group | null = null;
  let dragonOrbitGroup: THREE.Group | null = null;
  if (loadout.auraVfx === 'vfx_supreme_dragon_aura') {
    const auraScale = Math.max(0.95, bp.torsoW / 0.72);
    const goldRingMat = makeMat('#FACC15', 0.14, 0.9, {
      emissive: '#F59E0B',
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.92,
    });
    const dragonFireMat = makeMat('#F97316', 0.12, 0.3, {
      emissive: '#EA580C',
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.9,
    });
    const divineCoreMat = makeMat('#FEF9C3', 0.08, 0.4, {
      emissive: '#FDE047',
      emissiveIntensity: 1.7,
    });

    // Outer rotating golden dragon ring on ground
    stepAuraOuter = new THREE.Group();
    stepAuraOuter.position.y = 0.04;
    stepAuraOuter.scale.set(auraScale, 1, auraScale);
    const dOuterRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.05, 10, 36), goldRingMat);
    dOuterRing.rotation.x = Math.PI / 2;
    stepAuraOuter.add(dOuterRing);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const scaleFin = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.32, 4),
        i % 2 === 0 ? goldRingMat : dragonFireMat,
      );
      scaleFin.position.set(Math.cos(a) * 1.02, 0.18 + (i % 2) * 0.1, Math.sin(a) * 1.02);
      stepAuraOuter.add(scaleFin);
    }
    feetAnchor.add(stepAuraOuter);

    // Inner counter-rotating golden flame ring
    stepAuraInner = new THREE.Group();
    stepAuraInner.position.y = 0.05;
    stepAuraInner.scale.set(auraScale, 1, auraScale);
    const dInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 28), dragonFireMat);
    dInnerRing.rotation.x = Math.PI / 2;
    stepAuraInner.add(dInnerRing);
    feetAnchor.add(stepAuraInner);

    // Spiraling golden dragon spirit orbs orbiting Kenzo's waist/chest
    dragonOrbitGroup = new THREE.Group();
    dragonOrbitGroup.position.y = torsoCenterY;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const rad = 0.88 * auraScale;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(i === 0 ? 0.14 : 0.095, 0),
        i % 2 === 0 ? divineCoreMat : dragonFireMat,
      );
      orb.position.set(Math.cos(a) * rad, Math.sin(a * 2) * 0.32, Math.sin(a) * rad);
      orb.userData.phase = i * 1.05;
      orb.userData.baseY = orb.position.y;
      dragonOrbitGroup.add(orb);
    }
    bodyGroup.add(dragonOrbitGroup);

    // Floating Golden Divine Halo hovering cleanly above headTopAnchor!
    haloGroup = new THREE.Group();
    haloGroup.position.set(0, loadout.hat ? 0.56 : 0.34, 0);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 10, 28), divineCoreMat);
    haloRing.rotation.x = Math.PI / 2;
    const haloOuterTrim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 8, 28), goldRingMat);
    haloOuterTrim.rotation.x = Math.PI / 2;
    haloGroup.add(haloRing, haloOuterTrim);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), divineCoreMat);
      spark.position.set(Math.cos(a) * 0.56, 0, Math.sin(a) * 0.56);
      haloGroup.add(spark);
    }
    headTopAnchor.add(haloGroup);
  }

  const anchors: AvatarAnchors = {
    headTopAnchor,
    faceAnchor,
    backAnchor,
    feetAnchor,
    leftFootAnchor,
    rightFootAnchor,
  };

  const totalHeight =
    headCenterY +
    headTopSocketY +
    (loadout.hat ? 0.44 : 0.22) +
    (loadout.auraVfx === 'vfx_supreme_dragon_aura' ? 0.26 : 0);

  // Compact zoom-locked Nameplate reading dynamic player.displayName (hidden in Lobby 3D preview when showNameplate = false)
  if (showNameplate) {
    const labelText = displayName.trim() || 'Explorer';
    const label = createNameplateSprite(labelText, '#38BDF8', 'rgba(15, 23, 42, 0.86)', 1.6, {
      kind: 'player',
      screenSize: 0.027,
    });
    label.position.set(0, totalHeight + 0.34, 0);
    bodyGroup.add(label);
  }

  setShadow(bodyGroup, true, true);
  return {
    root,
    bodyGroup,
    headGroup,
    anchors,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    capeMesh,
    propellerPivot,
    crownSparkleGroup,
    leftWingPivot,
    rightWingPivot,
    stepAuraOuter,
    stepAuraInner,
    ponytailPivot,
    twinTailLeftPivot,
    twinTailRightPivot,
    horrorEyeMats,
    neonHairMats,
    haloGroup,
    dragonOrbitGroup,
    flameHairMeshes,
    totalHeight,
  };
}

/**
 * Shared real-time animation updater for Kenzo's 3D accessories, hair sway, VFX wings,
 * spinning propeller hat, golden sparkle crown, and lightning/fire step aura.
 * Used in both the 3D Open-World and the 3D Lobby / Shop showcase.
 */
export function updateKenzoVfxAnimations(
  rig: KenzoRig,
  timeSec: number,
  dt: number,
  isMoving: boolean,
): void {
  if (rig.capeMesh) {
    rig.capeMesh.rotation.x =
      0.15 + (isMoving ? 0.25 + Math.sin(timeSec * 10) * 0.08 : 0.04 + Math.sin(timeSec * 2.5) * 0.02);
  }

  if (rig.propellerPivot) {
    rig.propellerPivot.rotation.y += dt * (isMoving ? 24 : 11);
  }

  if (rig.crownSparkleGroup) {
    rig.crownSparkleGroup.rotation.y = timeSec * 1.85;
    for (let i = 0; i < rig.crownSparkleGroup.children.length; i++) {
      const star = rig.crownSparkleGroup.children[i];
      const baseY = (star.userData.baseY as number | undefined) ?? 0;
      const phase = (star.userData.phase as number | undefined) ?? i;
      star.position.y = baseY + Math.sin(timeSec * 4.2 + phase) * 0.08;
      star.rotation.y = timeSec * 3.0 + phase;
      star.rotation.x = timeSec * 2.1 + phase;
    }
  }

  if (rig.leftWingPivot && rig.rightWingPivot) {
    const flapSpeed = isMoving ? 9.5 : 3.4;
    const flapAmp = isMoving ? 0.34 : 0.16;
    const flap = Math.sin(timeSec * flapSpeed) * flapAmp;
    rig.leftWingPivot.rotation.y = 0.18 + flap;
    rig.rightWingPivot.rotation.y = -0.18 - flap;
  }

  if (rig.stepAuraOuter) {
    rig.stepAuraOuter.rotation.y = timeSec * (isMoving ? 4.4 : 2.1);
    const s = 1 + Math.sin(timeSec * 5.2) * 0.05;
    rig.stepAuraOuter.scale.set(s, 1, s);
  }
  if (rig.stepAuraInner) {
    rig.stepAuraInner.rotation.y = -timeSec * (isMoving ? 5.6 : 2.8);
  }

  if (rig.ponytailPivot) {
    rig.ponytailPivot.rotation.x = isMoving
      ? 0.26 + Math.sin(timeSec * 9.5) * 0.14
      : 0.06 + Math.sin(timeSec * 2.4) * 0.04;
    rig.ponytailPivot.rotation.z = Math.sin(timeSec * (isMoving ? 8 : 2.2)) * (isMoving ? 0.14 : 0.04);
  }

  if (rig.twinTailLeftPivot && rig.twinTailRightPivot) {
    const bounce = Math.sin(timeSec * (isMoving ? 10 : 2.8)) * (isMoving ? 0.16 : 0.05);
    rig.twinTailLeftPivot.rotation.z = -0.08 - bounce;
    rig.twinTailRightPivot.rotation.z = 0.08 + bounce;
  }

  if (rig.horrorEyeMats.length > 0) {
    const glow = 1.35 + Math.sin(timeSec * 4.8) * 0.55;
    for (const m of rig.horrorEyeMats) {
      m.emissiveIntensity = glow;
    }
  }

  if (rig.neonHairMats.length > 0) {
    const shimmer = 0.72 + Math.sin(timeSec * 3.8) * 0.28;
    for (const m of rig.neonHairMats) {
      m.emissiveIntensity = shimmer;
    }
  }

  if (rig.flameHairMeshes.length > 0) {
    for (let i = 0; i < rig.flameHairMeshes.length; i++) {
      const f = rig.flameHairMeshes[i];
      const baseY = (f.userData.baseY as number | undefined) ?? f.position.y;
      const phase = (f.userData.phase as number | undefined) ?? i;
      const flicker = 1 + Math.sin(timeSec * 9.5 + phase) * 0.14;
      f.scale.set(1, flicker, 1);
      f.position.y = baseY + Math.sin(timeSec * 7.5 + phase) * 0.025;
    }
  }

  if (rig.haloGroup) {
    rig.haloGroup.rotation.y = timeSec * 1.9;
    rig.haloGroup.rotation.z = Math.sin(timeSec * 2.4) * 0.08;
  }

  if (rig.dragonOrbitGroup) {
    rig.dragonOrbitGroup.rotation.y = timeSec * (isMoving ? 3.8 : 2.1);
    for (let i = 0; i < rig.dragonOrbitGroup.children.length; i++) {
      const orb = rig.dragonOrbitGroup.children[i];
      const baseY = (orb.userData.baseY as number | undefined) ?? 0;
      const phase = (orb.userData.phase as number | undefined) ?? i;
      orb.position.y = baseY + Math.sin(timeSec * 4.5 + phase) * 0.16;
      orb.rotation.y = timeSec * 4 + phase;
      orb.rotation.x = timeSec * 3 + phase;
    }
  }
}

/* ==================== 3D UNTIL COMPANION (4 DISTINCT PHYSICAL EVOLUTIONS) ==================== */
export type UntilRankInput = number | 'NOOB' | 'EXPLORER' | 'ADVENTURER' | 'PRO';

export interface UntilModelOptions {
  silhouette?: boolean;
  hideNameplate?: boolean;
  enableAuraLight?: boolean;
}

export interface UntilRig {
  rankIndex: number;
  evolutionScale: number;
  baseHoverY: number;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  tailPivot: THREE.Group;
  tailSegments: THREE.Group[];
  hitProxy: THREE.Mesh | null;
  thrusterCone: THREE.Object3D | null;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  leftLowerWing: THREE.Object3D | null;
  rightLowerWing: THREE.Object3D | null;
  leftArm: THREE.Object3D | null;
  rightArm: THREE.Object3D | null;
  chestCrystal: THREE.Object3D | null;
  backRing: THREE.Object3D | null;
  orbitRing: THREE.Group | null;
  sparkleParticles: THREE.Object3D[];
  risingParticles: THREE.Object3D[];
  auraWaveRings: THREE.Mesh[];
  auraLight: THREE.PointLight | null;
  haloRing: THREE.Object3D | null;
  radarBeacon: THREE.Mesh | null;
}

export function normalizeUntilRankIndex(rank: UntilRankInput): number {
  if (typeof rank === 'number') {
    return Number.isFinite(rank) ? Math.max(0, Math.min(3, Math.floor(rank))) : 0;
  }
  const idx = RANKS.indexOf(rank);
  return idx >= 0 ? idx : 0;
}

function createWingBladeGeometry(
  length: number,
  rootHeight: number,
  tipHeight: number,
  sweepY: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -rootHeight * 0.45);
  shape.lineTo(length * 0.45, -rootHeight * 0.28 + sweepY * 0.35);
  shape.lineTo(length, sweepY - tipHeight * 0.25);
  shape.lineTo(length * 0.94, sweepY + tipHeight * 0.75);
  shape.lineTo(length * 0.36, rootHeight * 0.55 + sweepY * 0.28);
  shape.lineTo(0, rootHeight * 0.55);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.28,
    bevelSize: thickness * 0.28,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

export function createUntilModel(
  rankInput: UntilRankInput,
  maxAnisotropy: number,
  includeHitProxy: boolean = true,
  options?: UntilModelOptions,
): UntilRig {
  const rankIndex = normalizeUntilRankIndex(rankInput);
  const silhouette = Boolean(options?.silhouette);
  const hideNameplate = Boolean(options?.hideNameplate);
  const enableAuraLight = options?.enableAuraLight ?? includeHitProxy;

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Explicit physical scale escalation across the 4 Ranks:
  // Stage 1 — NOOB ("Until Cadet"): 0.70x
  // Stage 2 — EXPLORER ("Until Scout"): 1.00x
  // Stage 3 — ADVENTURER ("Until Guardian"): 1.35x
  // Stage 4 — PRO ("Until Sovereign"): 1.75x
  const evolutionScale =
    rankIndex === 0 ? 0.7 : rankIndex === 1 ? 1.0 : rankIndex === 2 ? 1.35 : 1.75;
  const baseHoverY =
    rankIndex === 0 ? 0.08 : rankIndex === 1 ? 0.22 : rankIndex === 2 ? 0.28 : 0.36;
  bodyGroup.scale.setScalar(evolutionScale);

  const tailPivot = new THREE.Group();
  const tailSegments: THREE.Group[] = [];
  const sparkleParticles: THREE.Object3D[] = [];
  const risingParticles: THREE.Object3D[] = [];
  const auraWaveRings: THREE.Mesh[] = [];
  let thrusterCone: THREE.Object3D | null = null;
  let leftWing: THREE.Object3D | null = null;
  let rightWing: THREE.Object3D | null = null;
  let leftLowerWing: THREE.Object3D | null = null;
  let rightLowerWing: THREE.Object3D | null = null;
  let leftArm: THREE.Object3D | null = null;
  let rightArm: THREE.Object3D | null = null;
  let chestCrystal: THREE.Object3D | null = null;
  let backRing: THREE.Object3D | null = null;
  let orbitRing: THREE.Group | null = null;
  let auraLight: THREE.PointLight | null = null;
  let haloRing: THREE.Object3D | null = null;
  let radarBeacon: THREE.Mesh | null = null;

  let nameplateY = 1.65;

  if (rankIndex === 0) {
    // =========================================================================
    // STAGE 1 — NOOB (0–24 Missions) · "Until Cadet" (0.7x Hovering Capsule)
    // Warm caramel brown body + glossy pearl-white accents, bright cyan LED
    // face (#00f0ff), small triangular ears, & pulsing glowing blue thruster cone.
    // =========================================================================
    const caramelBrownMat = makeMat('#A86538', 0.34, 0.18, {
      emissive: '#5C2F12',
      emissiveIntensity: 0.16,
    });
    const caramelTrimMat = makeMat('#7C421F', 0.3, 0.32);
    const pearlWhiteMat = makeMat('#FFFDF9', 0.18, 0.32, {
      emissive: '#FFF7ED',
      emissiveIntensity: 0.16,
    });
    const chromeNozzleMat = makeMat('#CBD5E1', 0.22, 0.8);
    const cyanGlowMat = makeMat('#00F0FF', 0.12, 0.15, {
      emissive: '#00F0FF',
      emissiveIntensity: 1.55,
    });
    const blueThrustMat = makeMat('#38BDF8', 0.12, 0.1, {
      emissive: '#00D8FF',
      emissiveIntensity: 1.65,
      transparent: true,
      opacity: 0.88,
    });
    const innerThrustMat = makeMat('#E0FFFF', 0.08, 0.08, {
      emissive: '#00F0FF',
      emissiveIntensity: 2.0,
      transparent: true,
      opacity: 0.94,
    });

    // Rounded warm caramel capsule body (zero arms, zero wings)
    const capsuleBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.34, 0.34, 12, 22),
      caramelBrownMat,
    );
    capsuleBody.position.set(0, 0.76, 0);
    bodyGroup.add(capsuleBody);

    // Glossy pearl-white seam band & belly shield
    const seamBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.338, 0.025, 10, 26),
      pearlWhiteMat,
    );
    seamBand.rotation.x = Math.PI / 2;
    seamBand.position.set(0, 0.63, 0);
    const bellyPatch = new THREE.Mesh(
      new THREE.SphereGeometry(0.245, 16, 14),
      pearlWhiteMat,
    );
    bellyPatch.scale.set(0.9, 0.76, 0.4);
    bellyPatch.position.set(0, 0.56, 0.26);
    const bellyDot = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), cyanGlowMat);
    bellyDot.position.set(0, 0.56, 0.36);
    bodyGroup.add(seamBand, bellyPatch, bellyDot);

    // Front recessed glowing cyan LED face screen (#00f0ff emissive)
    const faceTex = createUntilFaceTexture(maxAnisotropy, 0);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.18,
      metalness: 0.12,
      emissive: '#00F0FF',
      emissiveMap: faceTex,
      emissiveIntensity: 0.95,
    });
    const faceBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.47, 0.35, 0.12),
      pearlWhiteMat,
    );
    faceBezel.position.set(0, 0.9, 0.28);
    const faceScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), faceMat);
    faceScreen.position.set(0, 0.9, 0.345);
    bodyGroup.add(faceBezel, faceScreen);

    // Small triangular cat ears with glossy pearl-white inner accents
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.23, 4), caramelBrownMat);
      ear.position.set(side * 0.21, 1.24, 0.02);
      ear.rotation.z = -side * 0.24;
      ear.rotation.y = side * 0.35;
      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 4), pearlWhiteMat);
      innerEar.position.set(side * 0.21, 1.23, 0.065);
      innerEar.rotation.z = -side * 0.24;
      bodyGroup.add(ear, innerEar);
    }

    // Cute caramel stub tail with pearl-white tip
    tailPivot.position.set(0, 0.54, -0.32);
    const stubTail = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.045, 0.14, 6, 8),
      caramelTrimMat,
    );
    stubTail.position.set(0, 0.05, -0.08);
    stubTail.rotation.x = -0.95;
    const stubTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), pearlWhiteMat);
    stubTip.position.set(0, 0.12, -0.17);
    tailPivot.add(stubTail, stubTip);
    bodyGroup.add(tailPivot);

    // Chrome hover nozzle + pulsing glowing blue thruster cone underneath
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.185, 0.11, 16),
      chromeNozzleMat,
    );
    nozzle.position.set(0, 0.32, 0);
    const nozzleGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.165, 0.022, 8, 20),
      cyanGlowMat,
    );
    nozzleGlowRing.rotation.x = Math.PI / 2;
    nozzleGlowRing.position.set(0, 0.27, 0);
    bodyGroup.add(nozzle, nozzleGlowRing);

    const thrustGroup = new THREE.Group();
    thrustGroup.position.set(0, 0.26, 0);
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 14), blueThrustMat);
    outerCone.rotation.x = Math.PI;
    outerCone.position.y = -0.18;
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 12), innerThrustMat);
    innerCone.rotation.x = Math.PI;
    innerCone.position.y = -0.12;
    thrustGroup.add(outerCone, innerCone);
    thrusterCone = thrustGroup;
    bodyGroup.add(thrustGroup);

    if (enableAuraLight && !silhouette) {
      auraLight = new THREE.PointLight('#00F0FF', 1.4, 4.5, 2);
      auraLight.position.set(0, 0.45, 0.35);
      bodyGroup.add(auraLight);
    }

    nameplateY = 1.66;
  } else if (rankIndex === 1) {
    // =========================================================================
    // STAGE 2 — EXPLORER (25–49 Missions) · "Until Scout" (1.0x Cyber Cat Drone)
    // Glossy pearl-white & metallic sapphire-blue (metalness 0.6, roughness 0.25),
    // glowing neon-cyan LED visor, electric-blue wingtips & thin blue air-ripple rings.
    // =========================================================================
    const pearlWhiteMat = makeMat('#F8FAFC', 0.22, 0.34, {
      emissive: '#E0F2FE',
      emissiveIntensity: 0.18,
    });
    const sapphireMetalMat = makeMat('#1D63ED', 0.25, 0.6, {
      emissive: '#0284C7',
      emissiveIntensity: 0.34,
    });
    const brightCobaltMat = makeMat('#2563EB', 0.24, 0.6, {
      emissive: '#0EA5E9',
      emissiveIntensity: 0.28,
    });
    const silverJointMat = makeMat('#E2E8F0', 0.2, 0.85);
    const electricTipMat = makeMat('#00E5FF', 0.12, 0.3, {
      emissive: '#00BFFF',
      emissiveIntensity: 1.65,
    });
    const cyanNeonMat = makeMat('#00F0FF', 0.1, 0.2, {
      emissive: '#00F0FF',
      emissiveIntensity: 1.7,
    });
    const airRippleMat = makeMat('#38BDF8', 0.1, 0.15, {
      emissive: '#00D8FF',
      emissiveIntensity: 1.45,
      transparent: true,
      opacity: 0.72,
    });

    // Sleek aerodynamic glossy pearl-white fuselage
    const fuselage = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), pearlWhiteMat);
    fuselage.scale.set(0.95, 0.72, 1.38);
    fuselage.position.set(0, 0.66, -0.04);
    bodyGroup.add(fuselage);

    // Metallic sapphire-blue dorsal aero spine & gleaming ventral emitter
    const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.15, 0.64), sapphireMetalMat);
    dorsalSpine.position.set(0, 0.86, -0.06);
    const ventralKeel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.09, 0.24, 14),
      sapphireMetalMat,
    );
    ventralKeel.position.set(0, 0.42, -0.02);
    const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.026, 8, 22), cyanNeonMat);
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.set(0, 0.34, -0.02);
    bodyGroup.add(dorsalSpine, ventralKeel, hoverRing);

    // Side metallic sapphire aero pods with electric-blue exhaust rings
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.088, 0.29, 8, 14),
        brightCobaltMat,
      );
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * 0.29, 0.62, -0.06);
      const podGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.045, 12), cyanNeonMat);
      podGlow.rotation.x = Math.PI / 2;
      podGlow.position.set(side * 0.29, 0.62, -0.25);
      bodyGroup.add(pod, podGlow);
    }

    // Contoured Pearl-White Cyber Cat Head Cowl
    const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), pearlWhiteMat);
    headCore.scale.set(1.12, 0.86, 1.02);
    headCore.position.set(0, 1.02, 0.12);
    const foreheadTrim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.28), sapphireMetalMat);
    foreheadTrim.position.set(0, 1.24, 0.16);
    foreheadTrim.rotation.x = 0.22;
    bodyGroup.add(headCore, foreheadTrim);

    // Wide Glowing Neon-Cyan LED Eye Visor Screen
    const faceTex = createUntilFaceTexture(maxAnisotropy, 1);
    const visorFaceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.14,
      metalness: 0.24,
      emissive: '#00F0FF',
      emissiveMap: faceTex,
      emissiveIntensity: 1.05,
    });
    const visorShell = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.14), sapphireMetalMat);
    visorShell.position.set(0, 1.01, 0.37);
    const visorScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.27), visorFaceMat);
    visorScreen.position.set(0, 1.01, 0.445);
    const visorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.036, 0.16), cyanNeonMat);
    visorFrameTop.position.set(0, 1.17, 0.37);
    bodyGroup.add(visorShell, visorScreen, visorFrameTop);

    // Long Swept Cyber Cat Ears with Glowing Cyan Inner Strips
    for (const side of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.25, 1.22, 0.08);
      earPivot.rotation.z = -side * 0.28;
      earPivot.rotation.x = -0.22;

      const outerBlade = new THREE.Mesh(new THREE.ConeGeometry(0.108, 0.53, 4), pearlWhiteMat);
      outerBlade.scale.set(0.75, 1.0, 1.15);
      outerBlade.position.set(0, 0.24, 0);
      const innerCyanBlade = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.4, 0.095), cyanNeonMat);
      innerCyanBlade.position.set(-side * 0.02, 0.21, 0.04);
      const earCuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.105, 0.085, 12),
        sapphireMetalMat,
      );
      earCuff.position.set(0, 0.02, 0);
      earPivot.add(outerBlade, innerCyanBlade, earCuff);
      bodyGroup.add(earPivot);
    }

    // Glowing Cyber Antenna Tail with Electric Cyan Rings & Beacon
    tailPivot.position.set(0, 0.7, -0.44);
    const tailBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.36, 8), silverJointMat);
    tailBase.position.set(0, 0.12, -0.14);
    tailBase.rotation.x = -0.82;
    const tailUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.042, 0.42, 8),
      sapphireMetalMat,
    );
    tailUpper.position.set(0, 0.41, -0.26);
    tailUpper.rotation.x = -0.22;
    const antennaRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 8, 18), cyanNeonMat);
    antennaRing1.position.set(0, 0.35, -0.25);
    antennaRing1.rotation.x = Math.PI / 2 - 0.22;
    const antennaRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 18), cyanNeonMat);
    antennaRing2.position.set(0, 0.49, -0.28);
    antennaRing2.rotation.x = Math.PI / 2 - 0.22;
    radarBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), cyanNeonMat);
    radarBeacon.position.set(0, 0.66, -0.31);
    tailPivot.add(tailBase, tailUpper, antennaRing1, antennaRing2, radarBeacon);
    bodyGroup.add(tailPivot);

    // Pair of Horizontal Mechanical Wings with Electric-Blue Glowing Wingtips
    const wingMainGeo = createWingBladeGeometry(0.76, 0.22, 0.09, 0.08, 0.045);
    const wingSubGeo = createWingBladeGeometry(0.58, 0.12, 0.06, -0.05, 0.032);
    const makeScoutMechWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.28, 0.78, -0.08);

      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.12, 12), silverJointMat);
      hinge.rotation.x = Math.PI / 2;
      pivot.add(hinge);

      const wingArm = new THREE.Group();
      wingArm.scale.x = side;
      wingArm.rotation.x = Math.PI * 0.34;

      const mainBlade = new THREE.Mesh(wingMainGeo, pearlWhiteMat);
      mainBlade.position.set(0.04, 0, 0);
      const sapphireMid = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.062), sapphireMetalMat);
      sapphireMid.position.set(0.42, 0.05, 0);
      // Glowing electric-blue wingtips!
      const electricWingTip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.068), electricTipMat);
      electricWingTip.position.set(0.74, 0.08, 0);
      const cyanStrip = new THREE.Mesh(wingSubGeo, electricTipMat);
      cyanStrip.position.set(0.12, -0.09, -0.01);
      const leadingBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.038, 0.06), silverJointMat);
      leadingBar.position.set(0.4, 0.1, 0);
      leadingBar.rotation.z = 0.08;

      wingArm.add(mainBlade, sapphireMid, electricWingTip, cyanStrip, leadingBar);
      pivot.add(wingArm);
      return pivot;
    };

    leftWing = makeScoutMechWing(-1);
    rightWing = makeScoutMechWing(1);
    bodyGroup.add(leftWing, rightWing);

    // Underside thruster glow + 2 thin expanding blue air-ripple rings beneath the body!
    const scoutThrust = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 12), airRippleMat);
    scoutThrust.rotation.x = Math.PI;
    scoutThrust.position.set(0, 0.19, -0.02);
    thrusterCone = scoutThrust;
    bodyGroup.add(scoutThrust);

    for (let r = 0; r < 2; r++) {
      const rippleMat = airRippleMat.clone();
      const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.015, 8, 32), rippleMat);
      ripple.rotation.x = Math.PI / 2;
      ripple.position.set(0, 0.12, -0.02);
      ripple.userData.phase = r * 0.5;
      ripple.userData.baseY = 0.18;
      ripple.userData.kind = 'scoutRipple';
      bodyGroup.add(ripple);
      auraWaveRings.push(ripple);
    }

    if (enableAuraLight && !silhouette) {
      auraLight = new THREE.PointLight('#00D8FF', 1.9, 5.5, 2);
      auraLight.position.set(0, 0.72, 0.45);
      bodyGroup.add(auraLight);
    }

    nameplateY = 1.92;
  } else if (rankIndex === 2) {
    // =========================================================================
    // STAGE 3 — ADVENTURER (50–74 Missions) · "Until Guardian" (1.35x Mecha Knight)
    // Bright titanium-silver & metallic electric-blue armor (metalness 0.75,
    // roughness 0.2), chest crystal & back halo glowing bright cyan (emissiveIntensity 1.5),
    // detached floating mecha arms, & rising blue energy spark particles around body.
    // =========================================================================
    const titaniumSilverMat = makeMat('#F1F5F9', 0.2, 0.75, {
      emissive: '#94A3B8',
      emissiveIntensity: 0.16,
    });
    const brightChromeMat = makeMat('#DCE6F2', 0.2, 0.75, {
      emissive: '#64748B',
      emissiveIntensity: 0.12,
    });
    const electricBlueArmorMat = makeMat('#0284C7', 0.2, 0.75, {
      emissive: '#0EA5E9',
      emissiveIntensity: 0.45,
    });
    const cyanCrystalMat = makeMat('#7DF9FF', 0.08, 0.25, {
      emissive: '#00F0FF',
      emissiveIntensity: 1.55,
    });
    const cyanHaloMat = makeMat('#00F0FF', 0.1, 0.22, {
      emissive: '#00F0FF',
      emissiveIntensity: 1.5,
    });
    const cyanHaloAuraMat = makeMat('#38BDF8', 0.1, 0.18, {
      emissive: '#00E5FF',
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.78,
    });

    // Sculpted V-shaped Bright Titanium-Silver Mecha Knight Torso
    const upperChest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.24, 0.44, 6),
      titaniumSilverMat,
    );
    upperChest.position.set(0, 0.76, 0);
    upperChest.rotation.y = Math.PI / 6;

    const chestArmorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.34), titaniumSilverMat);
    chestArmorLeft.position.set(-0.19, 0.78, 0.07);
    chestArmorLeft.rotation.y = 0.24;
    const chestArmorRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.34), titaniumSilverMat);
    chestArmorRight.position.set(0.19, 0.78, 0.07);
    chestArmorRight.rotation.y = -0.24;

    const collarGuard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.1, 8),
      electricBlueArmorMat,
    );
    collarGuard.position.set(0, 1.0, 0);

    const waistFrame = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.23, 0.22, 8),
      electricBlueArmorMat,
    );
    waistFrame.position.set(0, 0.46, 0);
    const waistNeonBelt = new THREE.Mesh(
      new THREE.TorusGeometry(0.215, 0.028, 8, 20),
      cyanHaloMat,
    );
    waistNeonBelt.rotation.x = Math.PI / 2;
    waistNeonBelt.position.set(0, 0.52, 0);

    // Tapered floating titanium knight skirt + glowing electric-blue hover cone
    const lowerSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.11, 0.26, 6),
      titaniumSilverMat,
    );
    lowerSkirt.position.set(0, 0.28, 0);
    lowerSkirt.rotation.y = Math.PI / 6;
    const skirtTrim = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.32, 10),
      cyanHaloAuraMat,
    );
    skirtTrim.rotation.x = Math.PI;
    skirtTrim.position.set(0, 0.05, 0);
    thrusterCone = skirtTrim;

    bodyGroup.add(
      upperChest,
      chestArmorLeft,
      chestArmorRight,
      collarGuard,
      waistFrame,
      waistNeonBelt,
      lowerSkirt,
      skirtTrim,
    );

    // Spinning Bright Cyan Chest Energy Crystal Core (emissiveIntensity: 1.5+)
    const crystalHousing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.025, 10, 22),
      electricBlueArmorMat,
    );
    crystalHousing.position.set(0, 0.78, 0.24);
    const crystalGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.108, 0.018, 8, 20),
      cyanHaloMat,
    );
    crystalGlowRing.position.set(0, 0.78, 0.255);
    const crystalPivot = new THREE.Group();
    crystalPivot.position.set(0, 0.78, 0.275);
    const mainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), cyanCrystalMat);
    mainCrystal.scale.set(0.86, 1.34, 0.86);
    const crystalHalo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      cyanHaloAuraMat,
    );
    crystalHalo.scale.set(0.95, 1.15, 0.95);
    crystalPivot.add(mainCrystal, crystalHalo);
    chestCrystal = crystalPivot;
    bodyGroup.add(crystalHousing, crystalGlowRing, crystalPivot);

    // Heavy Layered Titanium & Electric-Blue Shoulder Armor Pauldrons
    for (const side of [-1, 1]) {
      const pauldronGroup = new THREE.Group();
      pauldronGroup.position.set(side * 0.43, 0.93, 0);
      pauldronGroup.rotation.z = -side * 0.26;

      const mainPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.34), titaniumSilverMat);
      const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.3), electricBlueArmorMat);
      topFin.position.set(side * 0.03, 0.13, 0);
      topFin.rotation.z = side * 0.2;
      const neonEdge = new THREE.Mesh(new THREE.BoxGeometry(0.275, 0.044, 0.36), cyanHaloMat);
      neonEdge.position.set(side * 0.02, 0.09, 0);
      pauldronGroup.add(mainPlate, topFin, neonEdge);
      bodyGroup.add(pauldronGroup);
    }

    // Detached Floating Mechanical Arms on Left & Right Sides
    const makeDetachedMechaArm = (side: number) => {
      const armRoot = new THREE.Group();
      armRoot.position.set(side * 0.64, 0.7, 0.06);

      const tetherOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), cyanHaloMat);
      tetherOrb.position.set(-side * 0.1, 0.16, -0.02);

      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.16), electricBlueArmorMat);
      upperArm.position.set(0, 0.04, 0);
      const elbowRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.02, 8, 16), cyanHaloMat);
      elbowRing.rotation.x = Math.PI / 2;
      elbowRing.position.set(0, -0.09, 0);

      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.2), titaniumSilverMat);
      forearm.position.set(side * 0.02, -0.24, 0.05);
      forearm.rotation.x = -0.25;
      const gauntletTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.052, 0.22), cyanHaloMat);
      gauntletTrim.position.set(side * 0.02, -0.18, 0.04);
      gauntletTrim.rotation.x = -0.25;
      const energyBlade = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.27, 4), cyanHaloAuraMat);
      energyBlade.position.set(side * 0.11, -0.26, 0.14);
      energyBlade.rotation.x = Math.PI * 0.45;
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.12), brightChromeMat);
      fist.position.set(side * 0.02, -0.4, 0.1);

      armRoot.add(tetherOrb, upperArm, elbowRing, forearm, gauntletTrim, energyBlade, fist);
      return armRoot;
    };
    leftArm = makeDetachedMechaArm(-1);
    rightArm = makeDetachedMechaArm(1);
    bodyGroup.add(leftArm, rightArm);

    // Angular Titanium Mecha Knight Helmet Head
    const headBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.27, 0.36, 6),
      titaniumSilverMat,
    );
    headBase.position.set(0, 1.24, 0.02);
    headBase.rotation.y = Math.PI / 6;
    const helmetBrow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.38), electricBlueArmorMat);
    helmetBrow.position.set(0, 1.38, 0.04);
    const vCrest = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.25, 4), cyanHaloMat);
    vCrest.position.set(0, 1.5, 0.2);
    vCrest.rotation.x = 0.22;

    const faceTex = createUntilFaceTexture(maxAnisotropy, 2);
    const knightVisorMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.14,
      metalness: 0.32,
      emissive: '#00F0FF',
      emissiveMap: faceTex,
      emissiveIntensity: 1.15,
    });
    const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.08), electricBlueArmorMat);
    facePlate.position.set(0, 1.22, 0.24);
    const faceScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), knightVisorMat);
    faceScreen.position.set(0, 1.22, 0.285);

    for (const side of [-1, 1]) {
      const earFin = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.37, 4), titaniumSilverMat);
      earFin.position.set(side * 0.23, 1.5, 0);
      earFin.rotation.z = -side * 0.24;
      const earNeon = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.29, 0.085), cyanHaloMat);
      earNeon.position.set(side * 0.26, 1.49, 0.04);
      earNeon.rotation.z = -side * 0.24;
      bodyGroup.add(earFin, earNeon);
    }
    bodyGroup.add(headBase, helmetBrow, vCrest, facePlate, faceScreen);

    // Bright Cyan Glowing Energy Halo Ring Mounted Vertically Behind the Back (emissiveIntensity: 1.5)
    const backMount = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.16), electricBlueArmorMat);
    backMount.position.set(0, 0.84, -0.25);
    bodyGroup.add(backMount);

    const backRingGroup = new THREE.Group();
    backRingGroup.position.set(0, 0.9, -0.37);
    const mainBackRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 12, 36), cyanHaloMat);
    const outerGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.072, 10, 32),
      cyanHaloAuraMat,
    );
    const innerTechRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.43, 0.022, 8, 28),
      titaniumSilverMat,
    );
    backRingGroup.add(mainBackRing, outerGlowRing, innerTechRing);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), cyanCrystalMat);
      node.position.set(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0);
      node.rotation.z = a;
      backRingGroup.add(node);
    }
    backRing = backRingGroup;
    bodyGroup.add(backRingGroup);

    // Armored tail stabilizer on tailPivot
    tailPivot.position.set(0, 0.44, -0.24);
    const tailBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.34), brightChromeMat);
    tailBlade.position.set(0, -0.02, -0.16);
    const tailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), cyanHaloMat);
    tailTip.position.set(0, 0, -0.36);
    tailPivot.add(tailBlade, tailTip);
    bodyGroup.add(tailPivot);

    // Rising Electric-Blue Energy Spark Particles Floating Upward Around Guardian!
    const risingSparkGeo = new THREE.OctahedronGeometry(0.046, 0);
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Mesh(risingSparkGeo, i % 2 === 0 ? cyanCrystalMat : cyanHaloMat);
      sp.userData.angle = (i * Math.PI * 2) / 12;
      sp.userData.radius = 0.54 + (i % 3) * 0.16;
      sp.userData.speed = 0.52 + (i % 4) * 0.14;
      sp.userData.phase = (i * 0.31) % 1;
      sp.userData.minY = 0.12;
      sp.userData.heightSpan = 1.55;
      bodyGroup.add(sp);
      risingParticles.push(sp);
    }

    if (enableAuraLight && !silhouette) {
      auraLight = new THREE.PointLight('#00E5FF', 2.4, 6.5, 2);
      auraLight.position.set(0, 0.9, 0.5);
      bodyGroup.add(auraLight);
    }

    nameplateY = 1.98;
  } else {
    // =========================================================================
    // STAGE 4 — PRO (75–100 Missions) · "Until Sovereign" (1.75x Celestial Dragon-Mecha)
    // Pure Shining Gold (#ffd700, metalness 0.85, roughness 0.15, emissive #ff9900,
    // emissiveIntensity 0.45) + luminous marble-white, 4 translucent neon gold-orange
    // light wing blades, glowing golden horned crown & floating crystals, golden light
    // wave aura, abundant orbiting golden star particles & rising gold sparkles!
    // =========================================================================
    const pureGoldMat = makeMat('#FFD700', 0.15, 0.85, {
      emissive: '#FF9900',
      emissiveIntensity: 0.45,
    });
    const luminousMarbleMat = makeMat('#FFFDF7', 0.18, 0.28, {
      emissive: '#FEF3C7',
      emissiveIntensity: 0.32,
    });
    const blazingGoldCrystalMat = makeMat('#FFF59D', 0.08, 0.45, {
      emissive: '#FFD700',
      emissiveIntensity: 1.65,
    });
    const neonGoldOrangeWingMat = makeMat('#FFB700', 0.1, 0.28, {
      emissive: '#FF8C00',
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0.84,
    });
    const radiantWingFeatherMat = makeMat('#FFF5B8', 0.1, 0.22, {
      emissive: '#FFD700',
      emissiveIntensity: 1.55,
      transparent: true,
      opacity: 0.82,
    });
    const goldWaveAuraMat = makeMat('#FFD700', 0.1, 0.2, {
      emissive: '#FFA500',
      emissiveIntensity: 1.55,
      transparent: true,
      opacity: 0.72,
    });

    // Regal Luminous Marble-White & Pure Shining Gold Dragon-Mecha Torso
    const upperTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.2, 0.48, 8),
      luminousMarbleMat,
    );
    upperTorso.position.set(0, 0.78, 0);
    const goldBreastplate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.19, 0.35, 6),
      pureGoldMat,
    );
    goldBreastplate.position.set(0, 0.8, 0.08);
    goldBreastplate.rotation.y = Math.PI / 6;

    // Blazing Sun-Core Jewel in chest
    const chestSunRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.022, 10, 22),
      pureGoldMat,
    );
    chestSunRing.position.set(0, 0.82, 0.27);
    const chestSunGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095, 0),
      blazingGoldCrystalMat,
    );
    chestSunGem.scale.set(0.88, 1.35, 0.62);
    chestSunGem.position.set(0, 0.82, 0.295);
    chestCrystal = chestSunGem;

    // Tapered luminous marble lower body & blazing golden spirit skirt
    const lowerTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.095, 0.36, 8),
      luminousMarbleMat,
    );
    lowerTorso.position.set(0, 0.4, 0);
    const waistGoldBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.205, 0.03, 8, 22),
      pureGoldMat,
    );
    waistGoldBand.rotation.x = Math.PI / 2;
    waistGoldBand.position.set(0, 0.56, 0);
    const spiritFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.34, 12),
      neonGoldOrangeWingMat,
    );
    spiritFlame.rotation.x = Math.PI;
    spiritFlame.position.set(0, 0.1, 0);
    thrusterCone = spiritFlame;

    bodyGroup.add(
      upperTorso,
      goldBreastplate,
      chestSunRing,
      chestSunGem,
      lowerTorso,
      waistGoldBand,
      spiritFlame,
    );

    // Swept Royal Sovereign Shoulder Mantles
    for (const side of [-1, 1]) {
      const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.32), luminousMarbleMat);
      mantle.position.set(side * 0.36, 0.96, 0);
      mantle.rotation.z = side * 0.25;
      const mantleGoldEdge = new THREE.Mesh(
        new THREE.BoxGeometry(0.29, 0.06, 0.36),
        pureGoldMat,
      );
      mantleGoldEdge.position.set(side * 0.38, 1.03, 0);
      mantleGoldEdge.rotation.z = side * 0.28;
      bodyGroup.add(mantle, mantleGoldEdge);
    }

    // Noble Luminous Marble & Pure Gold Dragon-Mecha Head + Blazing Crystal Eyes
    const headBase = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), luminousMarbleMat);
    headBase.scale.set(1.06, 0.92, 1.15);
    headBase.position.set(0, 1.24, 0.04);

    const snoutCrest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.24), luminousMarbleMat);
    snoutCrest.position.set(0, 1.18, 0.26);
    const goldBrowArch = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.095, 0.27), pureGoldMat);
    goldBrowArch.position.set(0, 1.38, 0.12);
    goldBrowArch.rotation.x = 0.22;

    const faceTex = createUntilFaceTexture(maxAnisotropy, 3);
    const dragonFaceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.14,
      metalness: 0.25,
      emissive: '#FFD700',
      emissiveMap: faceTex,
      emissiveIntensity: 1.15,
    });
    // Pure shining gold face shield framing the glowing eyes (no dark navy casing!)
    const faceShield = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.08), pureGoldMat);
    faceShield.position.set(0, 1.24, 0.29);
    const faceScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.21), dragonFaceMat);
    faceScreen.position.set(0, 1.24, 0.335);

    for (const side of [-1, 1]) {
      const gemEye = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), blazingGoldCrystalMat);
      gemEye.scale.set(1.0, 1.28, 0.42);
      gemEye.position.set(side * 0.1, 1.26, 0.342);
      const cheekFin = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 4), pureGoldMat);
      cheekFin.position.set(side * 0.28, 1.22, -0.02);
      cheekFin.rotation.z = -side * 1.15;
      cheekFin.rotation.y = side * 0.45;
      bodyGroup.add(gemEye, cheekFin);
    }
    bodyGroup.add(headBase, snoutCrest, goldBrowArch, faceShield, faceScreen);

    // Luminous Golden Horned Crown + Floating Golden Crown Crystals + Sacred Halo
    for (const side of [-1, 1]) {
      const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.35, 6), pureGoldMat);
      hornBase.position.set(side * 0.18, 1.54, 0.02);
      hornBase.rotation.z = -side * 0.38;
      hornBase.rotation.x = -0.22;

      const hornTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.052, 0.38, 6),
        blazingGoldCrystalMat,
      );
      hornTip.position.set(side * 0.32, 1.77, -0.1);
      hornTip.rotation.z = -side * 0.12;
      hornTip.rotation.x = -0.35;

      bodyGroup.add(hornBase, hornTip);
    }
    const crownBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.225, 0.03, 10, 24),
      pureGoldMat,
    );
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.set(0, 1.47, 0.04);
    const crownDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.118, 0),
      blazingGoldCrystalMat,
    );
    crownDiamond.scale.set(0.75, 1.55, 0.75);
    crownDiamond.position.set(0, 1.67, 0.14);
    bodyGroup.add(crownBand, crownDiamond);

    const sacredHaloGroup = new THREE.Group();
    sacredHaloGroup.position.set(0, 1.94, -0.02);
    const haloCore = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.032, 10, 30),
      blazingGoldCrystalMat,
    );
    haloCore.rotation.x = Math.PI / 2;
    sacredHaloGroup.add(haloCore);
    // 4 floating golden crown crystals orbiting inside the sacred halo
    for (let c = 0; c < 4; c++) {
      const ca = (c * Math.PI * 2) / 4;
      const crownGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.058, 0),
        blazingGoldCrystalMat,
      );
      crownGem.scale.set(0.75, 1.45, 0.75);
      crownGem.position.set(Math.cos(ca) * 0.38, 0.04, Math.sin(ca) * 0.38);
      sacredHaloGroup.add(crownGem);
    }
    haloRing = sacredHaloGroup;
    bodyGroup.add(sacredHaloGroup);

    // 4 Wide Translucent Neon Gold-Orange Light Wing Blades (Upper Pair + Lower Pair)
    const upperBladeGeo = createWingBladeGeometry(1.22, 0.3, 0.11, 0.44, 0.04);
    const upperInnerGeo = createWingBladeGeometry(0.95, 0.17, 0.08, 0.32, 0.032);
    const lowerBladeGeo = createWingBladeGeometry(0.92, 0.24, 0.09, -0.22, 0.036);

    const makeSovereignUpperWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.24, 0.94, -0.18);

      const wingWrap = new THREE.Group();
      wingWrap.scale.x = side;

      const goldSpine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.058, 0.068), pureGoldMat);
      goldSpine.position.set(0.54, 0.27, 0);
      goldSpine.rotation.z = 0.34;
      const lightBlade = new THREE.Mesh(upperBladeGeo, neonGoldOrangeWingMat);
      lightBlade.position.set(0.04, 0.04, -0.01);
      const innerFeather = new THREE.Mesh(upperInnerGeo, radiantWingFeatherMat);
      innerFeather.position.set(0.08, -0.06, -0.025);
      const socketGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), blazingGoldCrystalMat);
      wingWrap.add(socketGem, goldSpine, lightBlade, innerFeather);
      pivot.add(wingWrap);
      return pivot;
    };

    const makeSovereignLowerWing = (side: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.22, 0.72, -0.2);

      const wingWrap = new THREE.Group();
      wingWrap.scale.x = side;

      const goldSpine = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.048, 0.058), pureGoldMat);
      goldSpine.position.set(0.4, -0.06, 0);
      goldSpine.rotation.z = -0.2;
      const lightBlade = new THREE.Mesh(lowerBladeGeo, neonGoldOrangeWingMat);
      lightBlade.position.set(0.03, -0.02, -0.01);
      wingWrap.add(goldSpine, lightBlade);
      pivot.add(wingWrap);
      return pivot;
    };

    leftWing = makeSovereignUpperWing(-1);
    rightWing = makeSovereignUpperWing(1);
    leftLowerWing = makeSovereignLowerWing(-1);
    rightLowerWing = makeSovereignLowerWing(1);
    bodyGroup.add(leftWing, rightWing, leftLowerWing, rightLowerWing);

    // Long 6-Segment Articulated Undulating Celestial Dragon Tail
    tailPivot.position.set(0, 0.42, -0.2);
    bodyGroup.add(tailPivot);

    let parentSeg: THREE.Object3D = tailPivot;
    const segmentLengths = [0.24, 0.23, 0.22, 0.21, 0.2, 0.19];
    const segmentRadii = [0.105, 0.092, 0.08, 0.068, 0.056, 0.042];
    const basePitch = [-0.28, -0.14, 0.06, 0.2, 0.26, 0.18];

    for (let s = 0; s < segmentLengths.length; s++) {
      const segPivot = new THREE.Group();
      if (s === 0) {
        segPivot.position.set(0, 0, 0);
      } else {
        segPivot.position.set(0, 0, -segmentLengths[s - 1]);
      }
      segPivot.rotation.x = basePitch[s];
      segPivot.userData.basePitch = basePitch[s];

      const segLen = segmentLengths[s];
      const segR = segmentRadii[s];
      const segArmor = new THREE.Mesh(
        new THREE.CylinderGeometry(segR * 0.85, segR, segLen, 8),
        s % 2 === 0 ? luminousMarbleMat : pureGoldMat,
      );
      segArmor.rotation.x = Math.PI / 2;
      segArmor.position.set(0, 0, -segLen * 0.5);

      const jointRing = new THREE.Mesh(
        new THREE.TorusGeometry(segR * 0.98, 0.017, 6, 16),
        blazingGoldCrystalMat,
      );
      jointRing.position.set(0, 0, -segLen * 0.08);
      const dorsalFin = new THREE.Mesh(
        new THREE.ConeGeometry(segR * 0.48, segR * 2.0, 4),
        pureGoldMat,
      );
      dorsalFin.position.set(0, segR * 1.15, -segLen * 0.5);
      dorsalFin.rotation.x = -0.45;

      segPivot.add(segArmor, jointRing, dorsalFin);

      if (s === segmentLengths.length - 1) {
        const tailPlume = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 0.4, 4),
          blazingGoldCrystalMat,
        );
        tailPlume.scale.set(0.36, 1.0, 1.5);
        tailPlume.rotation.x = -Math.PI / 2;
        tailPlume.position.set(0, 0.02, -segLen - 0.15);
        segPivot.add(tailPlume);
      }

      parentSeg.add(segPivot);
      tailSegments.push(segPivot);
      parentSeg = segPivot;
    }

    // Golden Light Wave Aura (2 expanding pulsing golden rings circling the body)
    for (let w = 0; w < 2; w++) {
      const wMat = goldWaveAuraMat.clone();
      const waveRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.024, 8, 40), wMat);
      waveRing.rotation.x = Math.PI / 2;
      waveRing.position.set(0, 0.52, 0);
      waveRing.userData.phase = w * 0.5;
      waveRing.userData.baseY = 0.52;
      waveRing.userData.kind = 'sovereignWave';
      bodyGroup.add(waveRing);
      auraWaveRings.push(waveRing);
    }

    // Tilted Golden Orbital Ring + Abundant Orbiting Golden Star Particles (16 stars!)
    orbitRing = new THREE.Group();
    orbitRing.position.set(0, 0.88, 0);
    orbitRing.rotation.x = 0.22;
    orbitRing.rotation.z = -0.14;

    const mainOrbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.022, 10, 48),
      pureGoldMat,
    );
    mainOrbit.rotation.x = Math.PI / 2;
    const glowOrbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.044, 8, 40),
      neonGoldOrangeWingMat,
    );
    glowOrbit.rotation.x = Math.PI / 2;
    orbitRing.add(mainOrbit, glowOrbit);

    const starVGeo = new THREE.OctahedronGeometry(0.068, 0);
    const starHGeo = new THREE.OctahedronGeometry(0.044, 0);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const radius = i % 3 === 0 ? 1.0 : i % 3 === 1 ? 1.2 : 0.86;
      const starGroup = new THREE.Group();
      const starV = new THREE.Mesh(starVGeo, blazingGoldCrystalMat);
      starV.scale.set(0.55, 1.35, 0.55);
      const starH = new THREE.Mesh(starHGeo, blazingGoldCrystalMat);
      starH.scale.set(1.55, 0.45, 1.55);
      starGroup.add(starV, starH);
      starGroup.position.set(
        Math.cos(a) * radius,
        Math.sin(i * 1.65) * 0.34,
        Math.sin(a) * radius,
      );
      starGroup.userData.baseY = starGroup.position.y;
      starGroup.userData.phase = i * 0.58;
      orbitRing.add(starGroup);
      sparkleParticles.push(starGroup);
    }
    bodyGroup.add(orbitRing);

    // Rising Twinkling Golden Starlight Sparks Drifting Upward Around Sovereign
    const goldRiseGeo = new THREE.OctahedronGeometry(0.045, 0);
    for (let i = 0; i < 10; i++) {
      const sp = new THREE.Mesh(
        goldRiseGeo,
        i % 2 === 0 ? blazingGoldCrystalMat : neonGoldOrangeWingMat,
      );
      sp.userData.angle = (i * Math.PI * 2) / 10;
      sp.userData.radius = 0.62 + (i % 3) * 0.24;
      sp.userData.speed = 0.45 + (i % 4) * 0.12;
      sp.userData.phase = (i * 0.29) % 1;
      sp.userData.minY = 0.14;
      sp.userData.heightSpan = 1.85;
      bodyGroup.add(sp);
      risingParticles.push(sp);
    }

    if (enableAuraLight && !silhouette) {
      auraLight = new THREE.PointLight('#FFB300', 2.8, 7.5, 2);
      auraLight.position.set(0, 1.0, 0.55);
      bodyGroup.add(auraLight);
    }

    nameplateY = 2.26;
  }

  // Optional Dark Silhouette Mode (unused by default so all evolutions display full vibrant color)
  if (silhouette) {
    const silhouetteSolidMat = makeMat('#0B1220', 0.54, 0.42, {
      emissive: '#1E293B',
      emissiveIntensity: 0.34,
    });
    const silhouetteGlowMat = makeMat('#172554', 0.32, 0.28, {
      emissive: '#38BDF8',
      emissiveIntensity: 0.24,
      transparent: true,
      opacity: 0.72,
    });
    const disposedMats = new Set<THREE.Material>();
    bodyGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const prevMats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const wasGlowOrTransparent = prevMats.some((m) => {
        const std = m as THREE.MeshStandardMaterial;
        return Boolean(std.transparent) || (std.emissiveIntensity ?? 0) > 0.6;
      });
      for (const pm of prevMats) {
        if (!disposedMats.has(pm)) {
          disposedMats.add(pm);
          if ('map' in pm && (pm as THREE.MeshStandardMaterial).map) {
            (pm as THREE.MeshStandardMaterial).map?.dispose();
          }
          pm.dispose();
        }
      }
      obj.material = wasGlowOrTransparent ? silhouetteGlowMat : silhouetteSolidMat;
    });
  }

  // Invisible generous bounding sphere for effortless mobile & desktop 3D raycast taps
  let hitProxy: THREE.Mesh | null = null;
  if (includeHitProxy) {
    hitProxy = new THREE.Mesh(
      new THREE.SphereGeometry(0.96 * evolutionScale, 12, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitProxy.position.set(0, 0.88 * evolutionScale, 0);
    hitProxy.userData.isUntilHit = true;
    root.add(hitProxy);
  }

  if (!hideNameplate) {
    const uMeta = UNTIL_META[Math.min(rankIndex, UNTIL_META.length - 1)];
    const label = createNameplateSprite(
      uMeta.ver,
      rankIndex >= 3 ? '#FFD700' : rankIndex === 2 ? '#00F0FF' : rankIndex === 1 ? '#38BDF8' : '#7DD3FC',
      'rgba(15, 23, 42, 0.84)',
      1.55,
      {
        kind: 'until',
        hiddenByDefault: true,
      },
    );
    label.position.set(0, nameplateY, 0);
    bodyGroup.add(label);
  }

  setShadow(bodyGroup, !silhouette, false);

  return {
    rankIndex,
    evolutionScale,
    baseHoverY,
    root,
    bodyGroup,
    tailPivot,
    tailSegments,
    hitProxy,
    thrusterCone,
    leftWing,
    rightWing,
    leftLowerWing,
    rightLowerWing,
    leftArm,
    rightArm,
    chestCrystal,
    backRing,
    orbitRing,
    sparkleParticles,
    risingParticles,
    auraWaveRings,
    auraLight,
    haloRing,
    radarBeacon,
  };
}

/**
 * Shared zero-allocation real-time animation driver for all 4 physical Until evolutions.
 * Drives levitation tilt, rhythmic wing flapping, chest crystal & orbital spin,
 * undulating dragon tail, expanding air/gold wave ripples, and rising twinkling aura sparks.
 */
export function updateUntilAnimation(
  rig: UntilRig,
  timeSec: number,
  phaseOffset = 0,
  isReacting = false,
  reactElapsed = 0,
): void {
  const t = timeSec + phaseOffset;

  // 0. Subtle organic levitation breathing tilt
  rig.bodyGroup.rotation.z = Math.sin(t * 2.1) * 0.035;
  rig.bodyGroup.rotation.x = Math.cos(t * 1.7) * 0.025;

  // 1. Thruster pulse (Cadet glowing blue cone, Scout emitter, Guardian & Sovereign spirit flame)
  if (rig.thrusterCone) {
    const pulse = 0.84 + Math.sin(t * 16.0) * 0.22;
    const widthPulse = 0.94 + Math.cos(t * 12.0) * 0.08;
    rig.thrusterCone.scale.set(widthPulse, pulse, widthPulse);
  }

  // 2. Stage-specific Tail Animation
  if (rig.rankIndex >= 3 && rig.tailSegments.length > 0) {
    // Sovereign: long segmented undulating dragon tail curving smoothly through the air
    const speed = isReacting ? 12.0 : 4.2;
    const ampYaw = isReacting ? 0.36 : 0.24;
    const ampPitch = isReacting ? 0.16 : 0.11;
    rig.tailPivot.rotation.y = Math.sin(t * speed) * 0.15;
    rig.tailPivot.rotation.z = 0;
    for (let i = 0; i < rig.tailSegments.length; i++) {
      const seg = rig.tailSegments[i];
      const basePitch = (seg.userData.basePitch as number | undefined) ?? 0;
      const lag = i * 0.68;
      seg.rotation.y = Math.sin(t * speed - lag) * ampYaw;
      seg.rotation.x = basePitch + Math.cos(t * speed * 0.8 - lag) * ampPitch;
    }
  } else {
    if (isReacting) {
      rig.tailPivot.rotation.y = Math.sin(reactElapsed * 28) * 0.72;
      rig.tailPivot.rotation.z = Math.sin(reactElapsed * 28) * 0.26;
    } else {
      const wagSpeed = rig.rankIndex === 1 ? 4.6 : 3.4;
      rig.tailPivot.rotation.y = Math.sin(t * wagSpeed) * 0.24;
      rig.tailPivot.rotation.z = 0;
    }
  }

  // 3. Rhythmic Wing Flapping (Scout horizontal mechanical wings & Sovereign 4 golden wing blades)
  if (rig.leftWing && rig.rightWing) {
    if (rig.rankIndex === 1) {
      const flapSpeed = isReacting ? 16.0 : 5.6;
      const flapAmp = isReacting ? 0.42 : 0.22;
      const flap = Math.sin(t * flapSpeed) * flapAmp;
      rig.leftWing.rotation.z = flap;
      rig.rightWing.rotation.z = -flap;
      rig.leftWing.rotation.y = Math.cos(t * flapSpeed) * 0.08;
      rig.rightWing.rotation.y = -Math.cos(t * flapSpeed) * 0.08;
    } else {
      const flapSpeed = isReacting ? 14.0 : 4.6;
      const flapAmp = isReacting ? 0.46 : 0.28;
      const upperFlap = Math.sin(t * flapSpeed) * flapAmp;
      rig.leftWing.rotation.y = upperFlap;
      rig.rightWing.rotation.y = -upperFlap;
      rig.leftWing.rotation.z = upperFlap * 0.36;
      rig.rightWing.rotation.z = -upperFlap * 0.36;
    }
  }

  if (rig.leftLowerWing && rig.rightLowerWing) {
    const flapSpeed = isReacting ? 14.0 : 4.6;
    const flapAmp = isReacting ? 0.38 : 0.24;
    const lowerFlap = Math.sin(t * flapSpeed - 0.85) * flapAmp;
    rig.leftLowerWing.rotation.y = lowerFlap;
    rig.rightLowerWing.rotation.y = -lowerFlap;
    rig.leftLowerWing.rotation.z = lowerFlap * 0.28;
    rig.rightLowerWing.rotation.z = -lowerFlap * 0.28;
  }

  // 4. Guardian Detached Floating Mechanical Arms
  if (rig.leftArm && rig.rightArm) {
    const floatBob = Math.sin(t * 3.8) * 0.06;
    const armPitch = Math.sin(t * 2.6) * 0.15;
    rig.leftArm.position.y = 0.7 + floatBob;
    rig.rightArm.position.y = 0.7 - floatBob * 0.85;
    rig.leftArm.rotation.x = armPitch;
    rig.rightArm.rotation.x = -armPitch;
    rig.leftArm.rotation.z = 0.06 + Math.sin(t * 2.1) * 0.05;
    rig.rightArm.rotation.z = -0.06 - Math.sin(t * 2.1) * 0.05;
  }

  // 5. Spinning Chest Energy Crystal
  if (rig.chestCrystal) {
    const spinSpeed = rig.rankIndex === 2 ? (isReacting ? 8.5 : 3.6) : 2.2;
    rig.chestCrystal.rotation.y = t * spinSpeed;
    if (rig.rankIndex === 2) {
      rig.chestCrystal.rotation.x = Math.sin(t * 2.4) * 0.24;
    }
  }

  // 6. Guardian Glowing Cyan Back Halo Ring
  if (rig.backRing) {
    rig.backRing.rotation.z = t * (isReacting ? 5.5 : 1.6);
    const ringPulse = 0.97 + Math.sin(t * 4.8) * 0.05;
    rig.backRing.scale.setScalar(ringPulse);
  }

  // 7. Scout Glowing Antenna Tail Beacon
  if (rig.radarBeacon) {
    rig.radarBeacon.rotation.y = t * (isReacting ? 9.0 : 4.0);
    const pulse = 0.9 + Math.sin(t * 6.0) * 0.18;
    rig.radarBeacon.scale.setScalar(pulse);
  }

  // 8. Sovereign Golden Orbital Ring & Abundant Twinkling Star Particles
  if (rig.orbitRing) {
    rig.orbitRing.rotation.y = t * (isReacting ? 5.2 : 1.95);
    for (let i = 0; i < rig.sparkleParticles.length; i++) {
      const sp = rig.sparkleParticles[i];
      const baseY = (sp.userData.baseY as number | undefined) ?? 0;
      const phase = (sp.userData.phase as number | undefined) ?? i;
      sp.position.y = baseY + Math.sin(t * 4.5 + phase) * 0.12;
      sp.rotation.y = t * 4.8 + phase;
      sp.rotation.z = Math.sin(t * 3.4 + phase) * 0.3;
      const twinkle = 0.65 + Math.abs(Math.sin(t * 5.8 + phase)) * 0.55;
      sp.scale.setScalar(twinkle);
    }
  }

  // 9. Sovereign Sacred Crown Halo & Orbiting Crown Crystals
  if (rig.haloRing) {
    rig.haloRing.position.y = 1.94 + Math.sin(t * 3.4) * 0.048;
    rig.haloRing.rotation.y = t * 1.5;
    rig.haloRing.rotation.z = Math.sin(t * 2.0) * 0.06;
  }

  // 10. Expanding Aura Wave Rings (Scout blue air ripples & Sovereign golden light waves)
  for (let i = 0; i < rig.auraWaveRings.length; i++) {
    const ring = rig.auraWaveRings[i];
    const phase = (ring.userData.phase as number | undefined) ?? 0;
    const baseY = (ring.userData.baseY as number | undefined) ?? 0.2;
    const kind = ring.userData.kind as string | undefined;
    const cycle = (t * (kind === 'scoutRipple' ? 0.95 : 0.7) + phase) % 1;

    if (kind === 'scoutRipple') {
      const scale = 0.55 + cycle * 1.15;
      ring.scale.setScalar(scale);
      ring.position.y = baseY - cycle * 0.22;
    } else {
      const scale = 0.72 + cycle * 1.35;
      ring.scale.setScalar(scale);
      ring.position.y = baseY + Math.sin(cycle * Math.PI) * 0.16;
    }
    const mat = ring.material as THREE.MeshStandardMaterial;
    if (mat && mat.transparent) {
      mat.opacity = Math.sin(cycle * Math.PI) * 0.75;
    }
  }

  // 11. Rising Twinkling Aura Energy Sparks (Guardian electric blue & Sovereign gold)
  for (let i = 0; i < rig.risingParticles.length; i++) {
    const sp = rig.risingParticles[i];
    const angle = (sp.userData.angle as number | undefined) ?? 0;
    const radius = (sp.userData.radius as number | undefined) ?? 0.6;
    const speed = (sp.userData.speed as number | undefined) ?? 0.5;
    const phase = (sp.userData.phase as number | undefined) ?? 0;
    const minY = (sp.userData.minY as number | undefined) ?? 0.15;
    const heightSpan = (sp.userData.heightSpan as number | undefined) ?? 1.5;

    const cycle = (t * speed + phase) % 1;
    const swirlAngle = angle + t * 1.25;
    sp.position.set(
      Math.cos(swirlAngle) * radius,
      minY + cycle * heightSpan,
      Math.sin(swirlAngle) * radius,
    );
    sp.rotation.y = t * 5.0 + i;
    sp.rotation.x = t * 3.5 + i;
    const twinkle = Math.sin(cycle * Math.PI) * (0.75 + 0.45 * Math.sin(t * 9.0 + i * 1.3));
    sp.scale.setScalar(Math.max(0.01, twinkle));
  }

  // 12. Stage-Matched Aura PointLight Gentle Breathing Pulse
  if (rig.auraLight) {
    const baseIntensity =
      rig.rankIndex >= 3 ? 2.8 : rig.rankIndex === 2 ? 2.4 : rig.rankIndex === 1 ? 1.9 : 1.4;
    rig.auraLight.intensity = baseIntensity * (0.9 + Math.sin(t * 4.5) * 0.14);
  }
}

/** Semantic alias supporting both numeric rankIndex (0..3) and Rank strings ('NOOB' | 'EXPLORER' | 'ADVENTURER' | 'PRO'). */
export const createUntilMesh = createUntilModel;

/* ==================== 3D NPC MODEL (SHARED CLASSIC ROBLOX HEAD + EXACT SOCKET ANCHORS) ==================== */
export interface NPCRig {
  root: THREE.Group;
  anchors: AvatarAnchors;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  questMarker: THREE.Group | null;
}

export function createNPCModel(npc: NPCEntity, maxAnisotropy: number): NPCRig {
  const root = new THREE.Group();
  const skinMat = makeMat(npc.skinColor, 0.58, 0.02);
  const shirtMat = makeMat(npc.shirtColor, 0.6, 0.05);
  const pantsMat = makeMat('#334155', 0.72, 0.06);
  const shoeMat = makeMat('#1E293B', 0.52, 0.1);
  const hatMat = makeMat(npc.hatColor, 0.55, 0.05);

  const legH = 0.56;
  const shoeH = 0.16;
  const hipY = legH + shoeH;
  const torsoH = 0.74;
  const torsoD = 0.40;
  const torsoCenterY = hipY + torsoH * 0.5;
  const headR = 0.33;
  const headH = 0.62;
  const headBevel = 0.10;
  const headCenterY = hipY + torsoH + headH * 0.5 + 0.05;

  // Ground feet anchor
  const feetAnchor = new THREE.Group();
  feetAnchor.name = 'feetAnchor';
  root.add(feetAnchor);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, legH, 0.32), pantsMat);
  leftLeg.position.set(-0.18, shoeH + legH * 0.5, 0);
  const leftFootAnchor = new THREE.Group();
  leftFootAnchor.name = 'leftFootAnchor';
  leftFootAnchor.position.set(0, -legH * 0.5, 0);
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.33, shoeH, 0.42), shoeMat);
  shoeL.position.set(0, -shoeH * 0.5, 0.04);
  leftFootAnchor.add(shoeL);
  leftLeg.add(leftFootAnchor);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, legH, 0.32), pantsMat);
  rightLeg.position.set(0.18, shoeH + legH * 0.5, 0);
  const rightFootAnchor = new THREE.Group();
  rightFootAnchor.name = 'rightFootAnchor';
  rightFootAnchor.position.set(0, -legH * 0.5, 0);
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.33, shoeH, 0.42), shoeMat);
  shoeR.position.set(0, -shoeH * 0.5, 0.04);
  rightFootAnchor.add(shoeR);
  rightLeg.add(rightFootAnchor);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, torsoH, torsoD), shirtMat);
  torso.position.y = torsoCenterY;

  const backAnchor = new THREE.Group();
  backAnchor.name = 'backAnchor';
  backAnchor.position.set(0, torsoCenterY, -torsoD * 0.5);
  root.add(backAnchor);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.24), skinMat);
  armL.position.set(-0.5, torsoCenterY, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.24), skinMat);
  armR.position.set(0.5, torsoCenterY, 0);

  // Classic Roblox Rounded-Cylinder Head + Exact headTopAnchor & faceAnchor
  const headGroup = new THREE.Group();
  headGroup.position.set(0, headCenterY, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 12), skinMat);
  neck.position.y = -headH * 0.5 - 0.02;
  const headMesh = new THREE.Mesh(
    createClassicRobloxHeadGeometry(headR, headH, headBevel, 24),
    skinMat,
  );
  const faceDecal = createClassicFaceDecalMesh(headR, headH, headBevel, maxAnisotropy, null);
  headGroup.add(neck, headMesh, faceDecal);

  const faceAnchor = new THREE.Group();
  faceAnchor.name = 'faceAnchor';
  faceAnchor.position.set(0, 0, headR);
  headGroup.add(faceAnchor);

  const headTopAnchor = new THREE.Group();
  headTopAnchor.name = 'headTopAnchor';
  headTopAnchor.position.set(0, headH * 0.5 + 0.02, 0);
  headGroup.add(headTopAnchor);

  // Neat blocky back hair beneath hat so NPCs look polished from all 360° angles
  const npcHairMat = makeMat(npc.isMissionNPC ? '#3E2723' : npc.hatColor, 0.68, 0.03);
  const npcBackHair = new THREE.Mesh(
    new THREE.BoxGeometry(headR * 2.04, headH * 0.72, 0.13),
    npcHairMat,
  );
  npcBackHair.position.set(0, 0.04, -(headR + 0.03));
  headGroup.add(npcBackHair);

  // Snug classic Roblox cap/hat seated directly onto headTopAnchor (overlapping top bevel cleanly!)
  if (npc.isMissionNPC) {
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.21, 16), hatMat);
    capCrown.position.set(0, 0.04, -0.01);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 0.34), hatMat);
    brim.position.set(0, -0.045, 0.32);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.05), makeMat('#FACC15', 0.25, 0.8));
    badge.position.set(0, 0.05, 0.36);
    headTopAnchor.add(capCrown, brim, badge);
  } else {
    // Layered blocky Roblox hair cap for non-mission townsfolk
    const topSlab = new THREE.Mesh(
      new THREE.BoxGeometry(headR * 2.12, 0.13, headR * 2.12),
      hatMat,
    );
    topSlab.position.set(0, -0.02, -0.015);
    const upperStep = new THREE.Mesh(
      new THREE.BoxGeometry(headR * 1.82, 0.075, headR * 1.82),
      hatMat,
    );
    upperStep.position.set(0, 0.07, -0.02);
    const bangs = new THREE.Mesh(
      new THREE.BoxGeometry(headR * 1.84, 0.08, 0.10),
      hatMat,
    );
    bangs.position.set(0, -0.07, headR + 0.005);
    headTopAnchor.add(topSlab, upperStep, bangs);
  }

  root.add(leftLeg, rightLeg, torso, armL, armR, headGroup);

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
  label.position.set(0, headCenterY + headH * 0.5 + 0.56, 0);
  root.add(label);

  const anchors: AvatarAnchors = {
    headTopAnchor,
    faceAnchor,
    backAnchor,
    feetAnchor,
    leftFootAnchor,
    rightFootAnchor,
  };

  // Mission marker is handled globally by GlobalMissionBeaconRig so it moves dynamically to any active mission target
  const questMarker: THREE.Group | null = null;

  setShadow(root, true, true);
  return { root, anchors, leftLeg, rightLeg, questMarker };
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

/* ==================== 3D SEATED FAMILY MEMBERS (PAPA & MAMA) ==================== */
export interface FamilyMemberRig {
  root: THREE.Group;
  memberId: FamilyMemberId;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  phoneScreenMat?: THREE.MeshStandardMaterial;
  phoneGroup?: THREE.Group;
}

export function createFamilyMemberModel(
  memberId: FamilyMemberId,
  maxAnisotropy: number,
): FamilyMemberRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const isDad = memberId === 'dad';
  const skinMat = makeMat(isDad ? '#F0BE93' : '#F6CA9F', 0.62, 0.02);
  const shirtMat = makeMat(isDad ? '#0F766E' : '#F43F5E', 0.64, 0.05);
  const accentMat = makeMat(isDad ? '#134E4A' : '#FB7185', 0.58, 0.06);
  const pantsMat = makeMat(isDad ? '#1E293B' : '#334155', 0.72, 0.04);
  const shoeMat = makeMat('#0F172A', 0.68, 0.08);
  const hairMat = makeMat(isDad ? '#1E293B' : '#3B1E14', 0.76, 0.05);

  const seatY = isDad ? 0.66 : 0.64;

  // Dad sits in a rolling ergonomic swivel studio chair; Mom sits directly on the Living Room Comfy Sofa
  if (isDad) {
    const chairGroup = new THREE.Group();
    const metalMat = makeMat('#334155', 0.32, 0.75);
    const cushionMat = makeMat('#1E293B', 0.72, 0.06);
    const trimBlue = makeMat('#38BDF8', 0.35, 0.25);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.46, 10), metalMat);
    post.position.y = 0.3;
    chairGroup.add(post);

    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.48), metalMat);
      spoke.position.set(Math.sin(ang) * 0.22, 0.1, Math.cos(ang) * 0.22);
      spoke.rotation.y = ang;
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 8), shoeMat);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(Math.sin(ang) * 0.42, 0.055, Math.cos(ang) * 0.42);
      chairGroup.add(spoke, caster);
    }

    const seatPad = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.88), cushionMat);
    seatPad.position.set(0, seatY - 0.08, -0.02);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.05, 0.14), cushionMat);
    backrest.position.set(0, seatY + 0.48, -0.44);
    const sideTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.16), trimBlue);
    sideTrimL.position.set(-0.44, seatY + 0.48, -0.42);
    const sideTrimR = sideTrimL.clone();
    sideTrimR.position.x = 0.44;
    chairGroup.add(seatPad, backrest, sideTrimL, sideTrimR);
    root.add(chairGroup);
  }

  // Seated Lower Body (Hips + Thighs extending forward along +Z + Shins hanging down to floor)
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.44), pantsMat);
  pelvis.position.set(0, seatY + 0.1, -0.02);
  bodyGroup.add(pelvis);

  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.56), pantsMat);
    thigh.position.set(side * 0.2, seatY + 0.08, 0.3);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.54, 0.28), pantsMat);
    shin.position.set(side * 0.2, seatY - 0.24, 0.5);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.42), shoeMat);
    shoe.position.set(side * 0.2, seatY - 0.54, 0.58);
    bodyGroup.add(thigh, shin, shoe);
  }

  // Torso (slightly taller & broader for Dad, cozy cardigan collar for Mom)
  const torsoH = isDad ? 0.92 : 0.86;
  const torsoW = isDad ? 0.88 : 0.78;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, torsoH, 0.46), shirtMat);
  torso.position.set(0, seatY + 0.2 + torsoH / 2, -0.02);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 0.52, 0.16, 0.48), accentMat);
  collar.position.set(0, seatY + 0.2 + torsoH - 0.06, -0.01);
  bodyGroup.add(torso, collar);

  // Head Group with expressive Roblox face texture, glasses (Dad), or warm bob hair (Mom)
  const headGroup = new THREE.Group();
  const neckY = seatY + 0.2 + torsoH;
  headGroup.position.set(0, neckY, -0.02);
  bodyGroup.add(headGroup);

  const headCube = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.66), skinMat);
  headCube.position.y = 0.35;
  headGroup.add(headCube);

  const faceTex = createExpressiveFaceOverlayTexture(
    maxAnisotropy,
    isDad ? 'face_cool' : 'face_happy',
  );
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.56),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true }),
  );
  facePlane.position.set(0, 0.34, 0.34);
  headGroup.add(facePlane);

  if (isDad) {
    // Neat dark hair + classic designer rectangular glasses
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.7), hairMat);
    hairTop.position.set(0, 0.69, -0.02);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.48, 0.16), hairMat);
    hairBack.position.set(0, 0.45, -0.32);
    const glassMat = makeMat('#0F172A', 0.25, 0.65);
    const lensMat = makeMat('#E0F2FE', 0.1, 0.2, { transparent: true, opacity: 0.45 });
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.05), glassMat);
    frameL.position.set(-0.15, 0.37, 0.36);
    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.05), glassMat);
    frameR.position.set(0.15, 0.37, 0.36);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.05), glassMat);
    bridge.position.set(0, 0.39, 0.36);
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), lensMat);
    lensL.position.set(-0.15, 0.37, 0.365);
    const lensR = lensL.clone();
    lensR.position.x = 0.15;
    headGroup.add(hairTop, hairBack, frameL, frameR, bridge, lensL, lensR);
  } else {
    // Stylish warm shoulder-length bob hair with cute gold hairpin
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.74), hairMat);
    hairTop.position.set(0, 0.68, -0.02);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.74, 0.22), hairMat);
    hairBack.position.set(0, 0.36, -0.31);
    const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.5), hairMat);
    hairSideL.position.set(-0.36, 0.36, -0.08);
    const hairSideR = hairSideL.clone();
    hairSideR.position.x = 0.36;
    const hairpin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), makeMat('#FACC15', 0.25, 0.8));
    hairpin.position.set(0.26, 0.56, 0.32);
    headGroup.add(hairTop, hairBack, hairSideL, hairSideR, hairpin);
  }

  // Arms poised for live animation (Dad typing forward; Mom holding & scrolling smartphone)
  const shoulderY = neckY - 0.14;
  const shoulderX = torsoW / 2 + 0.14;

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-shoulderX, shoulderY, 0);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(shoulderX, shoulderY, 0);
  bodyGroup.add(leftArmPivot, rightArmPivot);

  const buildSeatedArm = (pivot: THREE.Group) => {
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.26), shirtMat);
    sleeve.position.set(0, -0.14, 0.06);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.2, 0.52), skinMat);
    forearm.position.set(0, -0.26, 0.34);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.2), skinMat);
    hand.position.set(0, -0.26, 0.64);
    pivot.add(sleeve, forearm, hand);
  };
  buildSeatedArm(leftArmPivot);
  buildSeatedArm(rightArmPivot);

  let phoneGroup: THREE.Group | undefined;
  let phoneScreenMat: THREE.MeshStandardMaterial | undefined;

  if (isDad) {
    // Angle Dad's hands slightly inward over the keyboard
    leftArmPivot.rotation.set(0.08, 0.22, 0);
    rightArmPivot.rotation.set(0.08, -0.22, 0);
  } else {
    // Mom cradles a glowing 3D Smartphone in her left hand and scrolls with her right hand
    leftArmPivot.rotation.set(-0.18, 0.36, 0);
    rightArmPivot.rotation.set(-0.16, -0.34, 0);

    phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.18, -0.22, 0.68);
    phoneGroup.rotation.set(-0.52, -0.25, 0.08);

    const phoneCase = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.4, 0.045),
      makeMat('#1E293B', 0.3, 0.65),
    );
    phoneScreenMat = makeMat('#E0F2FE', 0.12, 0.1, {
      emissive: '#38BDF8',
      emissiveIntensity: 0.95,
    });
    const phoneScreen = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.052), phoneScreenMat);
    const homeDot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.056), makeMat('#FFFFFF', 0.3));
    homeDot.position.y = -0.15;
    phoneGroup.add(phoneCase, phoneScreen, homeDot);
    leftArmPivot.add(phoneGroup);
  }

  const label = createNameplateSprite(
    isDad ? 'Papa (Dad)' : 'Mama (Mom)',
    isDad ? '#93C5FD' : '#FBCFE8',
    'rgba(15, 23, 42, 0.92)',
    2.1,
    {
      kind: 'npc',
      ownerId: isDad ? 'home_dad' : 'home_mom',
      showRadius: 12.0,
    },
  );
  label.position.set(0, neckY + 1.18, 0);
  bodyGroup.add(label);

  setShadow(root, true, true);
  return {
    root,
    memberId,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    phoneScreenMat,
    phoneGroup,
  };
}

