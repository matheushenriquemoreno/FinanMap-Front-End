<template>
  <q-card
    flat
    bordered
    class="trend-card"
    :class="$q.dark.isActive ? 'trend-card--dark' : 'trend-card--light'"
  >
    <q-card-section class="trend-card__header">
      <div class="trend-card__heading">
        <h2 class="trend-card__title">Evolução Financeira</h2>
        <p class="trend-card__subtitle" aria-live="polite">{{ subtituloDinamico }}</p>
      </div>

      <div
        class="segmented-control"
        :class="$q.dark.isActive ? 'segmented-control--dark' : 'segmented-control--light'"
        role="tablist"
        aria-label="Alternar visualização entre gráfico de linhas e barras"
      >
        <button
          v-for="opcao in visoesOpcoes"
          :key="opcao.value"
          type="button"
          role="tab"
          class="segmented-control__item"
          :class="{
            'segmented-control__item--active': modoVisualizacao === opcao.value,
          }"
          :aria-selected="modoVisualizacao === opcao.value"
          @click="modoVisualizacao = opcao.value"
        >
          {{ opcao.label }}
        </button>
      </div>
    </q-card-section>

    <q-card-section class="trend-card__legend-section">
      <div class="trend-legend" aria-label="Legenda das séries">
        <span
          v-for="item in legendItems"
          :key="item.label"
          class="trend-legend__chip"
          :style="{ background: item.bg, color: item.color }"
        >
          <span
            class="trend-legend__dot"
            :style="{ backgroundColor: item.color }"
            aria-hidden="true"
          />
          {{ item.label }}
        </span>
      </div>
    </q-card-section>

    <q-card-section class="trend-card__body" :aria-busy="loading">
      <div
        ref="bodyWrapperRef"
        class="trend-card__body-wrap"
        :style="estiloCorpoCard"
      >
        <div v-if="loading && !carregouInicialmente" class="trend-card__state">
          <q-spinner color="primary" size="2.6em" />
        </div>

        <div
          v-else-if="!loading && carregouInicialmente && semDados"
          class="trend-card__state trend-card__state--empty"
        >
          <q-icon
            name="show_chart"
            size="44px"
            :color="$q.dark.isActive ? 'grey-7' : 'grey-4'"
          />
          <span class="trend-card__empty-text">
            Nenhuma movimentação no período selecionado
          </span>
        </div>

        <div
          v-else
          class="trend-card__content"
          :class="{ 'trend-card__content--loading': loading }"
        >
          <apexchart
            :key="modoVisualizacao"
            :type="modoVisualizacao === 'linhas' ? 'area' : 'bar'"
            height="380"
            :options="chartOptions"
            :series="series"
          />
        </div>

        <div
          v-if="loading && carregouInicialmente"
          class="trend-card__overlay"
          :class="
            $q.dark.isActive
              ? 'trend-card__overlay--dark'
              : 'trend-card__overlay--light'
          "
          role="status"
          aria-label="Carregando evolução financeira"
        >
          <q-spinner color="primary" size="2.4em" />
        </div>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useQuasar } from 'quasar';
import type { ApexOptions } from 'apexcharts';
import { useDashboardStore } from 'src/stores/dashboardStore';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import obterDashboardService from 'src/services/DashboardService';
import { formatarMoedaBRL } from 'src/helpers/DashboardCategoryHelper.mjs';
import { escapeHtml } from 'src/helpers/SanitizeUtils';

type ModoVisualizacaoEvolucao = 'linhas' | 'barras';

const $q = useQuasar();
const store = useDashboardStore();
const compartilhamentoStore = useCompartilhamentoStore();
const service = obterDashboardService();

const loading = ref(false);
const carregouInicialmente = ref(false);
const bodyWrapperRef = ref<HTMLDivElement | null>(null);
const alturaTravada = ref<number | null>(null);
const ALTURA_MINIMA_CORPO = 380;
let sequenciaRequisicao = 0;

