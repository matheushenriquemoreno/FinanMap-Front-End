<template>
  <div
    class="fm-auth"
    :class="[
      themeStore.isDark ? 'fm-auth--dark' : 'fm-auth--light',
      { 'fm-auth--ready': estaPronto },
    ]"
  >
    <!-- Plano de fundo compartilhado com o Hero da Landing Page -->
    <div class="fm-auth__bg" aria-hidden="true">
      <LandingHeroCanvas
        :is-dark="themeStore.isDark"
        :scroll-progress="0"
        :fade-bottom="false"
        :interactive="false"
      />
      <div class="fm-auth__scrim" />
    </div>

    <!-- Header minimalista alinhado à barra da Landing Page -->
    <header class="fm-auth-nav">
      <div class="fm-auth-nav__inner">
        <router-link
          to="/apresentacao"
          class="fm-auth-nav__brand"
          aria-label="Voltar para a apresentação do FinanMap"
        >
          <img :src="logo" alt="FinanMap" class="fm-auth-nav__logo" />
          <span class="fm-auth-nav__wordmark">FinanMap</span>
        </router-link>

        <div class="fm-auth-nav__actions">
          <button
            type="button"
            class="fm-auth-nav__theme-btn"
            :aria-label="themeStore.isDark ? 'Ativar modo claro' : 'Ativar modo escuro'"
            :title="themeStore.isDark ? 'Ativar modo claro' : 'Ativar modo escuro'"
            @click="themeStore.toggleTheme()"
          >
            <q-icon :name="themeStore.isDark ? 'light_mode' : 'dark_mode'" size="18px" />
            <span class="fm-auth-nav__theme-label">
              {{ themeStore.isDark ? 'Modo claro' : 'Modo escuro' }}
            </span>
          </button>
        </div>
      </div>
    </header>

    <!-- Palco principal centralizado -->
    <main class="fm-auth-stage">
      <section class="fm-auth-card" :aria-labelledby="headingId">
        <div class="fm-auth-card__brand">
          <div class="fm-auth-chip" aria-hidden="true">
            <img :src="logo" alt="" class="fm-auth-chip__logo" />
          </div>

          <span v-if="eyebrow" class="fm-auth-eyebrow">
            <span class="fm-auth-eyebrow__dot" aria-hidden="true" />
            {{ eyebrow }}
          </span>
        </div>

        <header class="fm-auth-card__header">
          <h1 :id="headingId" class="fm-auth-card__title">{{ title }}</h1>
          <p class="fm-auth-card__subtitle">{{ subtitle }}</p>
        </header>

        <div class="fm-auth-card__body">
          <slot />
        </div>

        <p v-if="securityNote" class="fm-auth-note">
          <q-icon name="verified_user" size="15px" class="fm-auth-note__icon" />
          <span>{{ securityNote }}</span>
        </p>
      </section>

      <div v-if="$slots.footer" class="fm-auth-below">
        <slot name="footer" />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import logo from 'src/assets/logo-sem-fundo-menor.png';
import { useThemeStore } from 'src/stores/theme-store';
import LandingHeroCanvas from 'src/components/Landing/LandingHeroCanvas.vue';

interface Props {
  title: string;
  subtitle: string;
  eyebrow?: string;
  securityNote?: string;
  headingId?: string;
}

withDefaults(defineProps<Props>(), {
  eyebrow: '',
  securityNote: '',
  headingId: 'fm-auth-heading',
});

const themeStore = useThemeStore();
const estaPronto = ref(false);
let introRafId: number | null = null;

onMounted(() => {
  themeStore.initTheme();
  introRafId = requestAnimationFrame(() => {
    estaPronto.value = true;
    introRafId = null;
  });
});

onUnmounted(() => {
  if (introRafId !== null) {
    cancelAnimationFrame(introRafId);
    introRafId = null;
  }
});

defineOptions({
  name: 'AuthShell',
});
</script>

