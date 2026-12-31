<template>
  <div
    class="fm-landing"
    :class="[
      themeStore.isDark ? 'fm-landing--dark' : 'fm-landing--light',
      { 'fm-landing--ready': estaPronto, 'fm-landing--scrolled': headerSolido },
    ]"
  >
    <!-- Link de salto acessível (compatível com Hash Router) -->
    <button
      type="button"
      class="fm-skip-link"
      @click="focarConteudoPrincipal"
    >
      Pular para o conteúdo principal
    </button>

    <!-- Header fixo transparente sobre o Hero, com superfície translúcida após rolar -->
    <header class="fm-nav" :class="{ 'fm-nav--scrolled': headerSolido }">
      <div class="fm-nav__inner">
        <button
          type="button"
          class="fm-nav__brand"
          aria-label="Voltar ao topo do FinanMap"
          @click="voltarAoTopo"
        >
          <img :src="logo" alt="FinanMap" class="fm-nav__logo" />
          <span class="fm-nav__wordmark">FinanMap</span>
        </button>

        <nav class="fm-nav__links" aria-label="Navegação da apresentação">
          <button
            v-for="item in linksNavegacao"
            :key="item.id"
            type="button"
            class="fm-nav__link"
            @click="rolarParaSecao(item.id)"
          >
            {{ item.label }}
          </button>
        </nav>

        <div class="fm-nav__actions">
          <button
            type="button"
            class="fm-nav__theme-btn"
            :aria-label="themeStore.isDark ? 'Ativar modo claro' : 'Ativar modo escuro'"
            :title="themeStore.isDark ? 'Modo claro' : 'Modo escuro'"
            @click="themeStore.toggleTheme()"
          >
            <q-icon :name="themeStore.isDark ? 'light_mode' : 'dark_mode'" size="19px" />
          </button>

          <router-link to="/login" class="fm-nav__login">Entrar</router-link>

          <router-link to="/register" class="fm-nav__cta">Criar conta</router-link>
        </div>
      </div>
    </header>

    <main id="conteudo-principal" tabindex="-1">
      <!-- Seção 1: Hero Full-Bleed com escultura orbital 3D interativa -->
      <section ref="heroRef" class="fm-hero" aria-labelledby="fm-hero-title">
        <LandingHeroCanvas :is-dark="themeStore.isDark" :scroll-progress="heroScroll" />

        <div class="fm-hero__scrim" aria-hidden="true" />

        <div class="fm-hero__content" :style="heroTextStyle">
          <h1 id="fm-hero-title" class="fm-hero__title">
            <span
              v-for="(palavra, idx) in palavrasHero"
              :key="`hero-w-${idx}`"
              class="fm-word-mask"
            >
              <span
                class="fm-word-inner"
                :style="{ transitionDelay: `${idx * 55}ms` }"
              >
                {{ palavra }}
              </span>
            </span>
          </h1>

          <p class="fm-hero__subtitle">
            Acompanhe rendimentos, despesas, metas, compras planejadas e custos fixos em um sistema
            simples, rápido e sem senha.
          </p>

          <div class="fm-hero__actions">
            <router-link to="/register" class="fm-btn fm-btn--primary">
              Criar conta grátis
              <q-icon name="arrow_forward" size="18px" />
            </router-link>

            <router-link to="/login" class="fm-hero__text-link">Já tenho conta</router-link>
          </div>
        </div>

        <button
          type="button"
          class="fm-hero__explore"
          aria-label="Explorar o tour interativo do sistema"
          @click="rolarParaSecao('sec-tour')"
        >
          <span>Explorar o sistema</span>
          <q-icon name="keyboard_arrow_down" size="18px" />
        </button>
      </section>

      <!-- Seção 2: Manifesto com reveal palavra por palavra -->
      <div id="sec-manifesto" class="fm-section-anchor">
        <LandingManifesto :is-dark="themeStore.isDark" />
      </div>

      <!-- Seção 3: Tour Cinematográfico pelos prints reais -->
      <div id="sec-tour" class="fm-section-anchor">
        <LandingProductTour :is-dark="themeStore.isDark" />
      </div>

      <!-- Seção 4: Portal de profundidade topográfica -->
      <div id="sec-portal" class="fm-section-anchor">
        <LandingDepthPortal :is-dark="themeStore.isDark" />
      </div>

      <!-- Seção 5: Bento grid com micro-simulações interativas -->
      <div id="sec-recursos" class="fm-section-anchor">
        <LandingCapabilitiesBento :is-dark="themeStore.isDark" />
      </div>

      <!-- Seção 6: Fechamento cinematográfico e CTA final -->
      <section
        id="sec-acesso"
        ref="contatoRef"
        class="fm-contact"
        aria-labelledby="fm-contact-title"
      >
        <LandingWavesCanvas :is-dark="themeStore.isDark" />

        <div class="fm-contact__inner">
          <div class="fm-contact__head" :class="{ 'fm-contact__head--in': contatoVisivel }">
            <h2 id="fm-contact-title" class="fm-contact__title">
              <span
                v-for="(palavra, idx) in palavrasContato"
                :key="`cta-w-${idx}`"
                class="fm-word-mask"
              >
                <span
                  class="fm-word-inner"
                  :style="{ transitionDelay: `${idx * 50}ms` }"
                >
                  {{ palavra }}
                </span>
              </span>
            </h2>

            <p class="fm-contact__subtitle">
              Sem senhas para decorar ou redefinir. Informe seu e-mail, receba um código de acesso
              e entre direto no controle das suas finanças.
            </p>

            <div class="fm-contact__actions">
              <router-link to="/register" class="fm-btn fm-btn--primary">
                Criar minha conta
                <q-icon name="arrow_forward" size="18px" />
              </router-link>

              <router-link to="/login" class="fm-contact__link">
                Entrar com meu e-mail
              </router-link>
            </div>
          </div>

          <!-- Selo tátil + feixe vertical guiado pelo scroll -->
          <div ref="beamRef" class="fm-contact__emblem" aria-hidden="true">
            <div class="fm-chip" :class="{ 'fm-chip--in': contatoVisivel }">
              <img :src="logo" alt="" class="fm-chip__logo" />
            </div>
            <div class="fm-beam" :style="beamStyle" />
          </div>

          <footer class="fm-footer">
            <div class="fm-footer__brand">
              <img :src="logo" alt="FinanMap" class="fm-footer__logo" />
              <div>
                <strong class="fm-footer__name">FinanMap</strong>
                <span class="fm-footer__tagline">Gestão clara para suas finanças pessoais.</span>
              </div>
            </div>

            <div class="fm-footer__links">
              <router-link to="/login" class="fm-footer__link">Entrar</router-link>
              <router-link to="/register" class="fm-footer__link">Criar conta</router-link>
              <button type="button" class="fm-footer__link" @click="voltarAoTopo">
                Voltar ao topo
              </button>
            </div>
          </footer>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, type CSSProperties } from 'vue';
