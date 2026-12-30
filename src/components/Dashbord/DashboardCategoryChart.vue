<template>
  <q-card
    flat
    bordered
    class="category-radial-card"
    :class="$q.dark.isActive ? 'category-radial-card--dark' : 'category-radial-card--light'"
  >
    <q-card-section class="category-radial-card__header">
      <div class="category-radial-card__heading">
        <h2 class="category-radial-card__title">Valores por Categoria</h2>
        <p class="category-radial-card__subtitle">{{ subtituloDinamico }}</p>
      </div>

      <div
        class="segmented-control"
        :class="$q.dark.isActive ? 'segmented-control--dark' : 'segmented-control--light'"
        role="tablist"
        aria-label="Filtrar valores por tipo de categoria"
      >
        <button
          v-for="opcao in categoriasOptions"
          :key="opcao.value"
          type="button"
          role="tab"
          class="segmented-control__item"
          :class="{
            'segmented-control__item--active': tipoCategoriaSelecionada === opcao.value,
          }"
          :aria-selected="tipoCategoriaSelecionada === opcao.value"
          @click="selecionarTipo(opcao.value)"
        >
          {{ opcao.label }}
        </button>
      </div>
    </q-card-section>

    <q-card-section class="category-radial-card__body" :aria-busy="loading">
      <div
        ref="bodyWrapperRef"
        class="category-radial-card__body-wrap"
        :style="estiloCorpoCard"
      >
        <div v-if="loading && !carregouInicialmente" class="category-radial-card__state">
          <q-spinner color="primary" size="2.6em" />
        </div>

        <div
          v-else-if="semDados"
          class="category-radial-card__state category-radial-card__state--empty"
          :class="{ 'category-radial-card__content--loading': loading }"
        >
          <q-icon
            name="donut_large"
            size="44px"
            :color="$q.dark.isActive ? 'grey-7' : 'grey-4'"
          />
          <span class="category-radial-card__empty-text">
            Nenhum dado para o período selecionado
          </span>
        </div>

        <div
          v-else
          class="category-radial-card__content"
          :class="{ 'category-radial-card__content--loading': loading }"
        >
        <div class="radial-layout">
          <!-- Gráfico radial concêntrico (270°, inspiração Q4 goals) -->
          <div class="radial-stage">
            <svg
              class="radial-svg"
              viewBox="0 0 264 256"
              role="img"
              :aria-label="ariaLabelGrafico"
              @mouseleave="limparDestaque"
            >
              <g v-for="anel in aneisComCor" :key="anel.id">
                <path
                  :d="anel.trilhoPath"
                  fill="none"
                  :stroke="corTrilho"
                  stroke-width="8.5"
                  stroke-linecap="round"
                />
                <path
                  v-if="anel.progressoPath"
                  :d="anel.progressoPath"
                  fill="none"
                  :stroke="anel.cor"
                  :stroke-width="itemAtivoId === anel.id ? 10 : 8.5"
                  stroke-linecap="round"
                  class="radial-arc"
                  :class="{
                    'radial-arc--dimmed': itemAtivoId !== null && itemAtivoId !== anel.id,
                  }"
                  tabindex="0"
                  role="button"
                  :aria-label="`${anel.categoria}: ${formatarMoedaBRL(anel.valor)} (${formatarPercentual(anel.percentual)})`"
                  @mouseenter="definirDestaque(anel.id)"
                  @focus="definirDestaque(anel.id)"
                  @blur="limparDestaque"
                  @click="alternarSelecao(anel.id)"
                />
                <text
                  :x="anel.labelX"
                  :y="anel.labelY"
                  text-anchor="end"
                  dominant-baseline="central"
                  class="radial-pct-label"
                  :class="{
                    'radial-pct-label--active': itemAtivoId === anel.id,
                    'radial-pct-label--dimmed': itemAtivoId !== null && itemAtivoId !== anel.id,
                  }"
                >
                  {{ formatarPercentual(anel.percentual) }}
                </text>
              </g>

              <!-- Métrica central -->
              <g class="radial-center" aria-live="polite">
                <text
                  x="138"
                  y="124"
                  text-anchor="middle"
                  dominant-baseline="central"
                  class="radial-center__value"
                  :class="{ 'radial-center__value--compact': textoCentralPrincipal.length > 9 }"
                >
                  {{ textoCentralPrincipal }}
                </text>
                <text
                  x="138"
                  y="144"
                  text-anchor="middle"
                  dominant-baseline="central"
                  class="radial-center__label"
                >
                  {{ textoCentralLegenda }}
                </text>
              </g>
            </svg>
          </div>

          <!-- Lista ranqueada das categorias -->
          <div class="radial-legend" @mouseleave="limparDestaque">
            <button
              v-for="item in itensComCor"
              :key="item.id"
              type="button"
              class="radial-legend__row"
              :class="{
                'radial-legend__row--active': itemAtivoId === item.id,
                'radial-legend__row--dimmed': itemAtivoId !== null && itemAtivoId !== item.id,
              }"
              :aria-pressed="itemFixadoId === item.id"
              @mouseenter="definirDestaque(item.id)"
              @focus="definirDestaque(item.id)"
              @blur="limparDestaque"
              @click="alternarSelecao(item.id)"
            >
              <span
                class="radial-legend__dot"
                :style="{ backgroundColor: item.cor }"
                aria-hidden="true"
              />
              <span class="radial-legend__info">
                <span class="radial-legend__name" :title="item.categoria">
                  {{ item.categoria }}
                  <span v-if="item.isOutras" class="radial-legend__count">
                    ({{ item.quantidadeAgrupada }})
                  </span>
                </span>
                <span class="radial-legend__detail">
                  {{ formatarMoedaBRL(item.valor) }} de {{ formatarMoedaBRL(resumo.total) }}
                </span>
              </span>
              <span class="radial-legend__pct">
                {{ formatarPercentual(item.percentual) }}
              </span>
            </button>
          </div>
        </div>

        <!-- Expansão discreta quando há categorias agrupadas em Outras -->
        <div v-if="resumo.temOutras" class="radial-extra">
          <button
            type="button"
            class="radial-extra__toggle"
            :aria-expanded="mostrarTodas"
            @click="mostrarTodas = !mostrarTodas"
          >
            <span>
              {{
                mostrarTodas
                  ? 'Ocultar demais categorias'
                  : `Ver todas as ${resumo.totalCategorias} categorias`
              }}
            </span>
            <q-icon :name="mostrarTodas ? 'expand_less' : 'expand_more'" size="18px" />
          </button>

          <q-slide-transition>
            <div v-show="mostrarTodas" class="radial-extra__list">
              <div
                v-for="extra in resumo.restantes"
                :key="extra.id"
                class="radial-extra__row"
              >
                <span class="radial-extra__name" :title="extra.categoria">{{ extra.categoria }}</span>
                <span class="radial-extra__value">{{ formatarMoedaBRL(extra.valor) }}</span>
                <span class="radial-extra__pct">{{ formatarPercentual(extra.percentual) }}</span>
              </div>
            </div>
          </q-slide-transition>
        </div>
      </div>

        <div
          v-if="loading && carregouInicialmente"
          class="category-radial-card__overlay"
          :class="
            $q.dark.isActive
              ? 'category-radial-card__overlay--dark'
              : 'category-radial-card__overlay--light'
          "
          role="status"
          aria-label="Carregando categorias"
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
import { TipoCategoriaETransacao } from 'src/Model/Categoria';
import type { CategoriaDashboardModel } from 'src/models/Dashboard';
import { useDashboardStore } from 'src/stores/dashboardStore';
import obterDashboardService from 'src/services/DashboardService';
import {
  MAX_CATEGORIAS_VISIVEIS,
  prepararCategoriasDashboard,
  obterPaletaCategorias,
  formatarMoedaBRL,
  formatarMoedaCompactaBRL,
  formatarPercentual,
  formatarPeriodoCurto,
  calcularAneisRadiais,
} from 'src/helpers/DashboardCategoryHelper.mjs';