<style lang="scss">
/* Estilos isolados sob .fm-auth para compartilhar o mesmo visual entre Login e Cadastro */
.fm-auth {
  --fm-auth-surface: rgba(255, 255, 255, 0.94);
  --fm-auth-border: rgba(255, 255, 255, 0.72);
  --fm-auth-top-highlight: rgba(255, 255, 255, 0.95);
  --fm-auth-shadow:
    0 28px 80px -18px rgba(3, 10, 30, 0.56),
    0 0 0 1px rgba(15, 23, 42, 0.05);
  --fm-auth-title: #0f172a;
  --fm-auth-muted: #525866;
  --fm-auth-label: #1e293b;
  --fm-auth-divider: rgba(15, 23, 42, 0.09);
  --fm-auth-accent: #1d169c;
  --fm-auth-accent-hover: #2f28b5;
  --fm-auth-link: #1d169c;
  --fm-auth-link-hover: #140f73;
  --fm-auth-cta-shadow: 0 12px 28px -10px rgba(29, 22, 156, 0.48);
  --fm-auth-eyebrow-bg: rgba(29, 22, 156, 0.075);
  --fm-auth-eyebrow-border: rgba(29, 22, 156, 0.16);
  --fm-auth-eyebrow-text: #1d169c;
  --fm-auth-eyebrow-dot: #16a34a;
  --fm-auth-chip-bg: #f8fafc;
  --fm-auth-chip-border: rgba(15, 23, 42, 0.09);
  --fm-auth-chip-shadow: 0 12px 26px -10px rgba(15, 23, 42, 0.22);
  --fm-auth-input-bg: #f8fafc;
  --fm-auth-input-bg-hover: #f1f5f9;
  --fm-auth-input-bg-focus: #ffffff;
  --fm-auth-input-border: rgba(15, 23, 42, 0.14);
  --fm-auth-input-border-hover: rgba(15, 23, 42, 0.26);
  --fm-auth-input-text: #0f172a;
  --fm-auth-input-placeholder: #7a8394;
  --fm-auth-input-icon: #64748b;
  --fm-auth-focus-ring: rgba(29, 22, 156, 0.16);
  --fm-auth-note-text: #64748b;
  --fm-auth-note-icon: #16a34a;
  --fm-auth-error: #b91c1c;
  --fm-auth-error-ring: rgba(185, 28, 28, 0.14);

  position: relative;
  min-height: 100svh;
  width: 100%;
  overflow-x: clip;
  display: flex;
  flex-direction: column;
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
  color: var(--fm-auth-title);
  background: linear-gradient(155deg, #001f3f 0%, #0d1b3e 48%, #16225a 100%);
  transition: background 320ms ease;
}

.fm-auth--dark {
  --fm-auth-surface: rgba(18, 21, 30, 0.8);
  --fm-auth-border: rgba(255, 255, 255, 0.12);
  --fm-auth-top-highlight: rgba(164, 176, 255, 0.26);
  --fm-auth-shadow:
    0 32px 92px -18px rgba(0, 0, 0, 0.72),
    0 0 0 1px rgba(255, 255, 255, 0.04);
  --fm-auth-title: #f8fafc;
  --fm-auth-muted: #9aa4b8;
  --fm-auth-label: #e2e8f0;
  --fm-auth-divider: rgba(255, 255, 255, 0.1);
  --fm-auth-accent: #4c44e7;
  --fm-auth-accent-hover: #6159f0;
  --fm-auth-link: #8e9bff;
  --fm-auth-link-hover: #b3bcff;
  --fm-auth-cta-shadow: 0 12px 30px -10px rgba(76, 68, 231, 0.56);
  --fm-auth-eyebrow-bg: rgba(124, 140, 255, 0.12);
  --fm-auth-eyebrow-border: rgba(124, 140, 255, 0.26);
  --fm-auth-eyebrow-text: #b3bcff;
  --fm-auth-eyebrow-dot: #4ade80;
  --fm-auth-chip-bg: rgba(255, 255, 255, 0.06);
  --fm-auth-chip-border: rgba(255, 255, 255, 0.14);
  --fm-auth-chip-shadow: 0 14px 28px -12px rgba(0, 0, 0, 0.65);
  --fm-auth-input-bg: rgba(255, 255, 255, 0.045);
  --fm-auth-input-bg-hover: rgba(255, 255, 255, 0.07);
  --fm-auth-input-bg-focus: rgba(255, 255, 255, 0.075);
  --fm-auth-input-border: rgba(255, 255, 255, 0.14);
  --fm-auth-input-border-hover: rgba(255, 255, 255, 0.24);
  --fm-auth-input-text: #f8fafc;
  --fm-auth-input-placeholder: #7c8599;
  --fm-auth-input-icon: #8d97ac;
  --fm-auth-focus-ring: rgba(124, 140, 255, 0.22);
  --fm-auth-note-text: #94a3b8;
  --fm-auth-note-icon: #4ade80;
  --fm-auth-error: #f87171;
  --fm-auth-error-ring: rgba(248, 113, 113, 0.2);

  background: linear-gradient(160deg, #0b1026 0%, #0d111b 52%, #121313 100%);
}

/* Granulado editorial discreto, igual à Landing Page (data URI local, sem CDN) */
.fm-auth::after {
  content: '';
  position: fixed;
  inset: 0;
  z-index: 30;
  pointer-events: none;
  opacity: 0.028;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.7'/%3E%3C/svg%3E");
}

.fm-auth__bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.fm-auth__scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 56% 52% at 50% 50%, rgba(4, 10, 28, 0.12) 0%, rgba(4, 10, 28, 0.42) 100%),
    linear-gradient(180deg, rgba(0, 18, 42, 0.34) 0%, rgba(0, 18, 42, 0) 24%, rgba(4, 10, 28, 0.28) 100%);
}

