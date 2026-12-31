<template>
  <section
    ref="sectionRef"
    class="fm-portal"
    :class="[
      props.isDark ? 'fm-portal--dark' : 'fm-portal--light',
      { 'fm-portal--reduced': reducedMotion },
    ]"
    aria-labelledby="fm-portal-title"
  >
    <div class="fm-portal__stage">
      <canvas ref="canvasRef" class="fm-portal__canvas" aria-hidden="true"></canvas>

      <div class="fm-portal__vignette" aria-hidden="true"></div>

      <div class="fm-portal__content" :style="contentStyle">
        <span class="fm-portal__eyebrow">FinanMap / Visão integrada</span>
        <h2 id="fm-portal-title" class="fm-portal__title">
          Clareza para decidir o próximo passo.
        </h2>
        <p class="fm-portal__subtitle">
          Cada entrada, saída, meta e custo fixo conectado em uma visão única.
        </p>
      </div>

      <p class="fm-portal__depth" aria-hidden="true">
        <span class="fm-portal__depth-num">{{ depthLabel }}</span>
        <span class="fm-portal__depth-sep">/</span>
        <span class="fm-portal__depth-max">100</span>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  clamp,
  smoothStep,
  useReducedMotion,
  useScrollProgress,
} from 'src/composables/landing/useLandingMotion';

interface Props {
  isDark: boolean;
}

const props = defineProps<Props>();

const sectionRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const reducedMotion = useReducedMotion();

const { progress } = useScrollProgress(sectionRef, { lerp: 0.1, mode: 'section' });

const effectiveProgress = computed(() => (reducedMotion.value ? 0.92 : clamp(progress.value, 0, 1)));

const depthLabel = computed(() => String(Math.round(effectiveProgress.value * 100)).padStart(3, '0'));