import logo from 'src/assets/logo-sem-fundo-menor.png';
import { useThemeStore } from 'src/stores/theme-store';
import LandingHeroCanvas from 'src/components/Landing/LandingHeroCanvas.vue';
import LandingManifesto from 'src/components/Landing/LandingManifesto.vue';
import LandingProductTour from 'src/components/Landing/LandingProductTour.vue';
import LandingDepthPortal from 'src/components/Landing/LandingDepthPortal.vue';
import LandingCapabilitiesBento from 'src/components/Landing/LandingCapabilitiesBento.vue';
import LandingWavesCanvas from 'src/components/Landing/LandingWavesCanvas.vue';
import {
  splitWords,
  useReducedMotion,
  useRevealOnScroll,
  useScrollProgress,
} from 'src/composables/landing/useLandingMotion';

const themeStore = useThemeStore();
const reducedMotion = useReducedMotion();

const estaPronto = ref(false);
const headerSolido = ref(false);

const heroRef = ref<HTMLElement | null>(null);
const contatoRef = ref<HTMLElement | null>(null);
const beamRef = ref<HTMLElement | null>(null);

const { progress: heroScroll } = useScrollProgress(heroRef, { lerp: 0.12, mode: 'hero' });
const { progress: beamProgress } = useScrollProgress(beamRef, { lerp: 0.1, mode: 'section' });
const contatoVisivel = useRevealOnScroll(contatoRef, 0.2);

const palavrasHero = splitWords('Mapa claro para cada decisão do seu dinheiro.');
const palavrasContato = splitWords('Comece hoje em menos de um minuto.');

const linksNavegacao = [
  { id: 'sec-manifesto', label: 'Visão geral' },
  { id: 'sec-tour', label: 'Tour interativo' },
  { id: 'sec-recursos', label: 'Recursos' },
  { id: 'sec-acesso', label: 'Acesso' },
] as const;

