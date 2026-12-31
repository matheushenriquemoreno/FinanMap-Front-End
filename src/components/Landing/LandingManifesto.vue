<template>
  <section
    id="manifesto"
    ref="secaoRef"
    class="fm-manifesto"
    :class="isDark ? 'fm-manifesto--dark' : 'fm-manifesto--light'"
    aria-labelledby="fm-manifesto-heading"
  >
    <div class="fm-manifesto__container">
      <div class="fm-manifesto__editorial">
        <h2
          id="fm-manifesto-heading"
          ref="headlineRef"
          class="fm-manifesto__headline"
          :aria-label="HEADLINE_TEXT"
        >
          <template v-for="(palavra, indice) in palavras" :key="`${indice}-${palavra}`">
            <span
              class="fm-manifesto__word"
              :style="{ opacity: opacidadePalavra(indice) }"
            >{{ palavra }}</span>{{ indice < palavras.length - 1 ? ' ' : '' }}
          </template>
        </h2>

        <p
          class="fm-manifesto__support"
          :class="{ 'is-visible': pilaresVisiveis }"
        >
          O FinanMap reúne controle mensal, leitura visual de tendências, metas com aportes e acesso
          compartilhado sem planilhas paralelas.
        </p>
      </div>

      <div
        ref="pilaresRef"
        class="fm-pillars"
        :class="{ 'is-visible': pilaresVisiveis }"
      >
        <article
          v-for="(pilar, indice) in pilares"
          :key="pilar.numero"
          class="fm-pillar"
          :style="{ '--pillar-delay': `${indice * 75}ms` }"
        >
          <span class="fm-pillar__icon" aria-hidden="true">
            <q-icon :name="pilar.icone" size="22px" />
          </span>

          <div class="fm-pillar__body">
            <div class="fm-pillar__meta">
              <span class="fm-pillar__num">{{ pilar.numero }}</span>
              <h3 class="fm-pillar__title">{{ pilar.titulo }}</h3>
            </div>
            <p class="fm-pillar__desc">{{ pilar.descricao }}</p>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';

interface PilarItem {
  numero: string;
  icone: string;
  titulo: string;
  descricao: string;
}

defineProps<{
  isDark: boolean;
}>();

const HEADLINE_TEXT =
  'Suas finanças organizadas em um só lugar, com clareza do mês inteiro e liberdade para planejar o futuro.';

const pilares: readonly PilarItem[] = [
  {
    numero: '01',
    icone: 'account_balance_wallet',
    titulo: 'Visão mensal',
    descricao: 'Entradas, saídas, investimentos e restante atualizados a cada lançamento.',
  },
  {
    numero: '02',
    icone: 'insights',
    titulo: 'Leitura visual',
    descricao: 'Saldo total, média mensal, categorias e evolução em gráficos limpos.',
  },
  {
    numero: '03',
    icone: 'flag',
    titulo: 'Planejamento',
    descricao: 'Metas com aportes, lista de compras e lembretes de custos fixos.',
  },
  {
    numero: '04',
    icone: 'group',
    titulo: 'Colaboração',
    descricao: 'Compartilhe sua conta com permissão de edição ou somente leitura.',
  },
];

const secaoRef = ref<HTMLElement | null>(null);
const headlineRef = ref<HTMLElement | null>(null);
const pilaresRef = ref<HTMLElement | null>(null);

const palavras = computed<string[]>(() => HEADLINE_TEXT.split(' '));
const progressoScroll = ref<number>(0);
const pilaresVisiveis = ref<boolean>(false);
const prefersReducedMotion = ref<boolean>(false);

let rafId: number | null = null;
let pilaresObserver: IntersectionObserver | null = null;
let motionQuery: MediaQueryList | null = null;

function clamp(valor: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, valor));
}

