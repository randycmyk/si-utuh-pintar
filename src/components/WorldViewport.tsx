import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { renderMinimapScene, renderWorldScene } from '../canvas/renderers';
import {
  BRIDGE,
  CHEST,
  InteractTarget,
  NPCEntity,
  Particle,
  PersistedGameState,
  RIVER,
  SHOP_BUILDING,
  TREES,
  WORLD_H,
  WORLD_W,
} from '../types/game';
import { AudioMgr } from '../utils/audio';
import { computeActiveBuffs } from '../utils/buffs';

export interface WorldViewportHandle {
  spawnBurst: (target: 'until' | 'bridge' | 'chest', color: string, count?: number) => void;
  resetJoystick: () => void;
}

interface WorldViewportProps {
  state: PersistedGameState;
  paused: boolean;
  dialogOpen: boolean;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onInteract: (target: InteractTarget) => void;
}

export const WorldViewport = React.forwardRef<WorldViewportHandle, WorldViewportProps>(
  ({ state, paused, dialogOpen, minimapRef, onInteract }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const joyZoneRef = useRef<HTMLDivElement | null>(null);
    const joyKnobRef = useRef<HTMLDivElement | null>(null);

    const [interactTarget, setInteractTarget] = useState<InteractTarget | null>(null);

    // Keep fresh props in refs for 60fps loop
    const stateRef = useRef(state);
    const pausedRef = useRef(paused);
    const dialogOpenRef = useRef(dialogOpen);
    const onInteractRef = useRef(onInteract);
    const currentTargetRef = useRef<InteractTarget | null>(null);

    stateRef.current = state;
    pausedRef.current = paused;
    dialogOpenRef.current = dialogOpen;
    onInteractRef.current = onInteract;

    // Mutable world entities
    const playerRef = useRef({
      x: 420,
      y: 560,
      speed: 185,
      walkPhase: 0,
      facingX: 1,
      stepTimer: 0,
    });

    const untilBotRef = useRef({ x: 375, y: 545, walkPhase: 0 });

    const missionNPCRef = useRef<NPCEntity>({
      id: 'officer_bob',
      name: 'Officer Bob',
      x: 865,
      y: 550,
      shirtColor: '#2563EB',
      skinColor: '#FDBA74',
      hatColor: '#1E3A8A',
      isMissionNPC: true,
      isMoving: false,
      walkPhase: 0,
    });

    const roamingBotsRef = useRef<NPCEntity[]>([
      {
        name: 'Bot Maya',
        x: 510,
        y: 440,
        homeX: 510,
        homeY: 440,
        tx: 560,
        ty: 470,
        shirtColor: '#EC4899',
        skinColor: '#FED7AA',
        hatColor: '#7C3AED',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
      },
      {
        name: 'Bot Rafi',
        x: 350,
        y: 740,
        homeX: 350,
        homeY: 740,
        tx: 430,
        ty: 710,
        shirtColor: '#10B981',
        skinColor: '#FDBA74',
        hatColor: '#0F172A',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
      },
      {
        name: 'Bot Leo',
        x: 690,
        y: 760,
        homeX: 690,
        homeY: 760,
        tx: 640,
        ty: 690,
        shirtColor: '#F59E0B',
        skinColor: '#FFEDD5',
        hatColor: '#92400E',
        isMissionNPC: false,
        isMoving: true,
        walkPhase: 0,
        wait: 0,
      },
    ]);

    const particlesRef = useRef<Particle[]>([]);
    const keysRef = useRef<Record<string, boolean>>({});
    const joyRef = useRef({ active: false, dx: 0, dy: 0, pointerId: null as number | null });

    const resetJoystick = () => {
      joyRef.current.active = false;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
      joyRef.current.pointerId = null;
      if (joyKnobRef.current) {
        joyKnobRef.current.style.transform = 'translate(0px, 0px)';
      }
    };

    useImperativeHandle(ref, () => ({
      spawnBurst(target, color, count = 24) {
        let x = untilBotRef.current.x;
        let y = untilBotRef.current.y;
        if (target === 'bridge') {
          x = BRIDGE.x + BRIDGE.w / 2;
          y = BRIDGE.y + BRIDGE.h / 2;
        } else if (target === 'chest') {
          x = CHEST.x;
          y = CHEST.y;
        }
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 40 + Math.random() * 110;
          particlesRef.current.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.7 + Math.random() * 0.6,
            color,
            size: 4 + Math.random() * 4,
          });
        }
      },
      resetJoystick,
    }));

    // Reset joystick when dialog opens or paused
    useEffect(() => {
      if (paused || dialogOpen) {
        resetJoystick();
        keysRef.current = {};
      }
    }, [paused, dialogOpen]);

    // Keyboard controls
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
        keysRef.current[e.code] = true;
        if (
          (e.code === 'Space' || e.code === 'Enter') &&
          !pausedRef.current &&
          !dialogOpenRef.current &&
          currentTargetRef.current
        ) {
          e.preventDefault();
          onInteractRef.current(currentTargetRef.current);
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        keysRef.current[e.code] = false;
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }, []);

    // Main 60fps canvas loop + resize handler
    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = container.clientWidth;
        const h = container.clientHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      window.addEventListener('resize', resize);

      const isBlocked = (nx: number, ny: number): boolean => {
        if (nx < 35 || nx > WORLD_W - 35 || ny < 45 || ny > WORLD_H - 35) return true;

        if (
          nx > SHOP_BUILDING.x - 14 &&
          nx < SHOP_BUILDING.x + SHOP_BUILDING.w + 14 &&
          ny > SHOP_BUILDING.y - 10 &&
          ny < SHOP_BUILDING.y + SHOP_BUILDING.h + 6
        ) {
          return true;
        }

        if (nx > RIVER.x - 10 && nx < RIVER.x + RIVER.w + 10) {
          const onBridgeY = ny > BRIDGE.y + 12 && ny < BRIDGE.y + BRIDGE.h - 12;
          if (!onBridgeY || !stateRef.current.bridgeRepaired) {
            return true;
          }
        }

        for (const tr of TREES) {
          if (Math.hypot(nx - tr.x, ny - tr.y) < 26) return true;
        }

        return false;
      };

      let animId = 0;
      let lastTs = performance.now();

      const loop = (ts: number) => {
        const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
        lastTs = ts;
        const timeSec = ts * 0.001;

        const player = playerRef.current;
        const untilBot = untilBotRef.current;
        const missionNPC = missionNPCRef.current;
        const roamingBots = roamingBotsRef.current;
        const st = stateRef.current;

        if (!pausedRef.current && !dialogOpenRef.current) {
          let ix = joyRef.current.dx;
          let iy = joyRef.current.dy;
          const k = keysRef.current;
          if (k['ArrowLeft'] || k['KeyA']) ix -= 1;
          if (k['ArrowRight'] || k['KeyD']) ix += 1;
          if (k['ArrowUp'] || k['KeyW']) iy -= 1;
          if (k['ArrowDown'] || k['KeyS']) iy += 1;

          const mag = Math.hypot(ix, iy);
          if (mag > 0.08) {
            const activeBuffs = computeActiveBuffs(st.equippedLoadout, st.rankIndex);
            const effectiveSpeed = player.speed * (1 + activeBuffs.speedBonusPct / 100);
            const norm = mag > 1 ? 1 / mag : 1;
            const vx = ix * norm * effectiveSpeed;
            const vy = iy * norm * effectiveSpeed;
            const nx = player.x + vx * dt;
            const ny = player.y + vy * dt;

            if (!isBlocked(nx, player.y)) player.x = nx;
            if (!isBlocked(player.x, ny)) player.y = ny;

            player.facingX = ix;
            player.walkPhase += dt * (11 * (1 + activeBuffs.speedBonusPct / 200));
            player.stepTimer += dt;
            if (player.stepTimer > 0.32 / (1 + activeBuffs.speedBonusPct / 180)) {
              player.stepTimer = 0;
              AudioMgr.playSFX('step');
              if (st.equippedLoadout.shoes === 'shoes_rocket') {
                particlesRef.current.push({
                  x: player.x + (Math.random() - 0.5) * 10,
                  y: player.y + 18,
                  vx: -vx * 0.25 + (Math.random() - 0.5) * 20,
                  vy: -vy * 0.25 + (Math.random() - 0.5) * 20,
                  life: 0.35,
                  color: Math.random() > 0.5 ? '#38BDF8' : '#FACC15',
                  size: 4,
                });
              }
            }
          } else {
            player.walkPhase = 0;
          }

          // Until smoothly follows Kenzo
          const targetUntilX = player.x - (player.facingX >= 0 ? 48 : -48);
          const targetUntilY = player.y - 12;
          const udx = targetUntilX - untilBot.x;
          const udy = targetUntilY - untilBot.y;
          untilBot.x += udx * Math.min(1, dt * 4.5);
          untilBot.y += udy * Math.min(1, dt * 4.5);
          if (Math.hypot(udx, udy) > 4) {
            untilBot.walkPhase += dt * 10;
          } else {
            untilBot.walkPhase = 0;
          }

          // Roaming villagers
          for (const bot of roamingBots) {
            if ((bot.wait ?? 0) > 0) {
              bot.wait = (bot.wait ?? 0) - dt;
              bot.isMoving = false;
              continue;
            }
            const dx = (bot.tx ?? bot.x) - bot.x;
            const dy = (bot.ty ?? bot.y) - bot.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 6) {
              bot.wait = 1.2 + Math.random() * 2.2;
              bot.tx = (bot.homeX ?? bot.x) + (Math.random() - 0.5) * 180;
              bot.ty = (bot.homeY ?? bot.y) + (Math.random() - 0.5) * 150;
            } else {
              bot.isMoving = true;
              bot.x += (dx / dist) * 42 * dt;
              bot.y += (dy / dist) * 42 * dt;
              bot.walkPhase += dt * 7;
            }
          }

          // Proximity check
          let nearest: InteractTarget | null = null;
          if (Math.hypot(player.x - missionNPC.x, player.y - missionNPC.y) < 88) {
            nearest = { type: 'mission_npc', label: 'Bicara: Officer Bob' };
          } else if (Math.hypot(player.x - SHOP_BUILDING.doorX, player.y - SHOP_BUILDING.doorY) < 72) {
            nearest = { type: 'shop', label: 'Enter LexBux Shop' };
          } else if (Math.hypot(player.x - CHEST.x, player.y - CHEST.y) < 65 && !st.chestOpened) {
            nearest = { type: 'chest', label: 'Open Explorer Chest' };
          } else if (
            Math.hypot(player.x - (BRIDGE.x + 20), player.y - (BRIDGE.y + BRIDGE.h / 2)) < 75 &&
            !st.bridgeRepaired
          ) {
            nearest = { type: 'bridge', label: 'Inspect Bridge' };
          }

          const prev = currentTargetRef.current;
          if (prev?.type !== nearest?.type || prev?.label !== nearest?.label) {
            currentTargetRef.current = nearest;
            setInteractTarget(nearest);
          }
        }

        // Update particles even while celebrating
        particlesRef.current = particlesRef.current.filter((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          return p.life > 0;
        });

        renderWorldScene({
          ctx,
          viewW: container.clientWidth,
          viewH: container.clientHeight,
          timeSec,
          dialogOpen: dialogOpenRef.current,
          player,
          untilBot,
          missionNPC,
          roamingBots,
          particles: particlesRef.current,
          rankIndex: st.rankIndex,
          equippedLoadout: st.equippedLoadout,
          bridgeRepaired: st.bridgeRepaired,
          chestOpened: st.chestOpened,
        });

        if (minimapRef.current) {
          const mCtx = minimapRef.current.getContext('2d');
          if (mCtx) {
            renderMinimapScene(mCtx, player, missionNPC, roamingBots, st.bridgeRepaired);
          }
        }

        animId = requestAnimationFrame(loop);
      };

      animId = requestAnimationFrame(loop);
      return () => {
        window.removeEventListener('resize', resize);
        cancelAnimationFrame(animId);
      };
    }, [minimapRef]);

    // Virtual Joystick pointer handlers
    const updateJoystick = (clientX: number, clientY: number) => {
      const zone = joyZoneRef.current;
      const knob = joyKnobRef.current;
      if (!zone || !knob) return;
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = 36;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      joyRef.current.dx = dx / maxR;
      joyRef.current.dy = dy / maxR;
    };

    const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      joyRef.current.active = true;
      joyRef.current.pointerId = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateJoystick(e.clientX, e.clientY);
    };

    const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!joyRef.current.active || e.pointerId !== joyRef.current.pointerId) return;
      e.preventDefault();
      updateJoystick(e.clientX, e.clientY);
    };

    return (
      <div ref={containerRef} className="relative h-full w-full overflow-hidden">
        <canvas ref={canvasRef} className="block h-full w-full touch-none" />

        {/* Virtual Joystick (Hidden when dialog is open) */}
        {!dialogOpen && (
          <div
            ref={joyZoneRef}
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            aria-label="Movement Joystick"
            className="absolute bottom-6 left-5 z-25 flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-white/30 bg-slate-950/45 shadow-lg backdrop-blur-[2px]"
          >
            <div
              ref={joyKnobRef}
              className="pointer-events-none h-12 w-12 rounded-full border-2 border-white bg-gradient-to-br from-sky-400 to-blue-600 shadow-md"
            />
          </div>
        )}

        {/* Proximity Interact Button */}
        {!dialogOpen && interactTarget && (
          <button
            type="button"
            onClick={() => onInteract(interactTarget)}
            className="animate-pulse-pop absolute right-5 bottom-8 z-25 inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-yellow-200 bg-gradient-to-b from-amber-500 to-orange-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_5px_0_#9a3412,0_10px_24px_rgba(234,88,12,0.45)] active:scale-95"
          >
            <MessageSquare className="h-4 w-4" />
            <span>{interactTarget.label}</span>
          </button>
        )}
      </div>
    );
  },
);

WorldViewport.displayName = 'WorldViewport';
