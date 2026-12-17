import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getAvatarAppearanceSignature } from '../data/starterAvatar';
import {
  createKenzoModel,
  createUntilModel,
  KenzoRig,
  UntilRig,
  updateKenzoVfxAnimations,
  updateUntilAnimation,
} from '../three/models';
import { EquippedLoadout } from '../types/game';

interface LobbyAvatar3DProps {
  loadout: EquippedLoadout;
  rankIndex: number;
  displayName?: string;
  showUntil?: boolean;
  viewSide?: 'front' | 'back';
  rotateNonce?: number;
  disableAutoTurntable?: boolean;
  hideHint?: boolean;
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function disposeGroup(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (obj as THREE.Mesh | THREE.Sprite).material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
        m.dispose();
      });
    } else if (mat) {
      if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
      mat.dispose();
    }
  });
}

function getLoadoutSignature(loadout: EquippedLoadout, displayName = 'Explorer'): string {
  return `${displayName}|${getAvatarAppearanceSignature(loadout)}`;
}

/**
 * Interactive Three.js 3D Avatar Showcase for the Main Lobby & LexBux Shop Try-On Preview.
 * Uses the exact same createKenzoModel + updateKenzoVfxAnimations as the 3D exploration world
 * so every sculpted face, body proportion, hairstyle, costume, and Sultan VFX matches 1:1.
 */
