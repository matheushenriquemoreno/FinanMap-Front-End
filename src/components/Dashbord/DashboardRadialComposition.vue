<template>
  <q-card
    flat
    bordered
    class="resumo-card"
    :class="$q.dark.isActive ? 'resumo-card--dark' : 'resumo-card--light'"
  >
    <q-card-section class="resumo-card__header">
      <div class="resumo-card__heading">
        <h2 class="resumo-card__title">Resumo Financeiro</h2>
        <p class="resumo-card__subtitle" aria-live="polite">{{ subtituloDinamico }}</p>
      </div>

      <div
        v-if="exibirToggleMedia"
        class="segmented-control"
        :class="$q.dark.isActive ? 'segmented-control--dark' : 'segmented-control--light'"
        role="tablist"
        aria-label="Alternar visualização entre total e média mensal"
      >
        <button
          v-for="opcao in modosOpcoes"
          :key="opcao.value"
          type="button"
          role="tab"
          class="segmented-control__item"
          :class="{
            'segmented-control__item--active': modoEfetivo === opcao.value,
          }"
          :aria-selected="modoEfetivo === opcao.value"
          @click="selecionarModo(opcao.value)"
        >
          {{ opcao.label }}
        </button>
      </div>
    </q-card-section>

    <q-card-section class="resumo-card__body" :aria-busy="loading">
      <div
        ref="bodyWrapperRef"
        class="resumo-card__body-wrap"
        :style="estiloCorpoCard"
      >
        <div v-if="loading && !carregouInicialmente" class="resumo-card__state">
          <q-spinner color="primary" size="2.4em" />
        </div>

        <div
          v-else-if="resumoCalculado.semMovimentacao"
          class="resumo-card__state resumo-card__state--empty"
          :class="{ 'resumo-card__content--loading': loading }"
        >
          <q-icon
            name="bar_chart"
            size="44px"
            :color="$q.dark.isActive ? 'grey-7' : 'grey-4'"
          />
          <span class="resumo-card__empty-text">
            Nenhuma movimentação no período selecionado
          </span>
        </div>

        <div
          v-else
          class="resumo-card__content"
          :class="{ 'resumo-card__content--loading': loading }"
        >
          <div class="resumo-bars">
            <div v-for="item in itensExibicao" :key="item.id" class="resumo-row">
              <div class="resumo-row__top">
                <span class="resumo-row__label-wrap">
                  <span
                    class="resumo-row__dot"
                    :style="{ backgroundColor: item.cor }"
                    aria-hidden="true"
                  />
                  <span class="resumo-row__label">{{ item.label }}</span>
                </span>

                <span class="resumo-row__value">
                  {{ formatarMoedaBRL(item.exibido) }}
                  <span v-if="modoEfetivo === 'media'" class="resumo-row__suffix">/mês</span>
                </span>
              </div>

              <div
                class="resumo-row__track"
                :class="$q.dark.isActive ? 'resumo-row__track--dark' : 'resumo-row__track--light'"
                role="progressbar"
                :aria-label="`${item.label}: ${formatarMoedaBRL(item.exibido)}${modoEfetivo === 'media' ? ' por mês' : ''}`"
                aria-valuemin="0"
                :aria-valuemax="valorMaximoBarra"
                :aria-valuenow="item.exibido"
              >
                <div
                  class="resumo-row__fill"
                  :class="{ 'resumo-row__fill--nonzero': item.percentualBarra > 0 }"
                  :style="{
                    width: `${item.percentualBarra}%`,
                    backgroundColor: item.cor,
                  }"
                />
              </div>

              <div v-if="item.complementar !== null" class="resumo-row__meta">
                {{ textoComplementar(item.complementar) }}
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="loading && carregouInicialmente"
          class="resumo-card__overlay"
          :class="
            $q.dark.isActive
              ? 'resumo-card__overlay--dark'
              : 'resumo-card__overlay--light'
          "
          role="status"
          aria-label="Carregando resumo financeiro"
        >
          <q-spinner color="primary" size="2.2em" />
        </div>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useDashboardStore, type ModoResumoDashboard } from 'src/stores/dashboardStore';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { formatarMoedaBRL } from 'src/helpers/DashboardCategoryHelper.mjs';
