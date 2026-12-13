import * as THREE from 'three';
import { WorldRegionId } from '../types/game';
import { createSkyGradientTexture } from './textures';

export interface RegionAtmospherePreset {
  zenith: string;
  midSky: string;
  horizon: string;
  sunGlow: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunOffset: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  ambientIntensity: number;
}

export const REGION_ATMOSPHERES: Record<WorldRegionId, RegionAtmospherePreset> = {
  spawn_island: {
    zenith: '#2563EB',
    midSky: '#60A5FA',
    horizon: '#FDE68A',
    sunGlow: '#FDBA74',
    fogColor: '#C5E3F6',
    fogNear: 920,
    fogFar: 2650,
    sunColor: '#FFE4B5',
    sunIntensity: 1.42,
    sunOffset: [42, 36, 28],
    hemiSky: '#BAE6FD',
    hemiGround: '#3F6212',
    hemiIntensity: 0.72,
    rimColor: '#DBEAFE',
    rimIntensity: 0.28,
    ambientIntensity: 0.22,
  },
  emerald_river: {
    zenith: '#0369A1',
    midSky: '#38BDF8',
    horizon: '#FEF3C7',
    sunGlow: '#FCD34D',
    fogColor: '#BDE9DF',
    fogNear: 940,
    fogFar: 2700,
    sunColor: '#FDE68A',
    sunIntensity: 1.4,
    sunOffset: [44, 34, 24],
    hemiSky: '#A7F3D0',
    hemiGround: '#365314',
    hemiIntensity: 0.75,
    rimColor: '#CCFBF1',
    rimIntensity: 0.3,
    ambientIntensity: 0.22,
  },
  metro_town: {
    zenith: '#1E40AF',
    midSky: '#60A5FA',
    horizon: '#FED7AA',
    sunGlow: '#FDBA74',
    fogColor: '#CBD8EE',
    fogNear: 980,
    fogFar: 2800,
    sunColor: '#FFEDD5',
    sunIntensity: 1.38,
    sunOffset: [38, 36, 30],
    hemiSky: '#BFDBFE',
    hemiGround: '#475569',
    hemiIntensity: 0.74,
    rimColor: '#E0E7FF',
    rimIntensity: 0.32,
    ambientIntensity: 0.24,
  },
  sky_citadel: {
    zenith: '#1D4ED8',
    midSky: '#60A5FA',
    horizon: '#FEF08A',
    sunGlow: '#FDE047',
    fogColor: '#D8E8FA',
    fogNear: 1080,
    fogFar: 2950,
    sunColor: '#FEF08A',
    sunIntensity: 1.5,
    sunOffset: [48, 40, 26],
    hemiSky: '#FEF3C7',
    hemiGround: '#64748B',
    hemiIntensity: 0.78,
    rimColor: '#E0E7FF',
    rimIntensity: 0.36,
    ambientIntensity: 0.24,
  },
};

export interface GlobalAtmosphereRig {
  sunLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  ambientLight: THREE.AmbientLight;
  skyDome: THREE.Mesh;
  sunDisc: THREE.Mesh;
  skyTextures: Record<WorldRegionId, THREE.CanvasTexture>;
  outdoorFog: THREE.Fog;
  indoorFog: THREE.Fog;
  indoorBg: THREE.Color;
  sunOffset: THREE.Vector3;
  dispose: () => void;
}

export function createGlobalAtmosphere(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
): GlobalAtmosphereRig {
  const hemiLight = new THREE.HemisphereLight('#BAE6FD', '#3F6212', 0.72);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight('#FFF7ED', 0.22);
  scene.add(ambientLight);

  // Warm Golden Afternoon Sun (primary shadow caster)
  const sunLight = new THREE.DirectionalLight('#FFE4B5', 1.42);
  sunLight.position.set(26, 21, 18);
  sunLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -64;
    sunLight.shadow.camera.right = 64;
    sunLight.shadow.camera.top = 64;
    sunLight.shadow.camera.bottom = -64;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 220;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    sunLight.shadow.radius = 3;
  }
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Soft opposite cool rim fill light (no shadow cost, keeps dark sides rich & legible)
  const rimLight = new THREE.DirectionalLight('#DBEAFE', 0.28);
  rimLight.position.set(-22, 14, -18);
  scene.add(rimLight);

  // Pre-generate procedural gradient sky dome textures for all 4 Rank regions
  const skyTextures = {
    spawn_island: createSkyGradientTexture(
      REGION_ATMOSPHERES.spawn_island.zenith,
      REGION_ATMOSPHERES.spawn_island.midSky,
      REGION_ATMOSPHERES.spawn_island.horizon,
      REGION_ATMOSPHERES.spawn_island.sunGlow,
    ),
    emerald_river: createSkyGradientTexture(
      REGION_ATMOSPHERES.emerald_river.zenith,
      REGION_ATMOSPHERES.emerald_river.midSky,
      REGION_ATMOSPHERES.emerald_river.horizon,
      REGION_ATMOSPHERES.emerald_river.sunGlow,
    ),
    metro_town: createSkyGradientTexture(
      REGION_ATMOSPHERES.metro_town.zenith,
      REGION_ATMOSPHERES.metro_town.midSky,
      REGION_ATMOSPHERES.metro_town.horizon,
      REGION_ATMOSPHERES.metro_town.sunGlow,
    ),
    sky_citadel: createSkyGradientTexture(
      REGION_ATMOSPHERES.sky_citadel.zenith,
      REGION_ATMOSPHERES.sky_citadel.midSky,
      REGION_ATMOSPHERES.sky_citadel.horizon,
      REGION_ATMOSPHERES.sky_citadel.sunGlow,
    ),
  };

  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTextures.spawn_island,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2700, 24, 16), skyMat);
  skyDome.renderOrder = -2;
  scene.add(skyDome);

  // Warm Glowing Afternoon Sun Disc in the sky
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(78, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#FEF3C7',
      fog: false,
    }),
  );
  sunDisc.renderOrder = -1;
  scene.add(sunDisc);

  const outdoorFog = new THREE.Fog('#C5E3F6', 920, 2650);
  const indoorFog = new THREE.Fog('#EFE8DC', 46, 110);
  const indoorBg = new THREE.Color('#EFE8DC');
  const sunOffset = new THREE.Vector3(42, 36, 28);

  return {
    sunLight,
    rimLight,
    hemiLight,
    ambientLight,
    skyDome,
    sunDisc,
    skyTextures,
    outdoorFog,
    indoorFog,
    indoorBg,
    sunOffset,
    dispose: () => {
      Object.values(skyTextures).forEach((t) => t.dispose());
      skyDome.geometry.dispose();
      (skyDome.material as THREE.Material).dispose();
      sunDisc.geometry.dispose();
      (sunDisc.material as THREE.Material).dispose();
    },
  };
}