const $q = useQuasar();
const store = useDashboardStore();
const service = obterDashboardService();

const loading = ref(false);
const carregouInicialmente = ref(false);
const bodyWrapperRef = ref<HTMLDivElement | null>(null);
const alturaTravada = ref<number | null>(null);
const tipoCategoriaSelecionada = ref<TipoCategoriaETransacao>(TipoCategoriaETransacao.Rendimento);
const tipoCategoriaExibida = ref<TipoCategoriaETransacao>(TipoCategoriaETransacao.Rendimento);
const categoriasBrutas = ref<CategoriaDashboardModel[]>([]);
const itemHoverId = ref<string | null>(null);
const itemFixadoId = ref<string | null>(null);
const mostrarTodas = ref(false);
let sequenciaRequisicao = 0;

const ALTURA_MINIMA_CORPO = 360;

const estiloCorpoCard = computed(() =>
  alturaTravada.value !== null ? { minHeight: `${alturaTravada.value}px` } : undefined,
);

const categoriasOptions = [
  { label: 'Rendimentos', value: TipoCategoriaETransacao.Rendimento },
  { label: 'Despesas', value: TipoCategoriaETransacao.Despesa },
  { label: 'Investimentos', value: TipoCategoriaETransacao.Investimento },
];

const resumo = computed(() =>
  prepararCategoriasDashboard(categoriasBrutas.value, {
    maxVisiveis: MAX_CATEGORIAS_VISIVEIS,
  }),
);