const modoVisualizacao = ref<ModoVisualizacaoEvolucao>('linhas');
const visoesOpcoes: Array<{ label: string; value: ModoVisualizacaoEvolucao }> = [
  { label: 'Linhas', value: 'linhas' },
  { label: 'Barras', value: 'barras' },
];

const series = ref<Array<{ name: string; data: number[] }>>([]);
const categories = ref<string[]>([]);

const paletaCores = computed(() => {
  const corDespesa = $q.dark.isActive ? '#e53935' : '#c10015';
  return ['#21ba45', corDespesa, '#31ccec'];
});

const legendItems = computed(() => {
  const [corRendimento, corDespesa, corInvestimento] = paletaCores.value;
  return [
    {
      label: 'Rendimentos',
      color: corRendimento,
      bg: 'rgba(33, 186, 69, 0.14)',
    },
    {
      label: 'Despesas',
      color: corDespesa,
      bg: $q.dark.isActive ? 'rgba(229, 57, 53, 0.16)' : 'rgba(193, 0, 21, 0.12)',
    },
    {
      label: 'Investimentos',
      color: corInvestimento,
      bg: 'rgba(49, 204, 236, 0.14)',
    },
  ];
});

const subtituloDinamico = computed(() =>
  modoVisualizacao.value === 'linhas'
    ? 'Comparativo de rendimentos, despesas e investimentos ao longo do período'
    : 'Rendimentos, despesas e investimentos agrupados por período',
);

const semDados = computed(
  () =>
    categories.value.length === 0 ||
    series.value.every((s) => s.data.every((valor) => !valor)),
);

const estiloCorpoCard = computed(() =>
  alturaTravada.value !== null ? { minHeight: `${alturaTravada.value}px` } : undefined,
);

function criarTooltipCustom(cores: string[]) {
  const dark = $q.dark.isActive;
  const classeTema = dark ? 'trend-tooltip--dark' : 'trend-tooltip--light';
  return ({ series: s, dataPointIndex, w }: any) => {
    const labels = ['Rendimentos', 'Despesas', 'Investimentos'];
    const xLabel = escapeHtml(w.globals.categoryLabels[dataPointIndex] || '');
    let html = `<div class="trend-tooltip ${classeTema}">
      <div class="trend-tooltip__header">${xLabel}</div>`;
    s.forEach((serie: number[], i: number) => {
      const val = serie[dataPointIndex] ?? 0;
      const seriesName = escapeHtml(w.globals.seriesNames?.[i] ?? labels[i] ?? '');
      html += `<div class="trend-tooltip__row">
        <span class="trend-tooltip__dot" style="background:${cores[i]};"></span>
        <span class="trend-tooltip__label">${seriesName}</span>
        <span class="trend-tooltip__val">${formatarMoedaBRL(val)}</span>
      </div>`;
    });
    const total = s.reduce(
      (acc: number, serie: number[]) => acc + (serie[dataPointIndex] || 0),
      0,
    );
    html += `<div class="trend-tooltip__total">
      <span>Total</span>
      <span>${formatarMoedaBRL(total)}</span>
    </div></div>`;
    return html;
  };
}