.fm-auth--dark .fm-auth__scrim {
  background:
    radial-gradient(ellipse 56% 52% at 50% 50%, rgba(8, 10, 18, 0.16) 0%, rgba(8, 10, 18, 0.56) 100%),
    linear-gradient(180deg, rgba(8, 10, 18, 0.38) 0%, rgba(8, 10, 18, 0) 24%, rgba(8, 10, 18, 0.44) 100%);
}

/* ===== Barra superior minimalista ===== */
.fm-auth-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
  padding: 16px clamp(16px, 4vw, 48px);
  color: #ffffff;
}

.fm-auth-nav__inner {
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.fm-auth-nav__brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #ffffff;
  text-decoration: none;
  flex-shrink: 0;
  padding: 4px 6px 4px 0;
  border-radius: 10px;
  transition: opacity 180ms ease;
}

.fm-auth-nav__brand:hover {
  opacity: 0.9;
}

.fm-auth-nav__logo {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.fm-auth-nav__wordmark {
  font-size: 1.2rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.fm-auth-nav__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.fm-auth-nav__theme-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 38px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(255, 255, 255, 0.09);
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 500;
  letter-spacing: -0.005em;
  cursor: pointer;
  white-space: nowrap;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    transform 180ms ease;
}

.fm-auth-nav__theme-btn:hover {
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.36);
  transform: translateY(-1px);
}

/* ===== Palco principal e cartão ===== */
.fm-auth-stage {
  position: relative;
  z-index: 10;
  flex: 1 1 auto;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 84px clamp(16px, 4vw, 32px) 40px;
  gap: 18px;
}

.fm-auth-card {
  position: relative;
  width: 100%;
  max-width: 440px;
  padding: clamp(28px, 4.5vw, 38px);
  border-radius: 24px;
  background-color: var(--fm-auth-surface);
  border: 1px solid var(--fm-auth-border);
  box-shadow: var(--fm-auth-shadow);
  backdrop-filter: blur(22px) saturate(145%);
  -webkit-backdrop-filter: blur(22px) saturate(145%);
  overflow: hidden;
  opacity: 0;
  transform: translateY(18px) scale(0.985);
  transition:
    opacity 540ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 540ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 280ms ease,
    border-color 280ms ease,
    box-shadow 280ms ease;
}

/* Filete luminoso sutil na borda superior do cartão */
.fm-auth-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 24px;
  right: 24px;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--fm-auth-top-highlight) 50%,
    transparent 100%
  );
  pointer-events: none;
}

.fm-auth--ready .fm-auth-card {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.fm-auth-card__brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 22px;
}

.fm-auth-chip {
  width: 50px;
  height: 50px;
  border-radius: 15px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background-color: var(--fm-auth-chip-bg);
  border: 1px solid var(--fm-auth-chip-border);
  box-shadow: var(--fm-auth-chip-shadow);
  transition:
    background-color 240ms ease,
    border-color 240ms ease;
}

.fm-auth-chip__logo {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.fm-auth-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--fm-auth-eyebrow-text);
  background-color: var(--fm-auth-eyebrow-bg);
  border: 1px solid var(--fm-auth-eyebrow-border);
  white-space: nowrap;
}

.fm-auth-eyebrow__dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background-color: var(--fm-auth-eyebrow-dot);
  flex-shrink: 0;
}

.fm-auth-card__header {
  margin-bottom: 24px;
}