const heroTextStyle = computed<CSSProperties>(() => {
  if (reducedMotion.value) return {};
  const p = heroScroll.value;
  return {
    transform: `translate3d(0, ${(-p * 64).toFixed(2)}px, 0)`,
    opacity: String(Math.max(0, 1 - p * 1.45).toFixed(3)),
  };
});

const beamStyle = computed<CSSProperties>(() => {
  if (reducedMotion.value) return { transform: 'scaleY(1)' };
  const escala = Math.min(1, Math.max(0.15, beamProgress.value * 1.15));
  return {
    transform: `scaleY(${escala.toFixed(3)})`,
  };
});

function atualizarHeader() {
  headerSolido.value = window.scrollY > 40;
}

function rolarParaSecao(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: reducedMotion.value ? 'auto' : 'smooth', block: 'start' });
}

function voltarAoTopo() {
  window.scrollTo({ top: 0, behavior: reducedMotion.value ? 'auto' : 'smooth' });
}

function focarConteudoPrincipal() {
  const main = document.getElementById('conteudo-principal');
  if (!main) return;
  main.focus({ preventScroll: true });
  main.scrollIntoView({ behavior: reducedMotion.value ? 'auto' : 'smooth', block: 'start' });
}

let introRafId: number | null = null;

onMounted(() => {
  themeStore.initTheme();
  atualizarHeader();
  window.addEventListener('scroll', atualizarHeader, { passive: true });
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
  window.removeEventListener('scroll', atualizarHeader);
});

defineOptions({
  name: 'LandingPage',
});
</script>

<style scoped>
/* overflow-x: clip preserva position: sticky nas seções internas (tour e portal) */
.fm-landing {
  --fm-accent: #1d169c;
  --fm-accent-soft: rgba(29, 22, 156, 0.12);
  --fm-accent-bright: #4c44e7;
  --fm-cta-bg: #1d169c;
  --fm-cta-text: #ffffff;
  --fm-cta-hover: #2f28b5;
  --fm-surface-glass: rgba(255, 255, 255, 0.84);
  --fm-border-subtle: rgba(15, 23, 42, 0.09);
  --fm-muted: #525866;

  position: relative;
  min-height: 100svh;
  width: 100%;
  overflow-x: clip;
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}

.fm-landing--dark {
  --fm-accent: #7c8cff;
  --fm-accent-soft: rgba(124, 140, 255, 0.14);
  --fm-accent-bright: #7c8cff;
  --fm-cta-bg: #4c44e7;
  --fm-cta-text: #ffffff;
  --fm-cta-hover: #6159f0;
  --fm-surface-glass: rgba(18, 19, 19, 0.82);
  --fm-border-subtle: rgba(255, 255, 255, 0.1);
  --fm-muted: #b0b0b0;
}

/* Link de salto acessível */
.fm-skip-link {
  position: fixed;
  top: -100px;
  left: 16px;
  z-index: 120;
  padding: 10px 18px;
  border: 0;
  border-radius: 10px;
  background-color: #1d169c;
  color: #ffffff;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
  transition: top 160ms ease;
}

.fm-skip-link:focus-visible {
  top: 14px;
}

/* Textura sutil de granulado editorial (sem CDN, data URI local) */
.fm-landing::after {
  content: '';
  position: fixed;
  inset: 0;
  z-index: 40;
  pointer-events: none;
  opacity: 0.028;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.7'/%3E%3C/svg%3E");
}

/* ===== Header ===== */
.fm-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  padding: 14px clamp(16px, 4vw, 48px);
  color: #ffffff;
  border-bottom: 1px solid transparent;
  transition:
    background-color 220ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 220ms cubic-bezier(0.22, 1, 0.36, 1),
    color 220ms cubic-bezier(0.22, 1, 0.36, 1),
    backdrop-filter 220ms ease;
}