const chartOptions = computed<ApexOptions>(() => {
  const cores = paletaCores.value;
  const dark = $q.dark.isActive;
  const baseOptions: ApexOptions = {
    theme: { mode: dark ? 'dark' : 'light' },
    colors: cores,
    xaxis: {
      categories: categories.value,
      position: 'bottom',
      labels: {
        style: {
          colors: dark ? '#aaa' : '#666',
          fontSize: '12px',
        },
      },
      axisBorder: { color: dark ? '#333' : '#e0e0e0' },
      axisTicks: { color: dark ? '#333' : '#e0e0e0' },
    },
    yaxis: {
      labels: {
        formatter: (val: number) => formatarValorCurto(val),
        style: {
          colors: dark ? '#aaa' : '#666',
          fontSize: '11px',
        },
      },
    },
    grid: {
      borderColor: dark ? '#2a2a2a' : '#f0f0f0',
      strokeDashArray: 4,
      padding: { top: 0, right: 10, bottom: 0, left: 10 },
    },
    legend: { show: false },
    tooltip: {
      theme: dark ? 'dark' : 'light',
      shared: true,
      intersect: false,
      custom: criarTooltipCustom(cores),
    },
  };

  if (modoVisualizacao.value === 'barras') {
    return {
      ...baseOptions,
      chart: {
        type: 'bar',
        stacked: true,
        toolbar: {
          show: true,
          tools: {
            download: true,
            selection: false,
            zoom: true,
            zoomin: true,
            zoomout: true,
            pan: true,
            reset: true,
          },
        },
        background: 'transparent',
        foreColor: dark ? '#ccc' : '#444',
        animations: {
          enabled: true,
          easing: 'easeinout',
          speed: 700,
          animateGradually: { enabled: true, delay: 100 },
          dynamicAnimation: { enabled: true, speed: 500 },
        },
      },
      stroke: {
        width: 1,
        colors: [dark ? '#1a1a1a' : '#fff'],
      },
      dataLabels: {
        enabled: true,
        formatter: (val: number) => formatarValorCurtoSemZero(val),
        style: {
          fontSize: '10px',
          fontWeight: 600,
          colors: ['#fff'],
        },
      },
      plotOptions: {
        bar: {
          borderRadius: 4,
          horizontal: false,
          columnWidth: '55%',
        },
      },
      responsive: [
        {
          breakpoint: 768,
          options: {
            plotOptions: { bar: { horizontal: true } },
            xaxis: { labels: { show: false } },
            yaxis: { labels: { show: true } },
          },
        },
      ],
    };
  }

  return {
    ...baseOptions,
    chart: {
      type: 'area',
      toolbar: { show: false },
      zoom: { enabled: false },
      background: 'transparent',
      foreColor: dark ? '#ccc' : '#444',
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 750,
        animateGradually: { enabled: true, delay: 120 },
        dynamicAnimation: { enabled: true, speed: 500 },
      },
    },
    stroke: {
      curve: 'smooth',
      width: 2.5,
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: dark ? 0.35 : 0.25,
        opacityTo: 0.02,
        stops: [0, 95, 100],
      },
    },
    markers: {
      size: 4,
      strokeWidth: 2,
      fillOpacity: 1,
      hover: { size: 7 },
    },
    dataLabels: { enabled: false },
  };
});

function formatarValorCurto(valor: number) {
  if (Math.abs(valor) >= 1000000) return 'R$' + (valor / 1000000).toFixed(1) + 'M';
  if (Math.abs(valor) >= 1000) return 'R$' + (valor / 1000).toFixed(0) + 'k';
  return 'R$' + valor.toFixed(0);
}

function formatarValorCurtoSemZero(valor: number) {
  if (valor === 0) return '';
  return formatarValorCurto(valor);
}

async function fetchData() {
  const requisicaoId = ++sequenciaRequisicao;
  if (carregouInicialmente.value && bodyWrapperRef.value) {
    alturaTravada.value = Math.max(bodyWrapperRef.value.offsetHeight, ALTURA_MINIMA_CORPO);
  }
  loading.value = true;
  try {
    const resultado = await service.obterEvolucao(store.dataInicial, store.dataFinal);
    if (requisicaoId !== sequenciaRequisicao) return;
    categories.value = resultado.map((item) => item.label);
    series.value = [
      { name: 'Rendimentos', data: resultado.map((item) => item.rendimento) },
      { name: 'Despesas', data: resultado.map((item) => item.despesa) },
      { name: 'Investimentos', data: resultado.map((item) => item.investimento) },
    ];
    carregouInicialmente.value = true;
  } catch {
    // Erro já tratado pelo handleErrorAxios
  } finally {
    if (requisicaoId === sequenciaRequisicao) {
      loading.value = false;
      alturaTravada.value = null;
    }
  }
}