function opacidadePalavra(indice: number): string {
  if (prefersReducedMotion.value) {
    return '1';
  }

  const total = palavras.value.length;
  const janela = 0.22;
  const passo = total > 1 ? (1 - janela) / (total - 1) : 0;
  const inicio = indice * passo;
  const local = clamp((progressoScroll.value - inicio) / janela, 0, 1);
  // Curva suave (smoothstep) para transição editorial orgânica
  const suavizado = local * local * (3 - 2 * local);
  const opacidade = 0.18 + suavizado * 0.82;

  return opacidade.toFixed(3);
}

function atualizarProgresso(): void {
  rafId = null;

  if (prefersReducedMotion.value) {
    progressoScroll.value = 1;
    return;
  }

  const alvo = headlineRef.value ?? secaoRef.value;
  if (!alvo) {
    return;
  }

  const rect = alvo.getBoundingClientRect();
  const viewportHeight = window.innerHeight || 1;
  const inicioViewport = viewportHeight * 0.88;
  const fimViewport = viewportHeight * 0.24;
  const distancia = Math.max(1, inicioViewport - fimViewport);

  progressoScroll.value = clamp((inicioViewport - rect.top) / distancia, 0, 1);
}

function agendarAtualizacao(): void {
  if (rafId !== null) {
    return;
  }
  rafId = window.requestAnimationFrame(atualizarProgresso);
}

function onMotionChange(event: MediaQueryListEvent): void {
  prefersReducedMotion.value = event.matches;
  if (event.matches) {
    progressoScroll.value = 1;
    pilaresVisiveis.value = true;
  } else {
    agendarAtualizacao();
  }
}