.fm-nav--scrolled {
  background-color: var(--fm-surface-glass);
  border-bottom-color: var(--fm-border-subtle);
  color: var(--text-primary);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.fm-nav__inner {
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.fm-nav__brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}

.fm-nav__logo {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.fm-nav__wordmark {
  font-size: 1.2rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.fm-nav__links {
  display: flex;
  align-items: center;
  gap: 28px;
}

.fm-nav__link {
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.82;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  padding: 6px 0;
  white-space: nowrap;
  transition: opacity 180ms ease;
}

.fm-nav__link:hover,
.fm-nav__link:focus-visible {
  opacity: 1;
}

.fm-nav__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.fm-nav__theme-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.08);
  color: inherit;
  cursor: pointer;
  flex-shrink: 0;
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    transform 180ms ease;
}

.fm-nav--scrolled .fm-nav__theme-btn {
  border-color: var(--fm-border-subtle);
  background: transparent;
}

.fm-nav__theme-btn:hover {
  transform: scale(1.05);
}

.fm-nav__login {
  color: inherit;
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
  padding: 8px 12px;
  border-radius: 999px;
  white-space: nowrap;
  opacity: 0.9;
  transition: opacity 180ms ease;
}

.fm-nav__login:hover,
.fm-nav__login:focus-visible {
  opacity: 1;
}

.fm-nav__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 18px;
  border-radius: 999px;
  background-color: #ffffff;
  color: #0d1b3e;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 600;
  white-space: nowrap;
  transition:
    background-color 180ms ease,
    color 180ms ease,
    transform 180ms ease;
}

.fm-nav--scrolled .fm-nav__cta {
  background-color: var(--fm-cta-bg);
  color: var(--fm-cta-text);
}

.fm-nav__cta:hover {
  transform: translateY(-1px);
}