watch(
  () => [
    store.dataInicial,
    store.dataFinal,
    compartilhamentoStore.contextoAtivo?.proprietarioId ?? '',
  ],
  () => {
    void fetchData();
  },
  { immediate: true },
);
</script>

<style>
/* Tooltip customizado — sem scoped para targeting global do ApexCharts */
.trend-tooltip {
  border-radius: 10px;
  padding: 10px 14px;
  min-width: 215px;
  font-variant-numeric: tabular-nums;
}

.trend-tooltip--dark {
  background: #1a1d24;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  color: #fff;
}

.trend-tooltip--light {
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
  color: #1f2937;
}

.trend-tooltip__header {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 8px;
}

.trend-tooltip--dark .trend-tooltip__header {
  color: #aaa;
}

.trend-tooltip--light .trend-tooltip__header {
  color: #6b7280;
}

.trend-tooltip__row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 5px;
}

.trend-tooltip__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.trend-tooltip__label {
  font-size: 12px;
  flex: 1;
}

.trend-tooltip--dark .trend-tooltip__label {
  color: #ccc;
}

.trend-tooltip--light .trend-tooltip__label {
  color: #4b5563;
}

.trend-tooltip__val {
  font-size: 12px;
  font-weight: 600;
}

.trend-tooltip__total {
  margin-top: 8px;
  padding-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  font-weight: 700;
}

.trend-tooltip--dark .trend-tooltip__total {
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.trend-tooltip--light .trend-tooltip__total {
  border-top: 1px solid rgba(0, 0, 0, 0.1);
}
</style>

<style scoped>
.trend-card {
  border-radius: 18px !important;
  background-color: var(--bg-card);
  border-color: var(--border-color);
  overflow: hidden;
  container-type: inline-size;
  container-name: trend-card;
  transition: box-shadow 200ms ease, border-color 200ms ease;
}

.trend-card--light {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.07) !important;
}

.trend-card--dark {
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4) !important;
}

.trend-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
  padding: 20px 22px 10px;
}

.trend-card__heading {
  min-width: 0;
  flex: 1 1 200px;
}

.trend-card__title {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--text-primary);
}

.trend-card__subtitle {
  margin: 4px 0 0;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--text-secondary);
}

/* Controle segmentado estilo pill (padrão do dashboard) */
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

.trend-card__legend-section {
  padding: 0 22px 6px;
}

.trend-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.trend-legend__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.2;
}

.trend-legend__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.trend-card__body {
  padding: 6px 18px 18px;
}

.trend-card__body-wrap {
  position: relative;
  min-height: 380px;
}

.trend-card__state {
  min-height: 380px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.trend-card__state--empty {
  flex-direction: column;
  gap: 10px;
  text-align: center;
}

.trend-card__empty-text {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.trend-card__content {
  transition: opacity 180ms ease;
}

.trend-card__content--loading {
  opacity: 0.32;
  pointer-events: none;
  user-select: none;
}

.trend-card__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 2;
  backdrop-filter: blur(1.5px);
}

.trend-card__overlay--light {
  background-color: rgba(255, 255, 255, 0.45);
}

.trend-card__overlay--dark {
  background-color: rgba(30, 32, 33, 0.45);
}

@container trend-card (max-width: 440px) {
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
  .trend-card__header {
    padding: 16px 16px 10px;
  }

  .trend-card__legend-section {
    padding: 0 16px 6px;
  }

  .trend-card__body {
    padding: 6px 10px 14px;
  }

  .segmented-control {
    width: 100%;
    grid-template-columns: repeat(2, 1fr);
  }

  .segmented-control__item {
    padding: 9px 10px;
    text-align: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .trend-card,
  .trend-card__content,
  .segmented-control__item {
    transition: none;
  }
}
</style>
