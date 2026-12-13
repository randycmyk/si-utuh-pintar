import * as THREE from 'three';
import type { ChatVoiceLang } from '../utils/chatFilter';

export const CHAT_BUBBLE_DURATION_MS = 5000;

export interface ActivePlayerChatBubbleData {
  id: string;
  displayName: string;
  text: string;
  lang: ChatVoiceLang;
  isVoice: boolean;
  expiresAt: number;
}

export interface PlayerChatBubble3D {
  id: string;
  sprite: THREE.Sprite;
  texture: THREE.CanvasTexture;
  material: THREE.SpriteMaterial;
  aspect: number;
  createdAt: number;
  expiresAt: number;
}

const _bubbleWorldPos = new THREE.Vector3();
const _bubbleParentScale = new THREE.Vector3();

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else if (!current) {
      // Very long single word fallback
      let cut = word;
      while (cut.length > 4 && ctx.measureText(`${cut}…`).width > maxWidth) {
        cut = cut.slice(0, -1);
      }
      lines.push(`${cut}…`);
      if (lines.length >= maxLines) return lines;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        const last = lines[lines.length - 1];
        lines[lines.length - 1] = last.endsWith('…') ? last : `${last.slice(0, Math.max(1, last.length - 1))}…`;
        return lines;
      }
      current = word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length > 0 ? lines : ['...'];
}

/**
 * Creates a crisp, kid-friendly 3D speech bubble sprite anchored above a player's head.
 */
export function createPlayerChatBubble3D(
  data: ActivePlayerChatBubbleData,
  nowMs: number,
): PlayerChatBubble3D {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  const maxBoxW = 460;
  const padX = 24;
  const padTop = 18;
  const padBottom = 18;
  const tailH = 18;
  const headerH = 26;
  const lineH = 34;

  const bodyFont = '800 26px "Fredoka", "Nunito", Arial, sans-serif';
  const headerFont = '800 18px "Fredoka", "Nunito", Arial, sans-serif';

  ctx.font = bodyFont;
  const lines = wrapTextLines(ctx, data.text, maxBoxW - padX * 2, 3);

  let widestLine = 0;
  for (const line of lines) {
    widestLine = Math.max(widestLine, ctx.measureText(line).width);
  }

  ctx.font = headerFont;
  const voiceTag = data.isVoice ? '🎙️ ' : '💬 ';
  const langTag = data.lang === 'en-US' ? 'EN' : 'ID';
  const headerText = `${voiceTag}${data.displayName.slice(0, 16)} · ${langTag}`;
  const headerW = ctx.measureText(headerText).width;

  const boxW = Math.min(maxBoxW, Math.max(196, Math.ceil(Math.max(widestLine, headerW) + padX * 2)));
  const boxH = padTop + headerH + lines.length * lineH + padBottom;

  canvas.width = boxW + 16;
  canvas.height = boxH + tailH + 16;

  const ox = 8;
  const oy = 6;
  const r = 22;

  // Soft elevation shadow
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  // Speech bubble body + downward pointer tail
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + boxH);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(1, data.isVoice ? '#EFF6FF' : '#F8FAFC');
  ctx.fillStyle = grad;

  const cx = ox + boxW / 2;
  ctx.beginPath();
  ctx.moveTo(ox + r, oy);
  ctx.lineTo(ox + boxW - r, oy);
  ctx.quadraticCurveTo(ox + boxW, oy, ox + boxW, oy + r);
  ctx.lineTo(ox + boxW, oy + boxH - r);
  ctx.quadraticCurveTo(ox + boxW, oy + boxH, ox + boxW - r, oy + boxH);
  ctx.lineTo(cx + 14, oy + boxH);
  ctx.lineTo(cx, oy + boxH + tailH);
  ctx.lineTo(cx - 14, oy + boxH);
  ctx.lineTo(ox + r, oy + boxH);
  ctx.quadraticCurveTo(ox, oy + boxH, ox, oy + boxH - r);
  ctx.lineTo(ox, oy + r);
  ctx.quadraticCurveTo(ox, oy, ox + r, oy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp colored border
  ctx.strokeStyle = data.isVoice ? '#0284C7' : '#38BDF8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Header line (sender + mic/chat badge + language)
  ctx.font = headerFont;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = data.isVoice ? '#0369A1' : '#0F766E';
  ctx.fillText(headerText, ox + padX, oy + padTop + 10);

  // Subtle divider line
  ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.fillRect(ox + padX, oy + padTop + headerH - 4, boxW - padX * 2, 2);

  // Body lines
  ctx.font = bodyFont;
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, ox + padX, oy + padTop + headerH + 16 + i * lineH);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 1,
    depthTest: true,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0);
  sprite.renderOrder = 22;

  return {
    id: data.id,
    sprite,
    texture,
    material,
    aspect: canvas.width / canvas.height,
    createdAt: nowMs,
    expiresAt: data.expiresAt,
  };
}

/**
 * Updates 3D chat bubble animation (pop-in, float, zoom-friendly scaling, fade-out).
 * Returns false once expired so caller can remove & dispose it cleanly.
 */
export function updatePlayerChatBubble3D(
  bubble: PlayerChatBubble3D,
  nowMs: number,
  camera: THREE.PerspectiveCamera,
  baseY: number,
  dialogOpen: boolean,
): boolean {
  const remaining = bubble.expiresAt - nowMs;
  if (remaining <= 0) {
    return false;
  }

  if (dialogOpen) {
    bubble.sprite.visible = false;
    return true;
  }

  const age = Math.max(0, nowMs - bubble.createdAt);
  const popScale = age < 180 ? 0.65 + (age / 180) * 0.35 : 1.0;
  const fadeAlpha = remaining < 500 ? Math.max(0, remaining / 500) : 1.0;
  const floatOffset = Math.sin(age * 0.004) * 0.06;

  bubble.sprite.visible = true;
  bubble.sprite.position.set(0, baseY + floatOffset, 0);
  bubble.material.opacity = fadeAlpha;

  bubble.sprite.getWorldPosition(_bubbleWorldPos);
  const camDist = Math.max(3.5, camera.position.distanceTo(_bubbleWorldPos));
  const fovTanHalf2 = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const rawWorldH = camDist * fovTanHalf2 * 0.105;
  const clampedH = Math.max(0.85, Math.min(2.4, rawWorldH)) * popScale;

  if (bubble.sprite.parent) {
    bubble.sprite.parent.getWorldScale(_bubbleParentScale);
  } else {
    _bubbleParentScale.set(1, 1, 1);
  }
  const invX = 1 / Math.max(0.05, Math.abs(_bubbleParentScale.x));
  const invY = 1 / Math.max(0.05, Math.abs(_bubbleParentScale.y));

  bubble.sprite.scale.set(clampedH * bubble.aspect * invX, clampedH * invY, 1);
  return true;
}

export function disposePlayerChatBubble3D(bubble: PlayerChatBubble3D): void {
  if (bubble.sprite.parent) {
    bubble.sprite.parent.remove(bubble.sprite);
  }
  bubble.texture.dispose();
  bubble.material.dispose();
}