export function applyRegionAtmosphere(
  scene: THREE.Scene,
  atmo: GlobalAtmosphereRig,
  regionId: WorldRegionId,
  isOutside: boolean,
): void {
  const preset = REGION_ATMOSPHERES[regionId];

  if (isOutside) {
    atmo.sunLight.color.set(preset.sunColor);
    atmo.sunLight.intensity = preset.sunIntensity;
    atmo.sunOffset.set(...preset.sunOffset);

    atmo.hemiLight.color.set(preset.hemiSky);
    atmo.hemiLight.groundColor.set(preset.hemiGround);
    atmo.hemiLight.intensity = preset.hemiIntensity;

    atmo.rimLight.color.set(preset.rimColor);
    atmo.rimLight.intensity = preset.rimIntensity;
    atmo.ambientLight.intensity = preset.ambientIntensity;

    atmo.outdoorFog.color.set(preset.fogColor);
    atmo.outdoorFog.near = preset.fogNear;
    atmo.outdoorFog.far = preset.fogFar;

    const skyMat = atmo.skyDome.material as THREE.MeshBasicMaterial;
    if (skyMat.map !== atmo.skyTextures[regionId]) {
      skyMat.map = atmo.skyTextures[regionId];
      skyMat.needsUpdate = true;
    }
    (atmo.sunDisc.material as THREE.MeshBasicMaterial).color.set(
      regionId === 'sky_citadel' ? '#FDE047' : '#FEF3C7',
    );
    atmo.skyDome.visible = true;
    atmo.sunDisc.visible = true;
    scene.background = new THREE.Color(preset.fogColor);
    scene.fog = atmo.outdoorFog;
  } else {
    // Bright, warm, cozy indoor lighting with warm cream room backdrop
    atmo.sunLight.color.set('#FFFBEB');
    atmo.sunLight.intensity = 1.25;
    atmo.sunOffset.set(9, 20, 11);
    atmo.hemiLight.color.set('#FFF7ED');
    atmo.hemiLight.groundColor.set('#D6B898');
    atmo.hemiLight.intensity = 1.05;
    atmo.rimLight.color.set('#E0F2FE');
    atmo.rimLight.intensity = 0.36;
    atmo.ambientLight.intensity = 0.45;
    atmo.skyDome.visible = false;
    atmo.sunDisc.visible = false;
    scene.background = atmo.indoorBg;
    scene.fog = atmo.indoorFog;
  }
}

export function syncAtmosphereToPlayer(
  atmo: GlobalAtmosphereRig,
  playerWx: number,
  playerWz: number,
  isOutside: boolean,
  playerWy = 0,
): void {
  atmo.sunLight.position.set(
    playerWx + atmo.sunOffset.x,
    playerWy + atmo.sunOffset.y,
    playerWz + atmo.sunOffset.z,
  );
  atmo.sunLight.target.position.set(playerWx, playerWy, playerWz);
  atmo.sunLight.target.updateMatrixWorld();

  if (isOutside) {
    atmo.skyDome.position.set(playerWx, playerWy * 0.25, playerWz);
    // Position glowing sun disc far in the sky along the afternoon sun vector
    const dirLen = Math.max(1, atmo.sunOffset.length());
    const skyDist = 2150;
    atmo.sunDisc.position.set(
      playerWx + (atmo.sunOffset.x / dirLen) * skyDist,
      Math.max(220, playerWy + (atmo.sunOffset.y / dirLen) * skyDist),
      playerWz + (atmo.sunOffset.z / dirLen) * skyDist,
    );
  }
}