const semDados = computed(() => resumo.value.exibidas.length === 0);

const paleta = computed(() =>
  obterPaletaCategorias(
    tipoCategoriaExibida.value,
    $q.dark.isActive,
    resumo.value.exibidas.length,
  ),
);

const itensComCor = computed(() =>
  resumo.value.exibidas.map((item, indice) => ({
    ...item,
    cor: paleta.value[indice] ?? '#7a7a7a',
  })),
);

const aneisComCor = computed(() => {
  const aneis = calcularAneisRadiais(resumo.value.exibidas, {
    cx: 138,
    cy: 128,
    raioExterno: 102,
    passoRaio: 13.5,
    anguloInicio: -90,
    anguloTotal: 270,
  });

  return aneis.map((anel, indice) => ({
    ...anel,
    cor: paleta.value[indice] ?? '#7a7a7a',
  }));
});

const corTrilho = computed(() =>
  $q.dark.isActive ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.07)',
);

const itemAtivoId = computed(() => itemHoverId.value ?? itemFixadoId.value);

const itemAtivo = computed(
  () => itensComCor.value.find((item) => item.id === itemAtivoId.value) ?? null,
);

const textoCentralPrincipal = computed(() => {
  if (itemAtivo.value) {
    return formatarPercentual(itemAtivo.value.percentual);
  }
  return formatarMoedaCompactaBRL(resumo.value.total);
});

const textoCentralLegenda = computed(() => {
  if (itemAtivo.value) {
    const nome = itemAtivo.value.categoria;
    return nome.length > 13 ? `${nome.slice(0, 12)}…` : nome;
  }
  return 'Total';
});

const periodoTexto = computed(() =>
  formatarPeriodoCurto(
    store.mesInicial,
    store.anoInicial,
    store.mesFinal,
    store.anoFinal,
  ),
);

const subtituloDinamico = computed(() => {
  if (!carregouInicialmente.value || semDados.value) {
    return 'Ranking das maiores categorias no período';
  }
  const qtd = resumo.value.totalCategorias;
  const rotuloQtd = qtd === 1 ? '1 categoria' : `${qtd} categorias`;
  return `${periodoTexto.value} · ${rotuloQtd}`;
});