/* ===== Hero ===== */
.fm-hero {
  position: relative;
  min-height: 100svh;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 112px clamp(20px, 5vw, 64px) 96px;
  color: #ffffff;
  text-align: center;
  overflow: hidden;
  background: linear-gradient(155deg, #001f3f 0%, #0d1b3e 48%, #16225a 100%);
}

.fm-landing--dark .fm-hero {
  background: linear-gradient(160deg, #0b1026 0%, #101426 52%, #121313 100%);
}

.fm-hero__scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    radial-gradient(ellipse 60% 48% at 50% 48%, rgba(5, 10, 28, 0.56) 0%, rgba(5, 10, 28, 0) 100%),
    linear-gradient(180deg, rgba(0, 18, 42, 0.36) 0%, rgba(0, 18, 42, 0) 28%, rgba(247, 247, 247, 0.06) 86%, var(--bg-primary) 100%);
}

.fm-landing--dark .fm-hero__scrim {
  background:
    radial-gradient(ellipse 60% 48% at 50% 48%, rgba(8, 10, 18, 0.62) 0%, rgba(8, 10, 18, 0) 100%),
    linear-gradient(180deg, rgba(8, 10, 18, 0.42) 0%, rgba(8, 10, 18, 0) 30%, rgba(18, 19, 19, 0.25) 84%, var(--bg-primary) 100%);
}

.fm-hero__content {
  position: relative;
  z-index: 2;
  max-width: 980px;
  display: flex;
  flex-direction: column;
  align-items: center;
  will-change: transform, opacity;
}

.fm-hero__title {
  margin: 0;
  font-size: clamp(2.45rem, 6.2vw, 5.4rem);
  font-weight: 700;
  line-height: 1.02;
  letter-spacing: -0.04em;
  color: #ffffff;
  text-shadow: 0 4px 32px rgba(4, 9, 26, 0.48);
  text-wrap: balance;
}

.fm-word-mask {
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
  padding-bottom: 0.08em;
  margin-right: 0.24em;
}

.fm-word-mask:last-child {
  margin-right: 0;
}

.fm-word-inner {
  display: inline-block;
  opacity: 0;
  transform: translateY(105%);
  transition:
    opacity 720ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 720ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-landing--ready .fm-hero__title .fm-word-inner,
.fm-contact__head--in .fm-contact__title .fm-word-inner {
  opacity: 1;
  transform: translateY(0);
}

.fm-hero__subtitle {
  margin: 26px 0 0;
  max-width: 54ch;
  font-size: clamp(1rem, 1.4vw, 1.2rem);
  line-height: 1.55;
  font-weight: 400;
  color: rgba(235, 240, 255, 0.88);
  text-shadow: 0 2px 18px rgba(4, 9, 26, 0.52);
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity 680ms cubic-bezier(0.22, 1, 0.36, 1) 280ms,
    transform 680ms cubic-bezier(0.22, 1, 0.36, 1) 280ms;
}

.fm-landing--ready .fm-hero__subtitle {
  opacity: 1;
  transform: translateY(0);
}

.fm-hero__actions {
  margin-top: 34px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 18px;
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity 680ms cubic-bezier(0.22, 1, 0.36, 1) 380ms,
    transform 680ms cubic-bezier(0.22, 1, 0.36, 1) 380ms;
}

.fm-landing--ready .fm-hero__actions {
  opacity: 1;
  transform: translateY(0);
}

.fm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 50px;
  padding: 0 28px;
  border-radius: 999px;
  text-decoration: none;
  font-size: 0.96rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  transition:
    background-color 200ms cubic-bezier(0.22, 1, 0.36, 1),
    color 200ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 200ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-btn--primary {
  background-color: #ffffff;
  color: #0d1b3e;
  box-shadow: 0 12px 32px rgba(4, 12, 34, 0.32);
}

.fm-btn--primary:hover {
  background-color: #e6ebff;
  transform: translateY(-2px);
}

.fm-contact .fm-btn--primary {
  background-color: var(--fm-cta-bg);
  color: var(--fm-cta-text);
  box-shadow: 0 12px 30px rgba(29, 22, 156, 0.28);
}

.fm-contact .fm-btn--primary:hover {
  background-color: var(--fm-cta-hover);
}

.fm-hero__text-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: #ffffff;
  text-decoration: underline;
  text-underline-offset: 4px;
  text-decoration-thickness: 1px;
  text-decoration-color: rgba(255, 255, 255, 0.56);
  font-size: 0.95rem;
  font-weight: 500;
  padding: 6px 8px;
  transition: text-decoration-color 180ms ease, opacity 180ms ease;
}

.fm-hero__text-link:hover {
  text-decoration-color: #ffffff;
}

.fm-hero__explore {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  gap: 6px;
  border: 0;
  background: transparent;
  color: #1e2438;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  padding: 8px 14px;
  border-radius: 999px;
  white-space: nowrap;
  transition: color 180ms ease, transform 180ms ease;
}

.fm-landing--dark .fm-hero__explore {
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 2px 14px rgba(4, 9, 26, 0.72);
}

.fm-hero__explore:hover {
  color: var(--fm-accent);
  transform: translateX(-50%) translateY(2px);
}

.fm-landing--dark .fm-hero__explore:hover {
  color: #ffffff;
}

/* ===== Âncoras de seção ===== */
.fm-section-anchor {
  position: relative;
  scroll-margin-top: 72px;
}

/* ===== Seção Final / Contato ===== */
.fm-contact {
  position: relative;
  overflow: hidden;
  padding: clamp(96px, 12vw, 156px) clamp(20px, 5vw, 64px) 0;
  background-color: var(--bg-primary);
}

.fm-contact__inner {
  position: relative;
  z-index: 2;
  max-width: 1180px;
  margin: 0 auto;
}

.fm-contact__head {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.fm-contact__title {
  margin: 0;
  max-width: 18ch;
  font-size: clamp(2.1rem, 4.6vw, 3.85rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.035em;
  color: var(--text-primary);
  text-wrap: balance;
}

.fm-contact__subtitle {
  margin: 20px 0 0;
  max-width: 52ch;
  font-size: clamp(1rem, 1.2vw, 1.12rem);
  line-height: 1.6;
  color: var(--fm-muted);
  text-wrap: balance;
}

.fm-contact__actions {
  margin-top: 32px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 18px;
}

.fm-contact__link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--text-primary);
  text-decoration: underline;
  text-underline-offset: 4px;
  text-decoration-thickness: 1px;
  text-decoration-color: var(--border-color);
  font-size: 0.95rem;
  font-weight: 500;
  padding: 4px 6px;
  transition: color 180ms ease, text-decoration-color 180ms ease;
}

.fm-contact__link:hover {
  color: var(--fm-accent);
  text-decoration-color: var(--fm-accent);
}

/* Selo + feixe vertical inspirado no Voss */
.fm-contact__emblem {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: clamp(56px, 7vw, 88px);
}

.fm-chip {
  width: 76px;
  height: 76px;
  border-radius: 22px;
  display: grid;
  place-items: center;
  background-color: var(--bg-card);
  border: 1px solid var(--fm-border-subtle);
  box-shadow: 0 18px 38px -12px var(--shadow-color);
  transform: scale(0.84) rotate(-8deg);
  opacity: 0;
  transition:
    transform 680ms cubic-bezier(0.22, 1, 0.36, 1) 180ms,
    opacity 680ms cubic-bezier(0.22, 1, 0.36, 1) 180ms;
}

.fm-chip--in {
  transform: scale(1) rotate(0deg);
  opacity: 1;
}

.fm-chip__logo {
  width: 44px;
  height: 44px;
  object-fit: contain;
}

.fm-beam {
  width: 2px;
  height: clamp(96px, 12vw, 152px);
  transform-origin: 50% 0;
  background: linear-gradient(180deg, var(--fm-accent-bright) 0%, transparent 100%);
  will-change: transform;
}

/* Rodapé enxuto */
.fm-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
  padding: 26px 0 34px;
  border-top: 1px solid var(--fm-border-subtle);
}

