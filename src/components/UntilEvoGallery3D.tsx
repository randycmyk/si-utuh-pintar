import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createUntilModel,
  UntilRig,
  updateUntilAnimation,
} from '../three/models';

interface UntilEvoGallery3DProps {
  activeRankIndex: number;
  focusedStage: number | null; // null = Side-by-Side All 4 Comparison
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

function disposeObject3D(root: THREE.Object3D): void {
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

// X coordinates spaced to accommodate each physical evolution's real scale & wingspan (0.7x -> 1.0x -> 1.35x -> 1.75x)
const STAGE_POSITIONS_X = [-4.35, -2.05, 0.72, 4.15] as const;
const STAGE_RING_COLORS = ['#94A3B8', '#38BDF8', '#0EA5E9', '#FACC15'] as const;

/**
 * Single-WebGLRenderer 3D Evolution Lineup Showcase displaying all 4 physical 3D Until evolutions
 * side-by-side at true relative scale (0.7x -> 1.0x -> 1.35x -> 1.75x).
 * Locked stages render in dark silhouette mode with subtle rim lighting; dragging rotates all 4 models 360°.
 */
export const UntilEvoGallery3D: React.FC<UntilEvoGallery3DProps> = ({
  activeRankIndex,
  focusedStage,
  className = 'h-60 w-full sm:h-68',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const activeRankRef = useRef(activeRankIndex);
  const focusedStageRef = useRef(focusedStage);
  activeRankRef.current = activeRankIndex;
  focusedStageRef.current = focusedStage;

  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    targetYaw: 0.28,
    currentYaw: 0.28,
    userRotatedAt: 0,
  });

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
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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
    scene.environmentIntensity = 0.72;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      80,
    );

    // 3-Point Studio Lighting with cool cyan rim light (makes silhouettes & metallic armor pop!)
    const hemi = new THREE.HemisphereLight('#E0F2FE', '#0F172A', 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFBEB', 1.9);
    keyLight.position.set(5, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.35);
    rimLight.position.set(-6, 5, -7);
    scene.add(rimLight);

    const warmRim = new THREE.DirectionalLight('#FACC15', 0.85);
    warmRim.position.set(7, 4, -5);
    scene.add(warmRim);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Build 4 stepped showcase pedestals + 4 real 3D Until physical evolutions side-by-side
    const holders: THREE.Group[] = [];
    const rigs: UntilRig[] = [];
    const ringMeshes: THREE.Mesh[] = [];

    for (let idx = 0; idx < 4; idx++) {
      const unlocked = idx <= activeRankRef.current;
      const isCurrent = idx === activeRankRef.current;
      const px = STAGE_POSITIONS_X[idx];
      const pedRadius = idx === 0 ? 0.65 : idx === 1 ? 0.86 : idx === 2 ? 1.12 : 1.52;

      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(pedRadius, pedRadius * 1.08, 0.22, 24),
        new THREE.MeshStandardMaterial({
          color: unlocked ? '#1E293B' : '#0B1220',
          roughness: 0.42,
          metalness: 0.62,
        }),
      );
      pedestal.position.set(px, -0.11, 0);
      stageGroup.add(pedestal);

      const ringColor = unlocked ? STAGE_RING_COLORS[idx] : '#334155';
      const ringMat = new THREE.MeshStandardMaterial({
        color: ringColor,
        emissive: isCurrent ? '#FACC15' : ringColor,
        emissiveIntensity: isCurrent ? 1.4 : unlocked ? 0.8 : 0.25,
        roughness: 0.2,
        metalness: 0.5,
      });
      const pedRing = new THREE.Mesh(
        new THREE.TorusGeometry(pedRadius, 0.032, 8, 32),
        ringMat,
      );
      pedRing.rotation.x = Math.PI / 2;
      pedRing.position.set(px, 0.01, 0);
      stageGroup.add(pedRing);
      ringMeshes.push(pedRing);

      const holder = new THREE.Group();
      holder.position.set(px, 0, 0);
      stageGroup.add(holder);

      const rig = createUntilModel(idx, maxAnisotropy, false, {
        silhouette: !unlocked,
        hideNameplate: true,
      });
      holder.add(rig.root);
      holders.push(holder);
      rigs.push(rig);
    }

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

    let camX = 0.05;
    let camY = 2.05;
    let camZ = 14.5;
    let lookX = 0.05;
    let lookY = 1.45;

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

