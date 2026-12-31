<template>
  <Transition name="fm-loader-fade">
    <div
      v-if="visible"
      class="fm-loader"
      :class="themeStore.isDark ? 'fm-loader--dark' : 'fm-loader--light'"
      role="status"
      aria-live="polite"
      aria-label="Preparando seu ambiente no FinanMap"
    >
      <div class="fm-loader__halo" aria-hidden="true" />

      <div class="fm-loader__inner">
        <div class="fm-loader__emblem" aria-hidden="true">
          <!-- Trilha orbital externa sutil + arco luminoso -->
          <svg class="fm-loader__orbit fm-loader__orbit--outer" viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="56" stroke="rgba(255,255,255,0.09)" stroke-width="1" />
            <circle
              cx="60"
              cy="60"
              r="56"
              stroke="url(#fmLoaderOrbitOuter)"
              stroke-width="2"
              stroke-linecap="round"
              stroke-dasharray="84 268"
            />
            <circle cx="116" cy="60" r="2.8" fill="#31ccec" transform="rotate(86 60 60)" />
            <defs>
              <linearGradient
                id="fmLoaderOrbitOuter"
                x1="116"
                y1="60"
                x2="60"
                y2="116"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stop-color="rgba(76, 68, 231, 0.15)" />
                <stop offset="55%" stop-color="#7c8cff" />
                <stop offset="100%" stop-color="#31ccec" />
              </linearGradient>
            </defs>
          </svg>

          <!-- Trilha interna em contra-rotação discreta -->
          <svg class="fm-loader__orbit fm-loader__orbit--inner" viewBox="0 0 120 120" fill="none">
            <circle
              cx="60"
              cy="60"
              r="44"
              stroke="rgba(124,140,255,0.22)"
              stroke-width="1"
              stroke-dasharray="3 7"
            />
          </svg>

          <div class="fm-loader__chip">
            <img :src="logo" alt="FinanMap" class="fm-loader__logo" />
          </div>
        </div>

        <p class="fm-loader__title">FinanMap</p>

        <div class="fm-loader__bar" aria-hidden="true">
          <span class="fm-loader__bar-fill" />
        </div>

        <p class="fm-loader__status">Preparando seu ambiente</p>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import logo from 'src/assets/logo-sem-fundo-menor.png';
import { useThemeStore } from 'src/stores/theme-store';

defineProps<{
  visible: boolean;
}>();

const themeStore = useThemeStore();

onMounted(() => {
  themeStore.initTheme();
});
</script>

<style scoped>
.fm-loader {
  --fm-l-bg: linear-gradient(155deg, #001f3f 0%, #0d1b3e 48%, #16225a 100%);
  --fm-l-halo: radial-gradient(
    ellipse 54% 50% at 50% 48%,
    rgba(76, 68, 231, 0.28) 0%,
    rgba(49, 204, 236, 0.08) 44%,
    rgba(0, 31, 63, 0) 76%
  );
  --fm-l-chip-bg: rgba(255, 255, 255, 0.08);
  --fm-l-chip-border: rgba(255, 255, 255, 0.16);
  --fm-l-chip-shadow: 0 22px 54px -18px rgba(2, 8, 28, 0.72);
  --fm-l-track: rgba(255, 255, 255, 0.14);
  --fm-l-muted: rgba(226, 232, 240, 0.68);

  position: fixed;
  inset: 0;
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--fm-l-bg);
  overflow: hidden;
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}

.fm-loader--dark {
  --fm-l-bg: linear-gradient(160deg, #0b1026 0%, #0d111b 52%, #121313 100%);
  --fm-l-halo: radial-gradient(
    ellipse 54% 50% at 50% 48%,
    rgba(76, 68, 231, 0.22) 0%,
    rgba(38, 166, 154, 0.08) 44%,
    rgba(18, 19, 19, 0) 76%
  );
  --fm-l-chip-bg: rgba(255, 255, 255, 0.055);
  --fm-l-chip-border: rgba(255, 255, 255, 0.13);
  --fm-l-muted: rgba(203, 213, 225, 0.62);
}

/* Textura editorial discreta, igual à Landing Page e AuthShell */
.fm-loader::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.028;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.7'/%3E%3C/svg%3E");
}

.fm-loader__halo {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--fm-l-halo);
}

.fm-loader__inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  animation: fmLoaderEnter 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.fm-loader__emblem {
  position: relative;
  width: 120px;
  height: 120px;
  display: grid;
  place-items: center;
  margin-bottom: 18px;
}

.fm-loader__orbit {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform-origin: 50% 50%;
}

.fm-loader__orbit--outer {
  animation: fmLoaderSpin 2.6s linear infinite;
}

.fm-loader__orbit--inner {
  animation: fmLoaderSpin 14s linear infinite reverse;
}

.fm-loader__chip {
  position: relative;
  width: 68px;
  height: 68px;
  border-radius: 20px;
  display: grid;
  place-items: center;
  background: var(--fm-l-chip-bg);
  border: 1px solid var(--fm-l-chip-border);
  box-shadow: var(--fm-l-chip-shadow);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  animation: fmLoaderBreathe 2.8s ease-in-out infinite;
}

.fm-loader__logo {
  width: 40px;
  height: 40px;
  object-fit: contain;
}

.fm-loader__title {
  margin: 0;
  font-size: 1.55rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: #f8fafc;
  line-height: 1.15;
}

.fm-loader__bar {
  position: relative;
  width: 144px;
  height: 2px;
  margin-top: 22px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--fm-l-track);
}

.fm-loader__bar-fill {
  position: absolute;
  inset: 0;
  width: 44%;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent, #7c8cff, #31ccec, transparent);
  animation: fmLoaderSweep 1.45s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}

.fm-loader__status {
  margin: 12px 0 0;
  font-size: 0.84rem;
  font-weight: 400;
  letter-spacing: 0.01em;
  color: var(--fm-l-muted);
}

@keyframes fmLoaderEnter {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes fmLoaderSpin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes fmLoaderBreathe {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.03);
  }
}

@keyframes fmLoaderSweep {
  0% {
    transform: translateX(-120%);
  }
  100% {
    transform: translateX(340%);
  }
}

.fm-loader-fade-enter-active {
  transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-loader-fade-leave-active {
  transition:
    opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-loader-fade-enter-from,
.fm-loader-fade-leave-to {
  opacity: 0;
}

.fm-loader-fade-leave-to {
  transform: scale(1.015);
}

@media (max-width: 480px) {
  .fm-loader__emblem {
    width: 104px;
    height: 104px;
  }

  .fm-loader__chip {
    width: 60px;
    height: 60px;
    border-radius: 17px;
  }

  .fm-loader__logo {
    width: 34px;
    height: 34px;
  }

  .fm-loader__title {
    font-size: 1.38rem;
  }

  .fm-loader__bar {
    width: 128px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fm-loader__inner,
  .fm-loader__orbit--outer,
  .fm-loader__orbit--inner,
  .fm-loader__chip,
  .fm-loader__bar-fill,
  .fm-loader-fade-enter-active,
  .fm-loader-fade-leave-active {
    animation: none !important;
    transition: none !important;
  }

  .fm-loader__bar-fill {
    width: 60%;
    transform: translateX(33%);
  }
}
</style>