onMounted(() => {
  if (typeof window === 'undefined') {
    return;
  }

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  prefersReducedMotion.value = motionQuery.matches;

  if (prefersReducedMotion.value) {
    progressoScroll.value = 1;
    pilaresVisiveis.value = true;
  } else {
    atualizarProgresso();
  }

  window.addEventListener('scroll', agendarAtualizacao, { passive: true });
  window.addEventListener('resize', agendarAtualizacao, { passive: true });
  motionQuery.addEventListener('change', onMotionChange);

  if (pilaresRef.value && !prefersReducedMotion.value) {
    pilaresObserver = new IntersectionObserver(
      (entries) => {
        const entrada = entries[0];
        if (entrada && entrada.isIntersecting) {
          pilaresVisiveis.value = true;
          pilaresObserver?.disconnect();
          pilaresObserver = null;
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -6% 0px',
      },
    );
    pilaresObserver.observe(pilaresRef.value);
  }
});

onUnmounted(() => {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  window.removeEventListener('scroll', agendarAtualizacao);
  window.removeEventListener('resize', agendarAtualizacao);
  motionQuery?.removeEventListener('change', onMotionChange);
  pilaresObserver?.disconnect();
  pilaresObserver = null;
});
</script>

<style scoped lang="scss">
.fm-manifesto {
  --fm-m-bg: var(--bg-primary, #f7f7f7);
  --fm-m-card: var(--bg-card, #ffffff);
  --fm-m-ink: #14161a;
  --fm-m-muted: #565d68;
  --fm-m-dim: #5f6672;
  --fm-m-border: rgba(15, 23, 42, 0.085);
  --fm-m-border-hover: rgba(29, 22, 156, 0.28);
  --fm-m-accent: #1d169c;
  --fm-m-icon-bg: linear-gradient(160deg, #ffffff 0%, #f1f3f9 100%);
  --fm-m-icon-border: rgba(15, 23, 42, 0.1);
  --fm-m-icon-shadow: 0 2px 6px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  --fm-m-card-shadow: 0 1px 2px rgba(15, 23, 42, 0.03), 0 8px 24px -16px rgba(15, 23, 42, 0.09);

  position: relative;
  width: 100%;
  background-color: var(--fm-m-bg);
  color: var(--fm-m-ink);
  padding: clamp(72px, 10vw, 136px) clamp(16px, 4vw, 48px);
  overflow-x: clip;
  transition:
    background-color 0.3s ease,
    color 0.3s ease;
}

.fm-manifesto--dark {
  --fm-m-bg: var(--bg-primary, #121313);
  --fm-m-card: var(--bg-card, #1e2021);
  --fm-m-ink: #f3f4f6;
  --fm-m-muted: #a6adb8;
  --fm-m-dim: #949ca9;
  --fm-m-border: rgba(255, 255, 255, 0.08);
  --fm-m-border-hover: rgba(124, 140, 255, 0.38);
  --fm-m-accent: #7c8cff;
  --fm-m-icon-bg: linear-gradient(160deg, #272a2e 0%, #191b1d 100%);
  --fm-m-icon-border: rgba(255, 255, 255, 0.1);
  --fm-m-icon-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  --fm-m-card-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.fm-manifesto__container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.fm-manifesto__editorial {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.fm-manifesto__headline {
  margin: 0;
  max-width: 24ch;
  font-size: clamp(1.85rem, 4.1vw, 3.5rem);
  font-weight: 500;
  line-height: 1.09;
  letter-spacing: -0.038em;
  color: var(--fm-m-ink);
  text-wrap: balance;
}

.fm-manifesto__word {
  display: inline;
  transition: opacity 0.14s linear;
  will-change: opacity;
}

.fm-manifesto__space {
  display: inline;
}

.fm-manifesto__support {
  margin: clamp(20px, 2.5vw, 30px) 0 0;
  max-width: 62ch;
  font-size: clamp(0.98rem, 1.12vw, 1.1rem);
  line-height: 1.62;
  letter-spacing: -0.008em;
  color: var(--fm-m-muted);
  text-wrap: pretty;
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-manifesto__support.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.fm-pillars {
  margin-top: clamp(44px, 5.5vw, 72px);
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.fm-pillar {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  padding: 20px;
  border-radius: 18px;
  border: 1px solid var(--fm-m-border);
  background-color: var(--fm-m-card);
  box-shadow: var(--fm-m-card-shadow);
  opacity: 0;
  transform: translateY(20px);
  transition:
    opacity 0.68s cubic-bezier(0.22, 1, 0.36, 1) var(--pillar-delay, 0ms),
    transform 0.68s cubic-bezier(0.22, 1, 0.36, 1) var(--pillar-delay, 0ms),
    border-color 0.25s ease,
    background-color 0.3s ease;
}

.fm-pillars.is-visible .fm-pillar {
  opacity: 1;
  transform: translateY(0);
}

.fm-pillars.is-visible .fm-pillar:hover {
  border-color: var(--fm-m-border-hover);
  transform: translateY(-3px);
  transition-delay: 0ms;
}

.fm-pillar__icon {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  flex-shrink: 0;
  border-radius: 13px;
  border: 1px solid var(--fm-m-icon-border);
  background: var(--fm-m-icon-bg);
  box-shadow: var(--fm-m-icon-shadow);
  color: var(--fm-m-accent);
  transition:
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.25s ease;
}

.fm-pillar:hover .fm-pillar__icon {
  transform: scale(1.05);
  border-color: var(--fm-m-border-hover);
}

.fm-pillar__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.fm-pillar__meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.fm-pillar__num {
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: var(--fm-m-dim);
}

.fm-pillar__title {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.02em;
  color: var(--fm-m-ink);
}

.fm-pillar__desc {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.52;
  color: var(--fm-m-muted);
  text-wrap: pretty;
}

@media (max-width: 1080px) {
  .fm-pillars {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .fm-manifesto__editorial {
    align-items: flex-start;
    text-align: left;
  }

  .fm-manifesto__headline {
    max-width: 100%;
    font-size: clamp(1.65rem, 6.8vw, 2.2rem);
  }

  .fm-pillars {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .fm-pillar {
    flex-direction: row;
    align-items: flex-start;
    gap: 14px;
    padding: 16px;
  }

  .fm-pillar__icon {
    width: 46px;
    height: 46px;
    border-radius: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fm-manifesto__word {
    opacity: 1 !important;
    transition: none;
    will-change: auto;
  }

  .fm-manifesto__support,
  .fm-pillar {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }

  .fm-pillar:hover .fm-pillar__icon {
    transform: none;
  }
}
</style>