      const drag = dragRef.current;
      if (!drag.dragging && now - drag.userRotatedAt > 2400) {
        // Gentle slow showcase turn so wings, back ring, and dragon tail are clearly visible
        drag.targetYaw = Math.sin(timeSec * 0.55) * 0.55;
      }
      drag.currentYaw = THREE.MathUtils.damp(drag.currentYaw, drag.targetYaw, 7, dt);

      for (let idx = 0; idx < rigs.length; idx++) {
        const rig = rigs[idx];
        const holder = holders[idx];
        const phase = idx * 1.15;
        holder.position.y = rig.baseHoverY + Math.sin(timeSec * 3.2 + phase) * 0.1;
        holder.rotation.y = drag.currentYaw;
        updateUntilAnimation(rig, timeSec, phase, false, 0);

        const ring = ringMeshes[idx];
        const focused = focusedStageRef.current === idx;
        ring.scale.setScalar(focused ? 1.07 + Math.sin(timeSec * 5) * 0.03 : 1.0);
      }

      // Compute camera framing: either full 4-stage side-by-side lineup OR smooth zoom onto selected stage
      const focus = focusedStageRef.current;
      let goalLookX = 0.05;
      let goalLookY = 1.48;
      let goalCamX = 0.05;
      let goalCamY = 2.2;
      let goalCamZ = 14.2;

      if (focus !== null && focus >= 0 && focus <= 3) {
        goalLookX = STAGE_POSITIONS_X[focus];
        goalCamX = STAGE_POSITIONS_X[focus];
        const stageCenterY = focus === 0 ? 0.65 : focus === 1 ? 1.0 : focus === 2 ? 1.35 : 1.85;
        const stageBaseZ = focus === 0 ? 3.5 : focus === 1 ? 4.8 : focus === 2 ? 6.2 : 8.5;
        const aspectScale = camera.aspect < 1.35 ? 1.35 / Math.max(0.75, camera.aspect) : 1.0;
        goalLookY = stageCenterY;
        goalCamY = stageCenterY + 0.42;
        goalCamZ = stageBaseZ * aspectScale;
      } else {
        // Full 4-stage side-by-side lineup: adapt distance to container aspect so all 4 stay framed cleanly
        const spanHalfWidth = 6.2;
        const vFovRad = THREE.MathUtils.degToRad(camera.fov);
        const hFovHalfTan = Math.tan(vFovRad * 0.5) * Math.max(0.85, camera.aspect);
        const distForWidth = spanHalfWidth / Math.max(0.32, hFovHalfTan);
        goalCamZ = Math.max(10.8, Math.min(20.5, distForWidth + 0.8));
        goalLookY = 1.45;
        goalCamY = 2.05 + (goalCamZ - 11.5) * 0.08;
      }

      camX = THREE.MathUtils.damp(camX, goalCamX, 6.5, dt);
      camY = THREE.MathUtils.damp(camY, goalCamY, 6.5, dt);
      camZ = THREE.MathUtils.damp(camZ, goalCamZ, 6.5, dt);
      lookX = THREE.MathUtils.damp(lookX, goalLookX, 6.5, dt);
      lookY = THREE.MathUtils.damp(lookY, goalLookY, 6.5, dt);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(lookX, lookY, 0);

      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      if (timerId !== null) window.clearTimeout(timerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeObject3D(scene);
      envRT.dispose();
      renderer.dispose();
      mount.innerHTML = '';
    };
  }, [activeRankIndex]);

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
    const sens = e.pointerType === 'touch' ? 0.018 : 0.012;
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
      className={`relative cursor-grab overflow-hidden rounded-2xl border border-slate-700/80 bg-[radial-gradient(ellipse_at_50%_45%,rgba(56,189,248,0.2)_0%,rgba(15,23,42,0.85)_62%,rgba(2,6,23,0.96)_100%)] select-none active:cursor-grabbing ${className}`}
      style={{ touchAction: 'none' }}
      title="Drag to rotate all 4 3D Until evolutions 360°"
    >
      <div ref={mountRef} className="h-full w-full" />
      {webglFailed && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-4 text-center text-xs font-semibold text-sky-200">
          3D Until Evolution Lineup Preview
        </div>
      )}
      <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-1.5 rounded-lg bg-slate-950/75 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-sky-200 uppercase">
        <span>
          {focusedStage === null
            ? 'Side-by-Side Scale: 0.7x → 1.0x → 1.35x → 1.75x'
            : `Inspecting Stage ${focusedStage + 1} · Drag 360°`}
        </span>
      </div>
      <span className="pointer-events-none absolute right-3 bottom-2 text-[10px] font-bold text-slate-300/80">
        Drag to Rotate 360°
      </span>
    </div>
  );
};