.fm-footer__brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.fm-footer__logo {
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.fm-footer__name {
  display: block;
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.2;
}

.fm-footer__tagline {
  display: block;
  font-size: 0.85rem;
  color: var(--fm-muted);
}

.fm-footer__links {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.fm-footer__link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--fm-muted);
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  padding: 4px 0;
  transition: color 180ms ease;
}

.fm-footer__link:hover,
.fm-footer__link:focus-visible {
  color: var(--text-primary);
}

/* Foco visível acessível */
.fm-landing :focus-visible {
  outline: 2px solid var(--fm-accent-bright);
  outline-offset: 3px;
}

/* ===== Responsividade ===== */
@media (max-width: 900px) {
  .fm-nav__links {
    display: none;
  }
}

@media (max-width: 599px) {
  .fm-nav {
    padding: 12px 14px;
  }

  .fm-nav__inner {
    gap: 8px;
  }

  .fm-nav__logo {
    width: 26px;
    height: 26px;
  }

  .fm-nav__wordmark {
    font-size: 1.02rem;
  }

  .fm-nav__actions {
    gap: 6px;
  }

  .fm-nav__theme-btn {
    width: 40px;
    height: 40px;
  }

  .fm-nav__login {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    font-size: 0.82rem;
    padding: 6px 8px;
  }

  .fm-nav__cta {
    min-height: 40px;
    padding: 0 12px;
    font-size: 0.8rem;
  }

  .fm-hero {
    padding: 96px 18px 88px;
  }

  .fm-hero__scrim {
    background:
      radial-gradient(ellipse 92% 52% at 50% 48%, rgba(4, 10, 28, 0.78) 0%, rgba(4, 10, 28, 0.25) 68%, rgba(4, 10, 28, 0) 100%),
      linear-gradient(180deg, rgba(0, 18, 42, 0.42) 0%, rgba(0, 18, 42, 0) 26%, rgba(247, 247, 247, 0.08) 84%, var(--bg-primary) 100%);
  }

  .fm-landing--dark .fm-hero__scrim {
    background:
      radial-gradient(ellipse 92% 52% at 50% 48%, rgba(8, 10, 18, 0.82) 0%, rgba(8, 10, 18, 0.3) 68%, rgba(8, 10, 18, 0) 100%),
      linear-gradient(180deg, rgba(8, 10, 18, 0.46) 0%, rgba(8, 10, 18, 0) 26%, rgba(18, 19, 19, 0.25) 84%, var(--bg-primary) 100%);
  }

  .fm-hero__title {
    font-size: clamp(2.05rem, 9.8vw, 2.75rem);
  }

  .fm-hero__subtitle {
    margin-top: 18px;
  }

  .fm-hero__actions {
    margin-top: 26px;
    width: 100%;
    flex-direction: column;
    gap: 14px;
  }

  .fm-btn {
    width: 100%;
    max-width: 320px;
  }

  .fm-footer {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 359px) {
  .fm-nav {
    padding: 10px 10px;
  }

  .fm-nav__inner {
    gap: 6px;
  }

  .fm-nav__logo {
    width: 22px;
    height: 22px;
  }

  .fm-nav__wordmark {
    font-size: 0.92rem;
  }

  .fm-nav__actions {
    gap: 4px;
  }

  .fm-nav__theme-btn {
    width: 36px;
    height: 36px;
  }

  .fm-nav__login {
    min-height: 36px;
    font-size: 0.78rem;
    padding: 6px;
  }

  .fm-nav__cta {
    min-height: 36px;
    height: 36px;
    padding: 0 10px;
    font-size: 0.76rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fm-word-inner,
  .fm-hero__subtitle,
  .fm-hero__actions,
  .fm-chip,
  .fm-nav,
  .fm-btn {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
