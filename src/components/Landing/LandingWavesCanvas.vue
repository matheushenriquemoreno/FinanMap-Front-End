<template>
  <div
    ref="wrapperRef"
    class="fm-waves"
    :class="props.isDark ? 'fm-waves--dark' : 'fm-waves--light'"
    aria-hidden="true"
  >
    <canvas ref="canvasRef" class="fm-waves__canvas"></canvas>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useReducedMotion } from 'src/composables/landing/useLandingMotion';

interface Props {
  isDark: boolean;
}

const props = defineProps<Props>();

const wrapperRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const reducedMotion = useReducedMotion();

const LINES_COUNT = 84;
const SEGMENTS = 38;

let ctx: CanvasRenderingContext2D | null = null;
let width = 0;
let height = 0;
let rafId: number | null = null;
let resizeObserver: ResizeObserver | null = null;
let intersectionObserver: IntersectionObserver | null = null;
let isVisible = false;
let lastFrameTime = 0;
let elapsed = 0;

function draw(time: number) {
  if (!ctx || width <= 0 || height <= 0) {
    return;
  }

  ctx.clearRect(0, 0, width, height);

  const horizonY = height * 0.4;
  const centerX = width * 0.5;
  const focal = Math.max(width, 900) * 0.56;
  const isDark = props.isDark;

  ctx.lineWidth = isDark ? 1 : 1.05;

  for (let i = 0; i < LINES_COUNT; i++) {
    const ratio = i / (LINES_COUNT - 1);
    const xWorld = (ratio * 2 - 1) * 9.2;
    const absX = Math.abs(xWorld);
    const edgeFade = Math.pow(Math.max(0, 1 - absX / 9.2), 0.42);
    const centerWeight = absX > 0.65 ? 1 : 0.62;

    ctx.beginPath();

    for (let j = 0; j <= SEGMENTS; j++) {
      const z = 1.25 + j * 0.92;
      const hillBase = Math.pow(Math.max(0, absX - 0.55) / 8.1, 1.85) * 9.1;
      const wave =
        0.82 +
        0.14 * Math.sin(z * 0.34 - time * 0.48 + xWorld * 0.22) +
        0.04 * Math.cos(z * 0.18 + time * 0.3 - xWorld * 0.4);
      const yWorld = 2.25 - hillBase * wave;

      const sx = centerX + (xWorld / z) * focal;
      const sy = horizonY + (yWorld / z) * focal * 0.56;

      if (j === 0) {
        ctx.moveTo(sx, sy);
      } else {
        ctx.lineTo(sx, sy);
      }
    }

    if (isDark) {
      const alpha = (0.04 + 0.2 * edgeFade) * centerWeight;
      ctx.strokeStyle =
        i % 5 === 0
          ? `rgba(124, 140, 255, ${(alpha * 1.15).toFixed(3)})`
          : `rgba(236, 237, 240, ${alpha.toFixed(3)})`;
    } else {
      const alpha = (0.035 + 0.16 * edgeFade) * centerWeight;
      ctx.strokeStyle =
        i % 6 === 0
          ? `rgba(38, 166, 154, ${(alpha * 0.9).toFixed(3)})`
          : `rgba(29, 22, 156, ${alpha.toFixed(3)})`;
    }

    ctx.stroke();
  }

  // Fades superior e inferior integrando perfeitamente ao fundo da página
  const bgSolid = isDark ? 'rgba(18, 19, 19, 1)' : 'rgba(247, 247, 247, 1)';
  const bgMid = isDark ? 'rgba(18, 19, 19, 0.84)' : 'rgba(247, 247, 247, 0.86)';
  const bgZero = isDark ? 'rgba(18, 19, 19, 0)' : 'rgba(247, 247, 247, 0)';

  const mask = ctx.createLinearGradient(0, 0, 0, height);
  mask.addColorStop(0, bgSolid);
  mask.addColorStop(0.18, bgMid);
  mask.addColorStop(0.42, bgZero);
  mask.addColorStop(0.86, bgZero);
  mask.addColorStop(1, bgSolid);

  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, width, height);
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

  draw(reducedMotion.value ? 1.4 : elapsed);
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
  const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  elapsed += dt;

  draw(elapsed);
  rafId = window.requestAnimationFrame(tick);
}

function syncLoop() {
  if (reducedMotion.value) {
    stopLoop();
    draw(1.4);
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
    draw(reducedMotion.value ? 1.4 : elapsed);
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
.fm-waves {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  transition: opacity 0.35s ease;

  &__canvas {
    display: block;
    width: 100%;
    height: 100%;
  }

  &--light {
    opacity: 0.95;
  }

  &--dark {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fm-waves {
    transition: none;
  }
}
</style>