import {
  contarMesesPeriodo,
  normalizarModoResumo,
  calcularResumoFinanceiro,
  formatarSubtituloResumo,
} from 'src/helpers/DashboardResumoHelper.mjs';

const $q = useQuasar();
const store = useDashboardStore();
const compartilhamentoStore = useCompartilhamentoStore();

const bodyWrapperRef = ref<HTMLDivElement | null>(null);
const alturaTravada = ref<number | null>(null);
const ALTURA_MINIMA_CORPO = 236;

const modosOpcoes: Array<{ label: string; value: ModoResumoDashboard }> = [
  { label: 'Total', value: 'total' },
  { label: 'Média', value: 'media' },
];

const CORES_SERIES = {
  light: {
    rendimento: '#21ba45',
    despesa: '#c10015',
    investimento: '#31ccec',
  },
  dark: {
    rendimento: '#21ba45',
    despesa: '#e53935',
    investimento: '#31ccec',
  },
} as const;

const loading = computed(() => store.resumoLoading);
const carregouInicialmente = computed(() => store.resumoCarregouInicialmente);
const periodoExibido = computed(() => store.resumoPeriodoExibido);

const quantidadeMesesExibida = computed(() =>
  contarMesesPeriodo(
    periodoExibido.value.mesInicial,
    periodoExibido.value.anoInicial,
    periodoExibido.value.mesFinal,
    periodoExibido.value.anoFinal,
  ),
);

const exibirToggleMedia = computed(() => quantidadeMesesExibida.value > 1);

const modoEfetivo = computed<ModoResumoDashboard>(() =>
  normalizarModoResumo(store.modoResumo, quantidadeMesesExibida.value),
);

const resumoCalculado = computed(() =>
  calcularResumoFinanceiro(
    {
      rendimento: store.resumo?.rendimento.total ?? 0,
      despesa: store.resumo?.despesa.total ?? 0,
      investimento: store.resumo?.investimento.total ?? 0,
    },
    {
      modo: modoEfetivo.value,
      quantidadeMeses: quantidadeMesesExibida.value,
    },
  ),
);

const itensExibicao = computed(() => {
  const paleta = $q.dark.isActive ? CORES_SERIES.dark : CORES_SERIES.light;
  return resumoCalculado.value.itens.map((item) => ({
    ...item,
    cor: paleta[item.id as keyof typeof paleta] ?? '#7a7a7a',
  }));
});

const valorMaximoBarra = computed(() =>
  Math.max(...itensExibicao.value.map((item) => item.exibido), 0),
);

const subtituloDinamico = computed(() =>
  formatarSubtituloResumo({
    modo: modoEfetivo.value,
    mesInicial: periodoExibido.value.mesInicial,
    anoInicial: periodoExibido.value.anoInicial,
    mesFinal: periodoExibido.value.mesFinal,
    anoFinal: periodoExibido.value.anoFinal,
    quantidadeMeses: quantidadeMesesExibida.value,
  }),
);

const estiloCorpoCard = computed(() =>
  alturaTravada.value !== null ? { minHeight: `${alturaTravada.value}px` } : undefined,
);

function textoComplementar(valor: number) {
  if (modoEfetivo.value === 'media') {
    return `Total no período: ${formatarMoedaBRL(valor)}`;
  }
  return `Média mensal: ${formatarMoedaBRL(valor)}`;
}

function selecionarModo(modo: ModoResumoDashboard) {
  store.setModoResumo(modo);
}

watch(loading, (emCarregamento, estavaEmCarregamento) => {
  if (emCarregamento && carregouInicialmente.value && bodyWrapperRef.value) {
    alturaTravada.value = Math.max(bodyWrapperRef.value.offsetHeight, ALTURA_MINIMA_CORPO);
    return;
  }
  if (!emCarregamento && estavaEmCarregamento) {
    alturaTravada.value = null;
  }
});

watch(
  () => [
    store.dataInicial,
    store.dataFinal,
    compartilhamentoStore.contextoAtivo?.proprietarioId ?? '',
  ],
  () => {
    void store.carregarResumo();
  },
  { immediate: true },
);
</script>