.fm-auth-card__title {
  margin: 0;
  font-size: clamp(1.6rem, 3.2vw, 1.95rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.03em;
  color: var(--fm-auth-title);
}

.fm-auth-card__subtitle {
  margin: 8px 0 0;
  font-size: 0.94rem;
  line-height: 1.5;
  color: var(--fm-auth-muted);
  text-wrap: balance;
}

/* ===== Formulário interno reutilizável ===== */
.fm-auth-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.fm-auth-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.fm-auth-label {
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: -0.005em;
  color: var(--fm-auth-label);
}

.fm-auth-input {
  .q-field__control {
    height: 46px;
    min-height: 46px;
    border-radius: 12px;
    border: 1px solid var(--fm-auth-input-border);
    background-color: var(--fm-auth-input-bg);
    padding: 0 12px;
    transition:
      background-color 180ms ease,
      border-color 180ms ease,
      box-shadow 180ms ease;

    &::before,
    &::after {
      display: none !important;
    }
  }

  .q-field__control:hover {
    background-color: var(--fm-auth-input-bg-hover);
    border-color: var(--fm-auth-input-border-hover);
  }

  &.q-field--focused .q-field__control {
    background-color: var(--fm-auth-input-bg-focus);
    border-color: var(--fm-auth-accent);
    box-shadow: 0 0 0 3px var(--fm-auth-focus-ring);
  }

  &.q-field--dark.q-field--focused .q-field__control {
    border-color: var(--fm-auth-link);
  }

  &.q-field--error .q-field__control,
  &.q-field--error.q-field--focused .q-field__control,
  &.q-field--dark.q-field--error.q-field--focused .q-field__control {
    border-color: var(--fm-auth-error);
    box-shadow: 0 0 0 3px var(--fm-auth-error-ring);
  }

  &.q-field--error .q-field__prepend {
    color: var(--fm-auth-error);
  }

  .q-field__native {
    color: var(--fm-auth-input-text) !important;
    font-size: 0.94rem;
    font-weight: 400;
    padding: 0;
    height: 44px;

    &::placeholder {
      color: var(--fm-auth-input-placeholder);
      opacity: 1;
    }
  }

  .q-field__prepend,
  .q-field__append {
    height: 44px;
  }

  .q-field__prepend {
    padding-right: 10px;
    color: var(--fm-auth-input-icon);
    transition: color 180ms ease;
  }

  &.q-field--focused:not(.q-field--error) .q-field__prepend {
    color: var(--fm-auth-link);
  }

  .q-field__bottom {
    padding: 5px 4px 0;
    font-size: 0.78rem;
    color: var(--fm-auth-error);
  }
}

.fm-auth-submit {
  width: 100%;
  min-height: 48px;
  margin-top: 4px;
  border-radius: 12px;
  background-color: var(--fm-auth-accent) !important;
  color: #ffffff !important;
  font-size: 0.96rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  box-shadow: var(--fm-auth-cta-shadow);
  transition:
    background-color 200ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 200ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1);

  &:hover:not(.disabled) {
    background-color: var(--fm-auth-accent-hover) !important;
    transform: translateY(-1px);
  }

  .q-btn__content {
    gap: 8px;
  }
}

.fm-auth-divider {
  height: 1px;
  background-color: var(--fm-auth-divider);
  margin: 22px 0 18px;
}

.fm-auth-switch {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 0.9rem;
  color: var(--fm-auth-muted);
}

.fm-auth-switch__link {
  color: var(--fm-auth-link);
  font-weight: 600;
  text-decoration: none;
  padding: 2px 4px;
  border-radius: 6px;
  transition: color 180ms ease;

  &:hover {
    color: var(--fm-auth-link-hover);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

.fm-auth-note {
  margin: 18px 0 0;
  padding-top: 14px;
  border-top: 1px solid var(--fm-auth-divider);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  font-size: 0.79rem;
  line-height: 1.4;
  color: var(--fm-auth-note-text);
  text-align: center;
}

.fm-auth-note__icon {
  color: var(--fm-auth-note-icon);
  flex-shrink: 0;
}

/* Link discreto abaixo do cartão sobre o fundo orbital */
.fm-auth-below {
  display: flex;
  justify-content: center;
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 540ms cubic-bezier(0.22, 1, 0.36, 1) 110ms,
    transform 540ms cubic-bezier(0.22, 1, 0.36, 1) 110ms;
}

.fm-auth--ready .fm-auth-below {
  opacity: 1;
  transform: translateY(0);
}

.fm-auth-back {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 16px;
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.82);
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  border: 1px solid transparent;
  transition:
    color 180ms ease,
    background-color 180ms ease,
    border-color 180ms ease;

  &:hover {
    color: #ffffff;
    background-color: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.16);
  }
}

/* Foco visível acessível */
.fm-auth :focus-visible {
  outline: 2px solid #8e9bff;
  outline-offset: 2px;
}

/* ===== Responsividade ===== */
@media (max-width: 599px) {
  .fm-auth-nav {
    padding: 12px 14px;
  }

  .fm-auth-nav__logo {
    width: 26px;
    height: 26px;
  }

  .fm-auth-nav__wordmark {
    font-size: 1.05rem;
  }

  .fm-auth-nav__theme-btn {
    height: 36px;
    padding: 0 12px;
    font-size: 0.8rem;
  }

  .fm-auth-stage {
    padding: 72px 14px 28px;
    gap: 14px;
  }

  .fm-auth-card {
    padding: 24px 20px;
    border-radius: 20px;
  }

  .fm-auth-card__brand {
    margin-bottom: 18px;
  }

  .fm-auth-chip {
    width: 44px;
    height: 44px;
    border-radius: 13px;
  }

  .fm-auth-chip__logo {
    width: 28px;
    height: 28px;
  }

  .fm-auth-card__header {
    margin-bottom: 20px;
  }
}

@media (max-width: 420px) {
  .fm-auth-nav__theme-btn {
    width: 36px;
    padding: 0;
  }

  .fm-auth-nav__theme-label {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fm-auth-card,
  .fm-auth-below,
  .fm-auth-submit,
  .fm-auth-nav__theme-btn {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
