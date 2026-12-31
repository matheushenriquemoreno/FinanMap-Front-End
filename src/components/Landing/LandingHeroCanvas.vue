<template>
  <div
    ref="wrapperRef"
    class="fm-hero-canvas"
    :class="props.isDark ? 'fm-hero-canvas--dark' : 'fm-hero-canvas--light'"
    aria-hidden="true"
  >
    <canvas ref="canvasRef" class="fm-hero-canvas__el"></canvas>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { clamp, smoothStep, useReducedMotion } from 'src/composables/landing/useLandingMotion';

interface Props {
  isDark: boolean;
  scrollProgress?: number;
  fadeBottom?: boolean;
  interactive?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  scrollProgress: 0,
  fadeBottom: true,
  interactive: true,
});

const wrapperRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const reducedMotion = useReducedMotion();

// Índices da paleta de sprites pré-renderizados
// 0: gelo/branco (#e8ecf5), 1: índigo (#4c44e7), 2: índigo claro (#7c8cff),
// 3: esmeralda (#21ba45), 4: ciano (#31ccec), 5: teal (#26a69a)
const PALETTE = [
  '232, 236, 245',
  '76, 68, 231',
  '124, 140, 255',
  '33, 186, 69',
  '49, 204, 236',
  '38, 166, 154',
] as const;

type ColorIndex = 0 | 1 | 2 | 3 | 4 | 5;

interface SculptPoint {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  color: ColorIndex;
  rand: number;
  kind: 0 | 1 | 2 | 3; // 0: globo, 1: grade, 2: fluxo orbital, 3: poeira
  orbitPhase: number;
  orbitSpeed: number;
  orbitIndex: number;
}

interface TrailMark {
  x: number; // NDC [-1, 1]
  y: number; // NDC [-1, 1]
  strength: number;
  age: number;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Relevo topográfico suave sobre a esfera unitária (evoca mapa financeiro global).
 */
function reliefHeight(x: number, y: number, z: number): number {
  const lat = Math.asin(clamp(y, -1, 1));
  const lon = Math.atan2(z, x);
  const w1 = Math.sin(lon * 3 + 0.5) * Math.cos(lat * 2.4 - 0.3);
  const w2 = Math.cos(lon * 5 - lat * 3.1) * 0.45;
  const w3 = Math.sin(lon * 2.1 + lat * 4.7) * 0.35;
  return (w1 + w2 + w3) * 0.085;
}

function buildSculpture(): SculptPoint[] {
  const rng = createRng(202604);
  const points: SculptPoint[] = [];

  // 1) Globo topográfico Fibonacci (~1.050 pontos)
  const globeCount = 1050;
  const goldenAngle = 2.399963229728653;
  for (let i = 0; i < globeCount; i++) {
    const yBase = 1 - ((i + 0.5) / globeCount) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - yBase * yBase));
    const theta = i * goldenAngle;
    const xBase = Math.cos(theta) * radiusAtY;
    const zBase = Math.sin(theta) * radiusAtY;

    const relief = reliefHeight(xBase, yBase, zBase);
    const radius = 1 + relief;
    const isRidge = relief > 0.045;
    const rand = rng();

    let color: ColorIndex = 0;
    if (isRidge && rand > 0.55) {
      color = rand > 0.8 ? 2 : 1;
    } else if (rand > 0.9) {
      color = 4;
    } else if (rand > 0.82) {
      color = 5;
    }