const contentStyle = computed(() => {
  if (reducedMotion.value) {
    return {
      opacity: '1',
      transform: 'translate3d(0, 0, 0) scale(1)',
      filter: 'none',
    };
  }

  const p = effectiveProgress.value;
  const fadeIn = smoothStep(0.46, 0.82, p);
  const scale = 1.07 - smoothStep(0.46, 0.92, p) * 0.07;
  const translateY = (1 - fadeIn) * 18;
  const blur = (1 - fadeIn) * 8;

  return {
    opacity: fadeIn.toFixed(3),
    transform: `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
    filter: blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : 'none',
  };
});

interface DustParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  color: 0 | 1 | 2 | 3 | 4;
  seed: number;
}

const PALETTE = [
  '232, 236, 245', // #e8ecf5
  '76, 68, 231', // #4c44e7
  '124, 140, 255', // #7c8cff
  '38, 166, 154', // #26a69a
  '49, 204, 236', // #31ccec
] as const;

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildDust(): DustParticle[] {
  const rng = createRng(99173);
  const list: DustParticle[] = [];
  for (let i = 0; i < 240; i++) {
    const pick = rng();
    const color: 0 | 1 | 2 | 3 | 4 =
      pick > 0.78 ? 2 : pick > 0.6 ? 4 : pick > 0.44 ? 3 : pick > 0.32 ? 1 : 0;
    list.push({
      x: (rng() * 2 - 1) * 7.2,
      y: (rng() * 2 - 1) * 5.2,
      z: -rng() * 48,
      size: 0.7 + rng() * 1.85,
      color,
      seed: rng() * Math.PI * 2,
    });
  }
  return list;
}

const dust = buildDust();

const TUNNEL_START = -1.2;
const TUNNEL_END = -48;
const RING_COUNT = 34;
const RING_STEP = (TUNNEL_START - TUNNEL_END) / RING_COUNT;
const VERTICES_PER_RING = 28;
const LONGITUDINAL_LINES = 14;

function tunnelPath(z: number): [number, number] {
  const dz = z - TUNNEL_START;
  if (dz > 0) {
    return [0, 0];
  }
  return [Math.sin(dz * 0.115) * 2.1, (Math.cos(dz * 0.085) - 1) * 1.35];
}

function tunnelRadius(z: number): number {
  const dz = Math.max(0, TUNNEL_START - z);
  return 1.35 + 2.4 * Math.exp(-dz * 0.22);
}

/**
 * Calcula um vértice orgânico em forma de losango/polígono suavizado ao longo do túnel.
 */
function ringPoint(angle: number, z: number, time: number): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const diamond = Math.max(0.68, Math.abs(c) * 0.92 + Math.abs(s) * 0.78);
  const wave =
    1 +
    0.16 * Math.sin(angle * 3 + z * 0.26 + time * 0.22) +
    0.065 * Math.cos(angle * 6 - z * 0.42);
  const r = (tunnelRadius(z) * wave) / diamond;
  const [ox, oy] = tunnelPath(z);
  return [ox + c * r, oy + s * r, z];
}

let ctx: CanvasRenderingContext2D | null = null;
let width = 0;
let height = 0;
let rafId: number | null = null;
let resizeObserver: ResizeObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;
let isVisible = false;
let lastFrameTime = 0;
let elapsed = 0;
let prevCamZ = 4.6;
let smoothSpeed = 0;

function draw(time: number, dt: number) {
  if (!ctx || width <= 0 || height <= 0) {
    return;
  }

  const isDark = props.isDark;
  const p = effectiveProgress.value;

  // Fundo base fiel aos tokens do FinanMap
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.05,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78,
  );
  if (isDark) {
    bgGrad.addColorStop(0, '#101532');
    bgGrad.addColorStop(0.56, '#0d1018');
    bgGrad.addColorStop(1, '#121313');
  } else {
    bgGrad.addColorStop(0, '#16225a');
    bgGrad.addColorStop(0.52, '#0d1b3e');
    bgGrad.addColorStop(1, '#001f3f');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Movimento da câmera ao longo do túnel
  const camZ = 4.6 - Math.pow(p, 1.18) * 34;
  const instantSpeed = dt > 0 ? Math.min(1, Math.abs(camZ - prevCamZ) / dt / 26) : 0;
  prevCamZ = camZ;
  smoothSpeed += (instantSpeed - smoothSpeed) * (reducedMotion.value ? 1 : 0.14);

  const [camX, camY] = tunnelPath(camZ);
  const [lookX, lookY] = tunnelPath(camZ - 6);
  const centerX = width * 0.5;
  const centerY = height * 0.5;
  const fovBoost = smoothStep(0.25, 0.85, p) * 0.36 + smoothSpeed * 0.18;
  const focal = Math.min(width, height) * (0.94 - fovBoost * 0.32);

  // Rotação leve acompanhando a viagem
  const roll = p * 0.38;
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);

  // Glint luminoso viajando na profundidade
  const glintZ = TUNNEL_START - ((time * 9.5) % (TUNNEL_START - TUNNEL_END + 8));

  const project = (wx: number, wy: number, wz: number): [number, number, number] | null => {
    const dz = camZ - wz;
    if (dz <= 0.35 || dz > 46) {
      return null;
    }
    const rx = wx - camX - (lookX - camX) * (1 - Math.exp(-dz * 0.08));
    const ry = wy - camY - (lookY - camY) * (1 - Math.exp(-dz * 0.08));
    const px = rx * cosR - ry * sinR;
    const py = rx * sinR + ry * cosR;
    const scale = focal / dz;
    return [centerX + px * scale, centerY + py * scale, dz];
  };

  // Brilho central do horizonte do túnel
  const coreGrad = ctx.createRadialGradient(
    centerX,
    centerY,
    0,
    centerX,
    centerY,
    Math.min(width, height) * (0.28 + p * 0.12),
  );
  coreGrad.addColorStop(0, `rgba(124, 140, 255, ${(0.18 + smoothSpeed * 0.12).toFixed(3)})`);
  coreGrad.addColorStop(0.5, 'rgba(49, 204, 236, 0.06)');
  coreGrad.addColorStop(1, 'rgba(76, 68, 231, 0)');
  ctx.fillStyle = coreGrad;
  ctx.fillRect(0, 0, width, height);

  // 1) Anéis topográficos em losango orgânico
  ctx.lineWidth = 1.05;
  for (let rIdx = 0; rIdx < RING_COUNT; rIdx++) {
    const z = TUNNEL_START - rIdx * RING_STEP;
    const dz = camZ - z;
    if (dz <= 0.45 || dz > 42) {
      continue;
    }

    const depthAlpha = Math.exp(-dz * 0.072) * smoothStep(0.45, 2.2, dz);
    const glint = Math.exp(-Math.pow((z - glintZ) * 0.35, 2));
    const alpha = clamp(depthAlpha * 0.56 + glint * 0.38, 0, 0.88);
    if (alpha < 0.025) {
      continue;
    }

    const rgb =
      glint > 0.35
        ? PALETTE[4] // ciano #31ccec
        : rIdx % 3 === 0
          ? PALETTE[2] // índigo claro #7c8cff
          : rIdx % 3 === 1
            ? PALETTE[3] // teal #26a69a
            : PALETTE[1]; // índigo #4c44e7

    ctx.beginPath();
    let started = false;
    let firstX = 0;
    let firstY = 0;

    for (let v = 0; v < VERTICES_PER_RING; v++) {
      const a = (v / VERTICES_PER_RING) * Math.PI * 2;
      const [wx, wy, wz] = ringPoint(a, z, time);
      const proj = project(wx, wy, wz);
      if (!proj) continue;
      if (!started) {
        ctx.moveTo(proj[0], proj[1]);
        firstX = proj[0];
        firstY = proj[1];
        started = true;
      } else {
        ctx.lineTo(proj[0], proj[1]);
      }
    }

    if (started) {
      ctx.lineTo(firstX, firstY);
      ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.stroke();
    }

    // Nós luminosos discretos nos vértices principais
    if (rIdx % 2 === 0) {
      ctx.fillStyle = `rgba(${PALETTE[0]}, ${(alpha * 0.72).toFixed(3)})`;
      for (let v = 0; v < VERTICES_PER_RING; v += 2) {
        const a = (v / VERTICES_PER_RING) * Math.PI * 2;
        const [wx, wy, wz] = ringPoint(a, z, time);
        const proj = project(wx, wy, wz);
        if (!proj) continue;
        const nodeR = clamp(1.9 / Math.sqrt(proj[2] * 0.45), 0.7, 2.3);
        ctx.fillRect(proj[0] - nodeR * 0.5, proj[1] - nodeR * 0.5, nodeR, nodeR);
      }
    }
  }

  // 2) Linhas longitudinais da grade em perspectiva
  ctx.lineWidth = 0.85;
  for (let l = 0; l < LONGITUDINAL_LINES; l++) {
    const a = (l / LONGITUDINAL_LINES) * Math.PI * 2;
    const isAccent = l % 3 === 0;
    const rgb = isAccent ? PALETTE[2] : PALETTE[0];
    ctx.beginPath();
    let started = false;

    for (let rIdx = 0; rIdx < RING_COUNT; rIdx++) {
      const z = TUNNEL_START - rIdx * RING_STEP;
      const proj = project(...ringPoint(a, z, time));
      if (!proj) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(proj[0], proj[1]);
        started = true;
      } else {
        ctx.lineTo(proj[0], proj[1]);
      }
    }

    const lineAlpha = (isAccent ? 0.2 : 0.1) + smoothSpeed * 0.08;
    ctx.strokeStyle = `rgba(${rgb}, ${lineAlpha.toFixed(3)})`;
    ctx.stroke();
  }

  // 3) Partículas espaciais sutis em profundidade
  for (let i = 0; i < dust.length; i++) {
    const d = dust[i];
    if (!d) continue;

    // Loop contínuo de Z conforme a câmera atravessa
    let z = d.z;
    const span = 48;
    while (z > camZ) {
      z -= span;
    }
    while (z < camZ - span) {
      z += span;
    }

    const driftX = d.x + Math.sin(time * 0.35 + d.seed) * 0.22;
    const driftY = d.y + Math.cos(time * 0.28 + d.seed) * 0.18;
    const proj = project(driftX, driftY, z);
    if (!proj) continue;

    const alpha = Math.exp(-proj[2] * 0.068) * smoothStep(0.35, 2.8, proj[2]) * 0.72;
    if (alpha < 0.03) continue;

    const radius = clamp((d.size * 3.8) / Math.max(proj[2] * 0.45, 0.7), 0.7, 3.2);
    ctx.fillStyle = `rgba(${PALETTE[d.color]}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(proj[0], proj[1], radius, 0, Math.PI * 2);
    ctx.fill();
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

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  draw(reducedMotion.value ? 1.8 : elapsed, 0.016);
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

  draw(elapsed, dt);
  rafId = window.requestAnimationFrame(tick);
}

function syncLoop() {
  if (reducedMotion.value) {
    stopLoop();
    draw(1.8, 0.016);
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

function handleVisibilityChange() {
  syncLoop();
}

watch(
  () => props.isDark,
  () => {
    draw(reducedMotion.value ? 1.8 : elapsed, 0.016);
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

  elapsed = 0;
  lastFrameTime = performance.now();
  fit();

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(canvas);
  }

  if (typeof IntersectionObserver !== 'undefined' && sectionRef.value) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        syncLoop();
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(sectionRef.value);
  } else {
    isVisible = true;
    syncLoop();
  }

  document.addEventListener('visibilitychange', handleVisibilityChange);
});

onUnmounted(() => {
  stopLoop();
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
.fm-portal {
  position: relative;
  height: 220vh;
  // NUNCA aplicar overflow: hidden neste container pai para preservar position: sticky

  &__stage {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100svh;
    min-height: 520px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__canvas {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  &__vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
  }

  &__content {
    position: relative;
    z-index: 2;
    max-width: 760px;
    padding: 0 clamp(20px, 5vw, 48px);
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    pointer-events: none;
    will-change: opacity, transform, filter;
  }

  &__eyebrow {
    display: inline-flex;
    align-items: center;
    padding: 7px 14px;
    border-radius: 999px;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #dbe4ff;
    background: rgba(76, 68, 231, 0.22);
    border: 1px solid rgba(124, 140, 255, 0.42);
    backdrop-filter: blur(8px);
  }

  &__title {
    margin: 0;
    font-size: clamp(2rem, 5.4vw, 4.4rem);
    font-weight: 600;
    line-height: 1.04;
    letter-spacing: -0.035em;
    color: #f8fafc;
    text-wrap: balance;
    text-shadow: 0 8px 36px rgba(5, 10, 28, 0.72);
  }

  &__subtitle {
    margin: 0;
    max-width: 48ch;
    font-size: clamp(1rem, 1.35vw, 1.2rem);
    line-height: 1.55;
    color: rgba(232, 236, 245, 0.9);
    text-wrap: balance;
    text-shadow: 0 4px 20px rgba(5, 10, 28, 0.65);
  }

  &__depth {
    position: absolute;
    left: clamp(20px, 4vw, 48px);
    bottom: clamp(20px, 3.5vw, 32px);
    z-index: 2;
    margin: 0;
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 0.78rem;
    letter-spacing: 0.12em;
    font-variant-numeric: tabular-nums;
    color: rgba(232, 236, 245, 0.78);
    pointer-events: none;
  }

  &__depth-num {
    color: #ffffff;
    font-weight: 600;
  }

  &__depth-sep,
  &__depth-max {
    opacity: 0.68;
  }

  // Tema escuro: funde diretamente com --bg-primary (#121313)
  &--dark {
    background: #121313;

    .fm-portal__vignette {
      background:
        linear-gradient(
          to bottom,
          #121313 0%,
          rgba(18, 19, 19, 0.6) 10%,
          rgba(18, 19, 19, 0) 26%,
          rgba(18, 19, 19, 0) 76%,
          rgba(18, 19, 19, 0.72) 91%,
          #121313 100%
        ),
        radial-gradient(ellipse at center, rgba(11, 16, 38, 0) 38%, rgba(18, 19, 19, 0.58) 100%);
    }
  }

  // Tema claro: túnel azul-marinho do FinanMap (#001f3f -> #0d1b3e) com transição limpa para #f7f7f7
  &--light {
    background: #0d1b3e;

    .fm-portal__depth {
      color: #1e2438;
    }

    .fm-portal__depth-num {
      color: #111827;
    }

    .fm-portal__vignette {
      background:
        linear-gradient(
          to bottom,
          #f7f7f7 0%,
          rgba(247, 247, 247, 0.45) 3%,
          rgba(13, 27, 62, 0) 14%,
          rgba(0, 31, 63, 0) 80%,
          rgba(247, 247, 247, 0.65) 92%,
          #f7f7f7 100%
        ),
        radial-gradient(ellipse at center, rgba(13, 27, 62, 0) 40%, rgba(0, 22, 48, 0.52) 100%);
    }
  }

  &--reduced {
    height: auto;
    min-height: 70svh;

    .fm-portal__stage {
      position: relative;
      height: auto;
      min-height: 70svh;
      padding: 80px 0;
    }
  }
}

@media (max-width: 900px) {
  .fm-portal {
    height: 150vh;

    &__stage {
      min-height: 440px;
    }

    &--reduced {
      height: auto;
      min-height: 70svh;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .fm-portal {
    height: auto;
    min-height: 70svh;

    &__stage {
      position: relative;
      height: auto;
      min-height: 70svh;
      padding: 80px 0;
    }

    &__content {
      opacity: 1 !important;
      transform: none !important;
      filter: none !important;
    }
  }
}
</style>