const ariaLabelGrafico = computed(() => {
  if (semDados.value) return 'Valores por Categoria sem dados no período';
  return `Gráfico radial de valores por categoria totalizando ${formatarMoedaBRL(resumo.value.total)}`;
});

function definirDestaque(id: string) {
  itemHoverId.value = id;
}

function limparDestaque() {
  itemHoverId.value = null;
}

function alternarSelecao(id: string) {
  itemFixadoId.value = itemFixadoId.value === id ? null : id;
}

function selecionarTipo(tipo: TipoCategoriaETransacao) {
  if (tipoCategoriaSelecionada.value === tipo) return;
  tipoCategoriaSelecionada.value = tipo;
  void fetchData();
}

async function fetchData() {
  const requisicaoAtual = ++sequenciaRequisicao;
  const tipoSolicitado = tipoCategoriaSelecionada.value;

  if (carregouInicialmente.value && bodyWrapperRef.value) {
    alturaTravada.value = Math.max(bodyWrapperRef.value.offsetHeight, ALTURA_MINIMA_CORPO);
  }

  loading.value = true;
  try {
    const resultado = await service.obterCategorias(
      store.dataInicial,
      store.dataFinal,
      tipoSolicitado,
    );
    if (requisicaoAtual !== sequenciaRequisicao) return;
    categoriasBrutas.value = Array.isArray(resultado) ? resultado : [];
    tipoCategoriaExibida.value = tipoSolicitado;
    itemHoverId.value = null;
    itemFixadoId.value = null;
    mostrarTodas.value = false;
  } catch {
    // Erro já tratado pelo handleErrorAxios no service
  } finally {
    if (requisicaoAtual === sequenciaRequisicao) {
      loading.value = false;
      carregouInicialmente.value = true;
      alturaTravada.value = null;
    }
  }
}

watch(
  () => [store.dataInicial, store.dataFinal],
  () => {
    void fetchData();
  },
  { immediate: true },
);
</script>

<style scoped>
.category-radial-card {
  border-radius: 18px !important;
  background-color: var(--bg-card);
  border-color: var(--border-color);
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  container-type: inline-size;
  container-name: radial-card;
  transition: box-shadow 200ms ease, border-color 200ms ease;
}

.category-radial-card--light {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.07) !important;
}

.category-radial-card--dark {
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4) !important;
}

.category-radial-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
  padding: 20px 22px 12px;
}

.category-radial-card__heading {
  min-width: 0;
  flex: 1 1 200px;
}

.category-radial-card__title {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--text-primary);
}

.category-radial-card__subtitle {
  margin: 4px 0 0;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--text-secondary);
}