    points.push({
      x: xBase * radius,
      y: yBase * radius,
      z: zBase * radius,
      size: isRidge ? 1.55 + rand * 1.15 : 1.05 + rand * 0.85,
      alpha: isRidge ? 0.62 + rand * 0.32 : 0.34 + rand * 0.32,
      color,
      rand,
      kind: 0,
      orbitPhase: 0,
      orbitSpeed: 0,
      orbitIndex: -1,
    });
  }

  // 2) Anéis de latitude e meridianos sutis (~260 pontos)
  const latitudes = [-0.62, -0.31, 0, 0.31, 0.62];
  for (const latY of latitudes) {
    const ringR = Math.sqrt(Math.max(0, 1 - latY * latY)) * 1.035;
    const count = latY === 0 ? 44 : 30;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rand = rng();
      points.push({
        x: Math.cos(a) * ringR,
        y: latY * 1.035,
        z: Math.sin(a) * ringR,
        size: latY === 0 ? 1.4 : 1.05,
        alpha: latY === 0 ? 0.42 : 0.24,
        color: latY === 0 ? 2 : 0,
        rand,
        kind: 1,
        orbitPhase: 0,
        orbitSpeed: 0,
        orbitIndex: -1,
      });
    }
  }

  const meridians = 4;
  for (let m = 0; m < meridians; m++) {
    const mAngle = (m / meridians) * Math.PI;
    const cosM = Math.cos(mAngle);
    const sinM = Math.sin(mAngle);
    const steps = 24;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const r = 1.04;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      const rand = rng();
      points.push({
        x: px * cosM,
        y: py,
        z: px * sinM,
        size: 1.0,
        alpha: 0.2,
        color: m % 2 === 0 ? 0 : 2,
        rand,
        kind: 1,
        orbitPhase: 0,
        orbitSpeed: 0,
        orbitIndex: -1,
      });
    }
  }

  // 3) 4 arcos/órbitas de fluxo financeiro elevadas (~260 pontos)
  // Rendimentos (#21ba45), Despesas (#31ccec), Investimentos (#7c8cff), Metas (#26a69a)
  const orbits: ReadonlyArray<{
    rx: number;
    rz: number;
    tiltX: number;
    tiltZ: number;
    yOffset: number;
    color: ColorIndex;
    speed: number;
    count: number;
  }> = [
    { rx: 1.38, rz: 1.24, tiltX: 0.48, tiltZ: 0.22, yOffset: 0.04, color: 3, speed: 0.52, count: 65 },
    { rx: 1.48, rz: 1.32, tiltX: -0.56, tiltZ: 0.34, yOffset: -0.05, color: 4, speed: -0.44, count: 65 },
    { rx: 1.62, rz: 1.46, tiltX: 0.24, tiltZ: -0.58, yOffset: 0.02, color: 2, speed: 0.36, count: 68 },
    { rx: 1.28, rz: 1.56, tiltX: 0.92, tiltZ: -0.18, yOffset: -0.02, color: 5, speed: -0.48, count: 62 },
  ];

  orbits.forEach((orb, orbitIndex) => {
    const cx = Math.cos(orb.tiltX);
    const sx = Math.sin(orb.tiltX);
    const cz = Math.cos(orb.tiltZ);
    const sz = Math.sin(orb.tiltZ);

    for (let i = 0; i < orb.count; i++) {
      const a = (i / orb.count) * Math.PI * 2;
      const x0 = Math.cos(a) * orb.rx;
      const z0 = Math.sin(a) * orb.rz;
      const y0 = Math.sin(a * 3) * 0.04 + orb.yOffset;

      // Rotação X seguida de Z
      const y1 = y0 * cx - z0 * sx;
      const z1 = y0 * sx + z0 * cx;
      const x2 = x0 * cz - y1 * sz;
      const y2 = x0 * sz + y1 * cz;

      const rand = rng();
      points.push({
        x: x2,
        y: y2,
        z: z1,
        size: 1.35 + rand * 0.95,
        alpha: 0.42 + rand * 0.28,
        color: orb.color,
        rand,
        kind: 2,
        orbitPhase: a,
        orbitSpeed: orb.speed,
        orbitIndex,
      });
    }
  });

  // 4) Poeira orbital ambiente (~150 pontos)
  const dustCount = 150;
  for (let i = 0; i < dustCount; i++) {
    const r = 1.65 + rng() * 2.15;
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const rand = rng();
    const colorPick = rng();
    const color: ColorIndex = colorPick > 0.72 ? 2 : colorPick > 0.56 ? 4 : colorPick > 0.44 ? 5 : 0;

    points.push({
      x: r * Math.sin(phi) * Math.cos(theta),
      y: r * Math.cos(phi) * 0.78,
      z: r * Math.sin(phi) * Math.sin(theta) - 0.35,
      size: 0.8 + rand * 1.25,
      alpha: 0.14 + rand * 0.26,
      color,
      rand,
      kind: 3,
      orbitPhase: theta,
      orbitSpeed: (rng() - 0.5) * 0.08,
      orbitIndex: -1,
    });
  }

  return points;
}