export const LobbyAvatar3D: React.FC<LobbyAvatar3DProps> = ({
  loadout,
  rankIndex,
  displayName = 'Explorer',
  showUntil = true,
  viewSide = 'front',
  rotateNonce = 0,
  disableAutoTurntable = false,
  hideHint = false,
  className = 'h-44 w-full',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const loadoutRef = useRef(loadout);
  const rankRef = useRef(rankIndex);
  const displayNameRef = useRef(displayName);
  const showUntilRef = useRef(showUntil);
  const disableAutoTurntableRef = useRef(disableAutoTurntable);
  const syncNowRef = useRef<(() => void) | null>(null);
  loadoutRef.current = loadout;
  rankRef.current = rankIndex;
  displayNameRef.current = displayName;
  showUntilRef.current = showUntil;
  disableAutoTurntableRef.current = disableAutoTurntable;

  // Immediately synchronize 3D Kenzo meshes whenever loadout, name, or rank changes (Try-On / Starter / Equip)
  useEffect(() => {
    syncNowRef.current?.();
  }, [loadout, rankIndex, displayName, showUntil]);

  // Interactive drag-to-rotate & controlled front/back rotation state
  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    targetYaw: viewSide === 'back' ? Math.PI + 0.22 : 0.12,
    currentYaw: viewSide === 'back' ? Math.PI + 0.22 : 0.12,
    userRotatedAt: 0,
  });

  useEffect(() => {
    const desiredBase = viewSide === 'back' ? Math.PI + 0.22 : 0.12;
    const curr = dragRef.current.targetYaw;
    const twoPi = Math.PI * 2;
    const diff = ((((desiredBase - curr) % twoPi) + Math.PI * 3) % twoPi) - Math.PI;
    dragRef.current.targetYaw = curr + diff;
    dragRef.current.userRotatedAt = performance.now();
  }, [viewSide, rotateNonce]);

  useEffect(() => {
    const container = containerRef.current;
    const mount = mountRef.current;
    if (!container || !mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.9;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60,
    );

    // Bright Studio Lighting Rig (Ambient + Hemisphere + Key + Front Fill + Dual Rim)
    const ambient = new THREE.AmbientLight('#FFFFFF', 0.85);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight('#F0F9FF', '#1E3A8A', 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFBEB', 2.15);
    keyLight.position.set(4.5, 7.5, 6.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.left = -3.5;
      keyLight.shadow.camera.right = 3.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -1.5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.25);
    rimLight.position.set(-4.5, 4.5, -5.0);
    scene.add(rimLight);

    const warmRimLight = new THREE.DirectionalLight('#FFD700', 0.85);
    warmRimLight.position.set(5.2, 4.0, -4.5);
    scene.add(warmRimLight);

    const frontFillLight = new THREE.DirectionalLight('#FFFFFF', 0.85);
    frontFillLight.position.set(-2.4, 2.2, 5.6);
    scene.add(frontFillLight);

    // Grounded miniature Spawn Island pedestal
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const grassPad = new THREE.Mesh(
      new THREE.CylinderGeometry(showUntilRef.current ? 2.15 : 1.38, showUntilRef.current ? 2.05 : 1.3, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.72, metalness: 0.04 }),
    );
    grassPad.position.y = -0.12;
    grassPad.receiveShadow = true;
    const dirtBase = new THREE.Mesh(
      new THREE.CylinderGeometry(showUntilRef.current ? 2.02 : 1.28, showUntilRef.current ? 1.72 : 1.05, 0.34, 24),
      new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.88, metalness: 0.02 }),
    );
    dirtBase.position.y = -0.4;
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(showUntilRef.current ? 2.15 : 1.38, 0.035, 8, 36),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0EA5E9',
        emissiveIntensity: 0.7,
        roughness: 0.3,
      }),
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -0.01;
    stageGroup.add(grassPad, dirtBase, rimRing);

    // Character holders
    const kenzoHolder = new THREE.Group();
    kenzoHolder.position.set(showUntilRef.current ? -0.62 : 0, 0, 0);
    stageGroup.add(kenzoHolder);

    const untilHolder = new THREE.Group();
    untilHolder.position.set(0.96, 0.14, -0.05);
    stageGroup.add(untilHolder);

    // Zero-allocation rising VFX spark pool for Lightning & Fire Step Aura preview
    const auraSparkGroup = new THREE.Group();
    kenzoHolder.add(auraSparkGroup);
    const sparkGeo = new THREE.OctahedronGeometry(0.065, 0);
    const sparkCyanMat = new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.9 });
    const sparkFireMat = new THREE.MeshBasicMaterial({ color: '#FB923C', transparent: true, opacity: 0.9 });
    const sparkGoldMat = new THREE.MeshBasicMaterial({ color: '#FACC15', transparent: true, opacity: 0.95 });
    const auraSparks: Array<{ mesh: THREE.Mesh; angle: number; speed: number; radius: number; phase: number }> = [];
    for (let i = 0; i < 12; i++) {
      const mat = i % 3 === 0 ? sparkCyanMat : i % 3 === 1 ? sparkFireMat : sparkGoldMat;
      const mesh = new THREE.Mesh(sparkGeo, mat);
      auraSparkGroup.add(mesh);
      auraSparks.push({
        mesh,
        angle: (i / 12) * Math.PI * 2,
        speed: 1.45 + (i % 4) * 0.28,
        radius: 0.52 + (i % 3) * 0.14,
        phase: (i * 0.37) % 1,
      });
    }
    auraSparkGroup.visible = false;

    let kenzoRig: KenzoRig | null = null;
    let builtKenzoSig = '';
    let untilRig: UntilRig | null = null;
    let builtUntilRank = -1;

    const syncModels = () => {
      const sig = getLoadoutSignature(loadoutRef.current, displayNameRef.current);
      if (sig !== builtKenzoSig || !kenzoRig) {
        while (kenzoHolder.children.length > 0) {
          const oldChild = kenzoHolder.children[0];
          kenzoHolder.remove(oldChild);
          disposeGroup(oldChild);
          oldChild.clear();
        }
        kenzoRig = createKenzoModel(
          loadoutRef.current,
          null,
          maxAnisotropy,
          false,
          displayNameRef.current,
        );
        kenzoHolder.add(kenzoRig.root);
        builtKenzoSig = sig;
      }

      auraSparkGroup.visible = loadoutRef.current.auraVfx === 'vfx_step_aura';

      if (showUntilRef.current) {
        untilHolder.visible = true;
        if (rankRef.current !== builtUntilRank || !untilRig) {
          if (untilRig) {
            untilHolder.remove(untilRig.root);
            disposeGroup(untilRig.root);
          }
          untilRig = createUntilModel(rankRef.current, maxAnisotropy, false, {
            enableAuraLight: true,
          });
          untilHolder.add(untilRig.root);
          builtUntilRank = rankRef.current;
        }
      } else {
        untilHolder.visible = false;
      }
    };

    syncNowRef.current = syncModels;
    syncModels();

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let disposed = false;
    let animId = 0;
    let timerId: number | null = null;
    let lastTs = performance.now();
    let camDist = showUntilRef.current ? 5.9 : 5.5;
    let camTargetY = 1.12;

    const scheduleNext = (cb: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        animId = requestAnimationFrame(cb);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timerId = window.setTimeout(cb, 85);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
          gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        } else {
          timerId = window.setTimeout(poll, 16);
        }
      };
      timerId = window.setTimeout(poll, 16);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000 || 0.016);
      lastTs = now;
      const timeSec = now * 0.001;

      syncModels();

      // Gentle auto-turntable only when enabled (Lobby) and player isn't actively dragging
      const drag = dragRef.current;
      if (!disableAutoTurntableRef.current && !drag.dragging && now - drag.userRotatedAt > 2600) {
        drag.targetYaw = Math.sin(timeSec * 0.65) * 0.38;
      }
      drag.currentYaw = THREE.MathUtils.damp(drag.currentYaw, drag.targetYaw, 8, dt);
      kenzoHolder.rotation.y = drag.currentYaw;

      if (kenzoRig) {
        const idleBreath = Math.sin(timeSec * 2.6) * 0.03;
        kenzoRig.bodyGroup.position.y = idleBreath;
        kenzoRig.leftArmPivot.rotation.x = Math.sin(timeSec * 2.2) * 0.14;
        kenzoRig.rightArmPivot.rotation.x = -Math.sin(timeSec * 2.2) * 0.14;
        kenzoRig.leftLegPivot.rotation.x = 0;
        kenzoRig.rightLegPivot.rotation.x = 0;
        updateKenzoVfxAnimations(kenzoRig, timeSec, dt, false);

        // Animate rising lightning & fire sparks when Step Aura is active
        if (auraSparkGroup.visible) {
          for (let i = 0; i < auraSparks.length; i++) {
            const s = auraSparks[i];
            const cycle = (timeSec * s.speed * 0.55 + s.phase) % 1;
            const ang = s.angle + timeSec * 1.9;
            s.mesh.position.set(
              Math.cos(ang) * s.radius,
              0.08 + cycle * 0.95,
              Math.sin(ang) * s.radius,
            );
            const pulseScale = Math.sin(cycle * Math.PI) * 1.15;
            s.mesh.scale.setScalar(Math.max(0.01, pulseScale));
            s.mesh.rotation.y = timeSec * 4 + i;
          }
        }

        // Smoothly frame full avatar + evolved Until (from 0.7x Cadet to 1.75x Sovereign with 4 wings & dragon tail)
        const hasTallHeadgear = Boolean(
          loadoutRef.current.hat ||
            loadoutRef.current.hair === 'hair_afro' ||
            loadoutRef.current.hair === 'hair_supernova_flame' ||
            loadoutRef.current.hair === 'hair_galaxy_aurora' ||
            loadoutRef.current.face === 'face_celestial_visor' ||
            loadoutRef.current.face === 'face_dragon_mask',
        );
        const untilRank = showUntilRef.current && untilRig ? untilRig.rankIndex : 0;
        const untilExtraDist =
          showUntilRef.current
            ? untilRank >= 3
              ? 2.25
              : untilRank === 2
                ? 1.05
                : untilRank === 1
                  ? 0.35
                  : 0
            : 0;
        const untilExtraY =
          showUntilRef.current && untilRank >= 3 ? 0.34 : showUntilRef.current && untilRank === 2 ? 0.14 : 0;
        const effectiveHeight = Math.max(1.95, kenzoRig.totalHeight + (hasTallHeadgear ? 0.34 : 0.14));
        const aspectBoost = camera.aspect < 1.0 ? 1 / Math.max(0.76, camera.aspect * 0.96) : 1.0;
        const baseGoalDist =
          (showUntilRef.current ? 4.65 : 3.95) +
          effectiveHeight * (showUntilRef.current ? 0.60 : 0.72) +
          untilExtraDist;
        const goalDist = baseGoalDist * aspectBoost;
        const goalTargetY = effectiveHeight * (showUntilRef.current ? 0.45 : 0.47) + untilExtraY;
        camDist = THREE.MathUtils.damp(camDist, goalDist, 6, dt);
        camTargetY = THREE.MathUtils.damp(camTargetY, goalTargetY, 6, dt);
      }

      if (untilRig && showUntilRef.current) {
        const stageOffsetX =
          untilRig.rankIndex >= 3 ? 1.48 : untilRig.rankIndex === 2 ? 1.24 : untilRig.rankIndex === 1 ? 1.08 : 0.92;
        const stageOffsetZ =
          untilRig.rankIndex >= 3 ? -0.22 : untilRig.rankIndex === 2 ? -0.14 : -0.05;
        kenzoHolder.position.x = THREE.MathUtils.damp(
          kenzoHolder.position.x,
          untilRig.rankIndex >= 3 ? -0.92 : untilRig.rankIndex === 2 ? -0.76 : -0.62,
          6,
          dt,
        );
        untilHolder.position.set(
          stageOffsetX,
          untilRig.baseHoverY + Math.sin(timeSec * 3.4) * 0.11,
          stageOffsetZ,
        );
        untilHolder.rotation.y = -0.26 + Math.sin(timeSec * 1.4) * 0.15;
        updateUntilAnimation(untilRig, timeSec);
      }

      const camElevOffset = showUntilRef.current ? 0.46 : 0.32;
      camera.position.set(0, camTargetY + camElevOffset, camDist);
      camera.lookAt(0, camTargetY, 0);

      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    tick();

    return () => {
      disposed = true;
      syncNowRef.current = null;
      cancelAnimationFrame(animId);
      if (timerId !== null) window.clearTimeout(timerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeGroup(scene);
      envRT.dispose();
      renderer.dispose();
      mount.innerHTML = '';
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.dragging = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.userRotatedAt = performance.now();
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    const sens = e.pointerType === 'touch' ? 0.02 : 0.014;
    dragRef.current.targetYaw += dx * sens;
    dragRef.current.userRotatedAt = performance.now();
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative cursor-grab overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.22)_0%,rgba(15,23,42,0.55)_72%,rgba(2,6,23,0.8)_100%)] select-none active:cursor-grabbing ${className}`}
      style={{ touchAction: 'none' }}
      title="Drag to rotate 3D avatar"
    >
      <div ref={mountRef} className="h-full w-full" />
      {webglFailed && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-3 text-center text-xs font-semibold text-sky-200">
          3D Avatar &amp; Until Preview
        </div>
      )}
      {!hideHint && (
        <span className="pointer-events-none absolute right-2 bottom-1.5 text-[10px] font-semibold text-slate-300/75">
          Drag 360°
        </span>
      )}
    </div>
  );
};