/* Controle segmentado estilo pill (inspirado em Oct | Nov) */
.segmented-control {
  display: inline-grid;
  grid-template-columns: repeat(3, minmax(0, auto));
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
  padding: 8px 12px;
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

.category-radial-card__body {
  padding: 8px 22px 22px;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.category-radial-card__body-wrap {
  position: relative;
  width: 100%;
  min-height: 360px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.category-radial-card__state {
  min-height: 360px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 180ms ease;
}

.category-radial-card__state--empty {
  flex-direction: column;
  gap: 10px;
  text-align: center;
}

.category-radial-card__empty-text {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.category-radial-card__content {
  display: flex;
  flex-direction: column;
  gap: 14px;
  transition: opacity 180ms ease;
}

.category-radial-card__content--loading {
  opacity: 0.32;
  pointer-events: none;
  user-select: none;
}

.category-radial-card__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 2;
  backdrop-filter: blur(1.5px);
}

.category-radial-card__overlay--light {
  background-color: rgba(255, 255, 255, 0.45);
}

.category-radial-card__overlay--dark {
  background-color: rgba(30, 32, 33, 0.45);
}

.radial-layout {
  display: grid;
  grid-template-columns: minmax(210px, 248px) minmax(0, 1fr);
  align-items: center;
  gap: 20px;
}

.radial-stage {
  display: flex;
  align-items: center;
  justify-content: center;
}

.radial-svg {
  width: 100%;
  max-width: 248px;
  height: auto;
  overflow: visible;
}

.radial-arc {
  cursor: pointer;
  outline: none;
  transition: opacity 180ms ease, stroke-width 180ms ease;
}

.radial-arc--dimmed {
  opacity: 0.28;
}

.radial-pct-label {
  font-size: 11px;
  font-weight: 500;
  fill: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  transition: opacity 180ms ease, fill 180ms ease;
}

.radial-pct-label--active {
  fill: var(--text-primary);
  font-weight: 700;
}

.radial-pct-label--dimmed {
  opacity: 0.35;
}

.radial-center__value {
  font-size: 18px;
  font-weight: 700;
  fill: var(--text-primary);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.radial-center__value--compact {
  font-size: 14.5px;
}

.radial-center__label {
  font-size: 11.5px;
  font-weight: 500;
  fill: var(--text-secondary);
}

.radial-legend {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.radial-legend__row {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  width: 100%;
  text-align: left;
  display: grid;
  grid-template-columns: 10px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 160ms ease, opacity 160ms ease, border-color 160ms ease;
}

.category-radial-card--light .radial-legend__row:hover,
.category-radial-card--light .radial-legend__row--active {
  background-color: rgba(0, 0, 0, 0.035);
  border-color: rgba(0, 0, 0, 0.06);
}

.category-radial-card--dark .radial-legend__row:hover,
.category-radial-card--dark .radial-legend__row--active {
  background-color: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.08);
}

.radial-legend__row:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 1px;
}

.radial-legend__row--dimmed {
  opacity: 0.48;
}

.radial-legend__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.radial-legend__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}

.radial-legend__name {
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.radial-legend__count {
  font-weight: 500;
  color: var(--text-secondary);
}

.radial-legend__detail {
  font-size: 0.78rem;
  line-height: 1.3;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.radial-legend__pct {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Expansão das demais categorias */
.radial-extra {
  border-top: 1px solid var(--border-color);
  padding-top: 10px;
}

.radial-extra__toggle {
  appearance: none;
  border: none;
  background: transparent;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 10px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  transition: color 160ms ease, background-color 160ms ease;
}

.radial-extra__toggle:hover {
  color: var(--text-primary);
}

.radial-extra__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
}

.radial-extra__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 46px;
  align-items: center;
  gap: 10px;
  padding: 5px 10px;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.radial-extra__name {
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.radial-extra__value {
  color: var(--text-primary);
  font-weight: 500;
  white-space: nowrap;
}

.radial-extra__pct {
  color: var(--text-secondary);
  text-align: right;
  white-space: nowrap;
}

@container radial-card (max-width: 500px) {
  .radial-layout {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .radial-svg {
    max-width: 224px;
  }
}

@container radial-card (max-width: 460px) {
  .segmented-control {
    width: 100%;
    grid-template-columns: repeat(3, 1fr);
  }

  .segmented-control__item {
    padding: 9px 6px;
    font-size: 0.78rem;
    text-align: center;
  }
}

@media (max-width: 640px) {
  .category-radial-card__header {
    padding: 16px 16px 10px;
  }

  .category-radial-card__body {
    padding: 6px 16px 18px;
  }

  .segmented-control {
    width: 100%;
    grid-template-columns: repeat(3, 1fr);
  }

  .segmented-control__item {
    padding: 9px 6px;
    font-size: 0.78rem;
    text-align: center;
  }

  .radial-layout {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .radial-svg {
    max-width: 224px;
  }

  .radial-legend__row {
    padding: 9px 8px;
    gap: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .category-radial-card,
  .category-radial-card__state,
  .category-radial-card__content,
  .segmented-control__item,
  .radial-arc,
  .radial-pct-label,
  .radial-legend__row,
  .radial-extra__toggle {
    transition: none;
  }
}
</style>