function createGlowSprites(): HTMLCanvasElement[] {
  const size = 32;
  const half = size / 2;
  return PALETTE.map((rgb) => {
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const sctx = sprite.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, `rgba(255, 255, 255, 1)`);
      grad.addColorStop(0.22, `rgba(${rgb}, 0.96)`);
      grad.addColorStop(0.55, `rgba(${rgb}, 0.28)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, size, size);
    }
    return sprite;
  });
}

const MAX_TRAIL = 14;
const ASSEMBLE_DURATION = 1.8;

const points = buildSculpture();
let sprites: HTMLCanvasElement[] = [];

let ctx: CanvasRenderingContext2D | null = null;
let width = 0;
let height = 0;
let dpr = 1;
let rafId: number | null = null;
let resizeObserver: ResizeObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;
let isVisible = false;

let lastFrameTime = 0;
let elapsed = 0;
let currentScatter = clamp(props.scrollProgress, 0, 1);

// Estado do cursor e rastro de repulsão
let hasPointer = false;
let lastTouchAt = 0;
let pointerNdcX = 0;
let pointerNdcY = 0;
let lastTrailNdcX = 9;
let lastTrailNdcY = 9;
let lastTrailAddAt = 0;
let trailCursor = 0;

const trail: TrailMark[] = Array.from({ length: MAX_TRAIL }, () => ({
  x: 0,
  y: 0,
  strength: 0,
  age: 9,
}));

// Posições suavizadas da luz e da inclinação da escultura
let lightX = 0;
let lightY = 0;
let tiltYaw = 0;
let tiltPitch = 0;
let glintTimer = 3.8;

function drawBackground(targetCtx: CanvasRenderingContext2D) {
  const isDark = props.isDark;
  const grad = targetCtx.createLinearGradient(0, 0, 0, height);

  if (isDark) {
    grad.addColorStop(0, '#0b1026');
    grad.addColorStop(0.56, '#0d111b');
    grad.addColorStop(1, '#121313');
  } else {
    grad.addColorStop(0, '#001f3f');
    grad.addColorStop(0.54, '#0d1b3e');
    grad.addColorStop(1, '#16225a');
  }

  targetCtx.fillStyle = grad;
  targetCtx.fillRect(0, 0, width, height);

  // Halo atmosférico suave atrás do globo topográfico
  const cx = width * 0.5;
  const cy = height * 0.5;
  const haloR = Math.max(width, height) * 0.52;
  const halo = targetCtx.createRadialGradient(cx, cy, haloR * 0.04, cx, cy, haloR);
  if (isDark) {
    halo.addColorStop(0, 'rgba(76, 68, 231, 0.22)');
    halo.addColorStop(0.45, 'rgba(38, 166, 154, 0.08)');
    halo.addColorStop(1, 'rgba(18, 19, 19, 0)');
  } else {
    halo.addColorStop(0, 'rgba(76, 68, 231, 0.30)');
    halo.addColorStop(0.42, 'rgba(49, 204, 236, 0.10)');
    halo.addColorStop(1, 'rgba(0, 31, 63, 0)');
  }
  targetCtx.fillStyle = halo;
  targetCtx.fillRect(0, 0, width, height);
}

function render(time: number, dt: number) {
  if (!ctx || width <= 0 || height <= 0) {
    return;
  }

  const targetScatter = clamp(props.scrollProgress, 0, 1);
  if (reducedMotion.value) {
    currentScatter = targetScatter;
  } else {
    const scatterEase = 1 - Math.exp(-dt * 8);
    currentScatter += (targetScatter - currentScatter) * scatterEase;
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  drawBackground(ctx);

  // Animação de montagem orgânica nos primeiros 1.8s
  const assembleProgress = reducedMotion.value ? 1 : clamp(time / ASSEMBLE_DURATION, 0, 1);

  const centerX = width * 0.5;
  const centerY = height * 0.5;
  const isCompact = width <= 720;
  const globeRadius = Math.min(width, height) * (isCompact ? 0.31 : 0.35);
  const aspect = width / Math.max(height, 1);
  const cameraZ = 4.2;

  // Foco luminoso e inclinação suave seguindo o cursor (quando interativo)
  const now = performance.now();
  const pointerActive =
    props.interactive && hasPointer && !(lastTouchAt > 0 && now - lastTouchAt > 1600);
  const targetLightX = pointerActive ? pointerNdcX : 0.42 * Math.sin(time * 0.42);
  const targetLightY = pointerActive ? pointerNdcY : 0.24 * Math.cos(time * 0.31);
  const targetYaw = pointerActive ? pointerNdcX * 0.38 : 0.18 * Math.sin(time * 0.34);
  const targetPitch = pointerActive ? -pointerNdcY * 0.22 : 0.08 * Math.cos(time * 0.27);

  if (reducedMotion.value) {
    lightX = 0.22;
    lightY = 0.18;
    tiltYaw = 0.12;
    tiltPitch = 0.06;
  } else {
    const kLight = 1 - Math.exp(-dt * 5);
    const kTilt = 1 - Math.exp(-dt * 3.2);
    lightX += (targetLightX - lightX) * kLight;
    lightY += (targetLightY - lightY) * kLight;
    tiltYaw += (targetYaw - tiltYaw) * kTilt;
    tiltPitch += (targetPitch - tiltPitch) * kTilt;

    for (let i = 0; i < MAX_TRAIL; i++) {
      const mark = trail[i];
      if (mark && mark.age < 2.2) {
        mark.age += dt;
      }
    }
  }

  // Varredura sutil de brilho (glint) atravessando o globo
  let glintX = -9;
  if (!reducedMotion.value && time >= glintTimer) {
    const gs = (time - glintTimer) / 1.1;
    if (gs <= 1) {
      glintX = -1.6 + gs * 3.2;
    } else {
      glintTimer += 4.8;
    }
  }

  // Foco luminoso do cursor (halo suave)
  const lightScreenX = centerX + lightX * width * 0.5;
  const lightScreenY = centerY - lightY * height * 0.5;
  const pointerGlowR = Math.min(width, height) * 0.34;
  const pointerGlow = ctx.createRadialGradient(
    lightScreenX,
    lightScreenY,
    0,
    lightScreenX,
    lightScreenY,
    pointerGlowR,
  );
  const glowVisibility = (1 - currentScatter * 0.85) * smoothStep(0.15, 0.9, assembleProgress);
  pointerGlow.addColorStop(0, `rgba(124, 140, 255, ${(0.18 * glowVisibility).toFixed(3)})`);
  pointerGlow.addColorStop(0.45, `rgba(49, 204, 236, ${(0.06 * glowVisibility).toFixed(3)})`);
  pointerGlow.addColorStop(1, 'rgba(76, 68, 231, 0)');
  ctx.fillStyle = pointerGlow;
  ctx.fillRect(0, 0, width, height);

  // Rotação orbital contínua do globo
  const yaw = time * 0.14 + tiltYaw;
  const pitch = 0.24 + tiltPitch;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const scatterSq = currentScatter * currentScatter;
  const globalFade = 1 - smoothStep(0.28, 1, currentScatter) * 0.9;
  if (globalFade <= 0.01) {
    return;
  }

  ctx.globalCompositeOperation = 'lighter';

  // Posição dos 4 pulsos luminosos percorrendo as órbitas
  const pulseAngles = [
    time * 0.52,
    -time * 0.44 + 1.5,
    time * 0.36 + 3.1,
    -time * 0.48 + 4.4,
  ];

  const ringBaseR = Math.min(width, height) * 0.19;

  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (!pt) continue;

    // Montagem escalonada: parte de um anel concêntrico até a escultura final
    const localT = reducedMotion.value
      ? 1
      : clamp((assembleProgress - pt.rand * 0.42) / 0.58, 0, 1);
    const e = easeInOutCubic(localT);

    // Respiração suave e flutuação da poeira
    let px = pt.x;
    let py = pt.y;
    let pz = pt.z;

    if (!reducedMotion.value) {
      if (pt.kind === 0) {
        const breath = 1 + 0.014 * Math.sin(time * 1.15 + pt.rand * 28);
        px *= breath;
        py *= breath;
        pz *= breath;
      } else if (pt.kind === 3) {
        py += Math.sin(time * 0.35 + pt.rand * 40) * 0.06;
        px += Math.cos(time * 0.25 + pt.rand * 32) * 0.04;
      }
    }

    // Rotação 3D (eixo Y depois X)
    const rx = px * cosY - pz * sinY;
    const rz1 = px * sinY + pz * cosY;
    const ry = py * cosP - rz1 * sinP;
    let rz = py * sinP + rz1 * cosP;

    let worldX = rx;
    let worldY = ry;

    // Interpola entre o anel inicial de montagem e a posição final
    if (e < 1) {
      const a = pt.rand * Math.PI * 2;
      const ringFactor = (ringBaseR / Math.max(globeRadius, 1)) * (0.94 + (pt.rand - 0.5) * 0.12);
      const startX = Math.sin(a) * ringFactor;
      const startY = Math.cos(a) * ringFactor;
      const arcLift = Math.sin(e * Math.PI) * 0.35;
      worldX = startX + (worldX - startX) * e + Math.sin(pt.rand * 35) * arcLift;
      worldY = startY + (worldY - startY) * e + Math.cos(pt.rand * 27) * arcLift;
      rz = rz * e + (0.6 + pt.rand * 0.8) * arcLift;
    }

    // Dispersão progressiva ao rolar o Hero
    if (scatterSq > 0.0001) {
      const len = Math.hypot(worldX, worldY, 0.35) || 1;
      const pushOut = scatterSq * (1.55 + pt.rand * 1.45);
      worldX += (worldX / len) * pushOut;
      worldY += (worldY / len) * pushOut;
      rz += scatterSq * (1.3 + pt.rand * 2.1);
    }

    // Projeção inicial para interação de rastro do cursor
    const preDepth = cameraZ - rz;
    if (preDepth <= 0.35) {
      continue;
    }
    const preScale = 2.85 / preDepth;
    let ndcX = (worldX * globeRadius * preScale) / (width * 0.5);
    let ndcY = -(worldY * globeRadius * preScale) / (height * 0.5);

    let trailBoost = 0;
    if (props.interactive && !reducedMotion.value && e > 0.25) {
      let pushX = 0;
      let pushY = 0;

      for (let tIdx = 0; tIdx < MAX_TRAIL; tIdx++) {
        const mark = trail[tIdx];
        if (!mark || mark.age > 1.8 || mark.strength <= 0.01) continue;
        const life = mark.strength * (1 - smoothStep(0.08, 1.8, mark.age));
        if (life <= 0.01) continue;

        const dx = (ndcX - mark.x) * aspect;
        const dy = ndcY - mark.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.085) continue;

        const f = Math.exp(-d2 / 0.014) * life;
        const dist = Math.sqrt(d2) || 0.001;
        trailBoost += f;
        pushX += (dx / dist) * f;
        pushY += (dy / dist) * f;
      }

      if (trailBoost > 0.005) {
        const capped = Math.min(trailBoost, 1.45) * e;
        const swirl = (pt.rand - 0.5) * 2.1;
        const cs = Math.cos(swirl);
        const sn = Math.sin(swirl);
        const sx = pushX * cs - pushY * sn;
        const sy = pushX * sn + pushY * cs;
        const force = (0.28 + pt.rand * 0.58) * 0.38 * e;

        worldX += sx * force;
        worldY -= sy * force;
        rz += capped * (0.25 + pt.rand * 0.72);

        ndcX = (worldX * globeRadius * (2.85 / Math.max(cameraZ - rz, 0.35))) / (width * 0.5);
        ndcY = -(worldY * globeRadius * (2.85 / Math.max(cameraZ - rz, 0.35))) / (height * 0.5);
      }
    }

    const depth = cameraZ - rz;
    if (depth <= 0.35) {
      continue;
    }

    const persp = 2.85 / depth;
    const screenX = centerX + worldX * globeRadius * persp;
    const screenY = centerY + worldY * globeRadius * persp;

    // Culling rápido fora da área visível
    if (screenX < -24 || screenX > width + 24 || screenY < -24 || screenY > height + 24) {
      continue;
    }

    // Iluminação de profundidade + luz do cursor + glint
    const depthNorm = clamp((rz + 1.55) / 3.1, 0, 1);
    const ldx = (ndcX - lightX) * aspect;
    const ldy = ndcY - lightY;
    const lightHit = Math.exp(-(ldx * ldx + ldy * ldy) / 0.14);
    const glintHit =
      pt.kind <= 1 && glintX > -5 ? Math.exp(-Math.pow((worldX - glintX) * 5.2, 2)) : 0;

    // Pulso luminoso nos arcos financeiros
    let orbitPulse = 0;
    if (pt.kind === 2 && pt.orbitIndex >= 0) {
      const refAngle = pulseAngles[pt.orbitIndex] ?? 0;
      const diff = Math.abs(Math.atan2(Math.sin(pt.orbitPhase - refAngle), Math.cos(pt.orbitPhase - refAngle)));
      orbitPulse = Math.exp(-(diff * diff) / 0.14);
    }

    let alpha = pt.alpha * (0.28 + depthNorm * 0.78);
    alpha += lightHit * 0.38 + glintHit * 0.55 + Math.min(trailBoost, 1.2) * 0.42 + orbitPulse * 0.7;
    alpha *= globalFade * (0.55 + 0.45 * e);
    alpha = clamp(alpha, 0, 1);

    if (alpha < 0.025) {
      continue;
    }

    const spriteSize =
      pt.size *
      (1.75 + depthNorm * 1.45 + orbitPulse * 2.1 + glintHit * 1.1 + Math.min(trailBoost, 1) * 0.65) *
      (0.7 + persp * 0.42);

    let colorIndex = pt.color;
    if (glintHit > 0.55) {
      colorIndex = 2;
    } else if (orbitPulse > 0.5) {
      colorIndex = pt.color;
    }

    const sprite = sprites[colorIndex];
    if (!sprite) continue;

    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite, screenX - spriteSize * 0.5, screenY - spriteSize * 0.5, spriteSize, spriteSize);
  }

  // Transição limpa na borda inferior para a próxima seção
  if (props.fadeBottom) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const bottomFadeH = Math.min(height * 0.24, 190);
    const bottomGrad = ctx.createLinearGradient(0, height - bottomFadeH, 0, height);
    if (props.isDark) {
      bottomGrad.addColorStop(0, 'rgba(18, 19, 19, 0)');
      bottomGrad.addColorStop(0.68, 'rgba(18, 19, 19, 0.72)');
      bottomGrad.addColorStop(1, 'rgba(18, 19, 19, 1)');
    } else {
      bottomGrad.addColorStop(0, 'rgba(13, 27, 62, 0)');
      bottomGrad.addColorStop(0.7, 'rgba(13, 27, 62, 0.52)');
      bottomGrad.addColorStop(1, 'rgba(13, 27, 62, 0.88)');
    }
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, height - bottomFadeH, width, bottomFadeH);
  }
}

function fit() {
  const canvas = canvasRef.value;
  if (!canvas || !ctx) {
    return;
  }

  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return;
  }

  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  render(reducedMotion.value ? 3.2 : elapsed, 0.016);
}

function stopLoop() {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function tick(now: number) {
  rafId = null;

  if (!isVisible || reducedMotion.value || document.hidden) {
    return;
  }

  if (lastFrameTime === 0) {
    lastFrameTime = now;
  }
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  elapsed += dt;

  render(elapsed, dt);
  rafId = window.requestAnimationFrame(tick);
}

function syncLoop() {
  if (reducedMotion.value) {
    stopLoop();
    render(3.2, 0.016);
    return;
  }

  if (isVisible && !document.hidden) {
    if (rafId === null) {
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  } else {
    stopLoop();
  }
}

function updatePointer(event: PointerEvent) {
  if (!props.interactive || reducedMotion.value || !wrapperRef.value) {
    return;
  }

  const rect = wrapperRef.value.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return;
  }

  const inside =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;

  if (!inside) {
    hasPointer = false;
    return;
  }

  const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = -(((event.clientY - rect.top) / rect.height) * 2 - 1);

  pointerNdcX = ndcX;
  pointerNdcY = ndcY;
  hasPointer = true;
  lastTouchAt = event.pointerType === 'mouse' ? 0 : performance.now();

  const now = performance.now();
  const moveDist = Math.hypot(ndcX - lastTrailNdcX, ndcY - lastTrailNdcY);
  if (moveDist > 0.028 || (moveDist > 0.006 && now - lastTrailAddAt > 65)) {
    const slot = trail[trailCursor % MAX_TRAIL];
    trailCursor += 1;
    if (slot) {
      slot.x = ndcX;
      slot.y = ndcY;
      slot.age = 0;
      slot.strength = Math.min(1, 0.48 + moveDist * 5.2);
    }
    lastTrailAddAt = now;
    lastTrailNdcX = ndcX;
    lastTrailNdcY = ndcY;
  }
}

function handlePointerLeave() {
  hasPointer = false;
}

function handleVisibilityChange() {
  syncLoop();
}

function bindPointerListeners() {
  window.addEventListener('pointermove', updatePointer, { passive: true });
  window.addEventListener('pointerdown', updatePointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', handlePointerLeave);
}

function unbindPointerListeners() {
  window.removeEventListener('pointermove', updatePointer);
  window.removeEventListener('pointerdown', updatePointer);
  document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
}

watch(
  () => props.interactive,
  (isInteractive) => {
    if (isInteractive) {
      bindPointerListeners();
    } else {
      hasPointer = false;
      trail.forEach((mark) => {
        mark.strength = 0;
        mark.age = 9;
      });
      unbindPointerListeners();
    }
  },
);

watch(
  () => [props.isDark, props.scrollProgress],
  () => {
    if (reducedMotion.value || !isVisible) {
      render(reducedMotion.value ? 3.2 : elapsed, 0.016);
    }
  },
);

watch(reducedMotion, () => {
  syncLoop();
});

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas) {
    return;
  }

  ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  sprites = createGlowSprites();
  elapsed = 0;
  lastFrameTime = performance.now();
  fit();

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(canvas);
  }

  if (typeof IntersectionObserver !== 'undefined' && wrapperRef.value) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        syncLoop();
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(wrapperRef.value);
  } else {
    isVisible = true;
    syncLoop();
  }

  if (props.interactive) {
    bindPointerListeners();
  }
  document.addEventListener('visibilitychange', handleVisibilityChange);
});

onUnmounted(() => {
  stopLoop();
  unbindPointerListeners();
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (intersectionObserver) {
    intersectionObserver.disconnect();
    intersectionObserver = null;
  }
  ctx = null;
});
</script>

<style scoped lang="scss">
.fm-hero-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;

  &__el {
    display: block;
    width: 100%;
    height: 100%;
  }

  &--dark {
    background: #121313;
  }

  &--light {
    background: #0d1b3e;
  }
}
</style>