<style scoped>
.resumo-card {
  border-radius: 18px !important;
  background-color: var(--bg-card);
  border-color: var(--border-color);
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  container-type: inline-size;
  container-name: resumo-card;
  transition: box-shadow 200ms ease, border-color 200ms ease;
}

.resumo-card--light {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.07) !important;
}

.resumo-card--dark {
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4) !important;
}

.resumo-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
  padding: 20px 22px 12px;
}

.resumo-card__heading {
  min-width: 0;
  flex: 1 1 180px;
}

.resumo-card__title {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--text-primary);
}

.resumo-card__subtitle {
  margin: 4px 0 0;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--text-secondary);
}

/* Controle segmentado estilo pill */
.segmented-control {
  display: inline-grid;
  grid-template-columns: repeat(2, minmax(0, auto));
  align-items: center;
  padding: 3px;
  border-radius: 999px;
  gap: 2px;
  flex-shrink: 0;
}

.segmented-control--light {
  background-color: var(--despesa-filtro-track-bg);
  border: 1px solid var(--despesa-filtro-track-border);
}

.segmented-control--dark {
  background-color: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.segmented-control__item {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1;
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 180ms ease, color 180ms ease, box-shadow 180ms ease;
}

.segmented-control__item:hover {
  color: var(--text-primary);
}

.segmented-control__item:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 1px;
}

.segmented-control--light .segmented-control__item--active {
  background-color: rgba(63, 81, 181, 0.1);
  color: var(--q-primary);
  box-shadow: inset 0 0 0 1px rgba(63, 81, 181, 0.28);
}

.segmented-control--dark .segmented-control__item--active {
  background-color: rgba(120, 136, 255, 0.16);
  color: #aeb9ff;
  box-shadow: inset 0 0 0 1px rgba(151, 163, 255, 0.36);
}

.resumo-card__body {
  padding: 8px 22px 22px;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.resumo-card__body-wrap {
  position: relative;
  width: 100%;
  min-height: 236px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.resumo-card__state {
  min-height: 236px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 180ms ease;
}

.resumo-card__state--empty {
  flex-direction: column;
  gap: 10px;
  text-align: center;
}

.resumo-card__empty-text {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.resumo-card__content {
  width: 100%;
  transition: opacity 180ms ease;
}

.resumo-card__content--loading {
  opacity: 0.32;
  pointer-events: none;
  user-select: none;
}

.resumo-card__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 2;
  backdrop-filter: blur(1.5px);
}

.resumo-card__overlay--light {
  background-color: rgba(255, 255, 255, 0.45);
}

.resumo-card__overlay--dark {
  background-color: rgba(30, 32, 33, 0.45);
}

.resumo-bars {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.resumo-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.resumo-row__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 10px;
}

.resumo-row__label-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.resumo-row__dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}

.resumo-row__label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.resumo-row__value {
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.resumo-row__suffix {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-left: 2px;
}

.resumo-row__track {
  width: 100%;
  height: 14px;
  border-radius: 999px;
  overflow: hidden;
}

.resumo-row__track--light {
  background-color: rgba(0, 0, 0, 0.06);
}

.resumo-row__track--dark {
  background-color: rgba(255, 255, 255, 0.08);
}

.resumo-row__fill {
  height: 100%;
  border-radius: 999px;
  transition: width 320ms ease;
}

.resumo-row__fill--nonzero {
  min-width: 6px;
}

.resumo-row__meta {
  font-size: 0.75rem;
  line-height: 1.3;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

@container resumo-card (max-width: 440px) {
  .segmented-control {
    width: 100%;
    grid-template-columns: repeat(2, 1fr);
  }

  .segmented-control__item {
    padding: 9px 10px;
    text-align: center;
  }
}

@media (max-width: 640px) {
  .resumo-card__header {
    padding: 16px 16px 10px;
  }

  .resumo-card__body {
    padding: 6px 16px 18px;
  }

  .segmented-control {
    width: 100%;
    grid-template-columns: repeat(2, 1fr);
  }

  .segmented-control__item {
    padding: 9px 10px;
    text-align: center;
  }

  .resumo-row__value {
    font-size: 0.875rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .resumo-card,
  .resumo-card__state,
  .resumo-card__content,
  .segmented-control__item,
  .resumo-row__fill {
    transition: none;
  }
}
</style>
