<template>
  <q-card
    flat
    bordered
    class="category-donut-card"
    :class="$q.dark.isActive ? 'category-donut-card--dark' : 'category-donut-card--light'"
  >
    <q-card-section class="category-donut-card__header">
      <div class="category-donut-card__heading">
        <h2 class="category-donut-card__title">Distribuição de Categorias</h2>
        <p class="category-donut-card__subtitle">{{ subtituloDinamico }}</p>
      </div>

      <div
        class="segmented-control"
        :class="$q.dark.isActive ? 'segmented-control--dark' : 'segmented-control--light'"
        role="tablist"
        aria-label="Filtrar distribuição por tipo de categoria"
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

    <q-card-section class="category-donut-card__body" :aria-busy="loading">
      <div
        ref="bodyWrapperRef"
        class="category-donut-card__body-wrap"
        :style="estiloCorpoCard"
      >
        <div v-if="loading && !carregouInicialmente" class="category-donut-card__state">
          <q-spinner color="primary" size="2.6em" />
        </div>

        <div
          v-else-if="semDados"
          class="category-donut-card__state category-donut-card__state--empty"
          :class="{ 'category-donut-card__content--loading': loading }"
        >
          <q-icon
            name="donut_large"
            size="44px"
            :color="$q.dark.isActive ? 'grey-7' : 'grey-4'"
          />
          <span class="category-donut-card__empty-text">
            Nenhum dado para o período selecionado
          </span>
        </div>

        <div
          v-else
          class="category-donut-card__content"
          :class="{ 'category-donut-card__content--loading': loading }"
        >
        <!-- Gráfico Donut centralizado (inspiração Revenue by channel) -->
        <div class="donut-stage">
          <svg
            class="donut-svg"
            viewBox="0 0 220 220"
            role="img"
            :aria-label="ariaLabelGrafico"
            @mouseleave="limparDestaque"
          >
            <g v-for="fatia in fatiasComCor" :key="fatia.id">
              <circle
                v-if="fatia.isCirculoCompleto"
                cx="110"
                cy="110"
                r="82"
                fill="none"
                :stroke="fatia.cor"
                :stroke-width="itemAtivoId === fatia.id ? 27 : 24"
                class="donut-slice"
                tabindex="0"
                role="button"
                :aria-label="`${fatia.categoria}: ${formatarMoedaBRL(fatia.valor)} (${formatarPercentual(fatia.percentual)})`"
                @mouseenter="definirDestaque(fatia.id)"
                @focus="definirDestaque(fatia.id)"
                @blur="limparDestaque"
                @click="alternarSelecao(fatia.id)"
              />
              <path
                v-else
                :d="fatia.path"
                fill="none"
                :stroke="fatia.cor"
                :stroke-width="itemAtivoId === fatia.id ? 27 : 24"
                stroke-linecap="butt"
                class="donut-slice"
                :class="{
                  'donut-slice--dimmed': itemAtivoId !== null && itemAtivoId !== fatia.id,
                }"
                tabindex="0"
                role="button"
                :aria-label="`${fatia.categoria}: ${formatarMoedaBRL(fatia.valor)} (${formatarPercentual(fatia.percentual)})`"
                @mouseenter="definirDestaque(fatia.id)"
                @focus="definirDestaque(fatia.id)"
                @blur="limparDestaque"
                @click="alternarSelecao(fatia.id)"
              />
            </g>

            <!-- Centro do donut -->
            <g class="donut-center" aria-live="polite">
              <text
                x="110"
                y="104"
                text-anchor="middle"
                dominant-baseline="central"
                class="donut-center__value"
                :class="classeTamanhoValorCentral"
              >
                {{ textoCentralValor }}
              </text>
              <text
                x="110"
                y="126"
                text-anchor="middle"
                dominant-baseline="central"
                class="donut-center__label"
              >
                {{ textoCentralRotulo }}
              </text>
            </g>
          </svg>
        </div>

        <!-- Lista tabular limpa abaixo do donut -->
        <div class="donut-list" @mouseleave="limparDestaque">
          <button
            v-for="item in itensListaVisiveis"
            :key="item.id"
            type="button"
            class="donut-list__row"
            :class="{
              'donut-list__row--active': itemAtivoId === item.id,
              'donut-list__row--dimmed': itemAtivoId !== null && itemAtivoId !== item.id,
            }"
            :aria-pressed="itemFixadoId === item.id"
            @mouseenter="definirDestaque(item.id)"
            @focus="definirDestaque(item.id)"
            @blur="limparDestaque"
            @click="alternarSelecao(item.id)"
          >
            <span
              class="donut-list__dot"
              :style="{ backgroundColor: item.cor }"
              aria-hidden="true"
            />
            <span class="donut-list__name" :title="item.categoria">
              {{ item.categoria }}
              <span v-if="item.isOutras" class="donut-list__count">
                ({{ item.quantidadeAgrupada }})
              </span>
            </span>
            <span class="donut-list__value">{{ formatarMoedaBRL(item.valor) }}</span>
            <span class="donut-list__pct">{{ formatarPercentual(item.percentual) }}</span>
          </button>
        </div>

        <div v-if="resumo.temOutras" class="donut-extra">
          <button
            type="button"
            class="donut-extra__toggle"
            :aria-expanded="mostrarTodas"
            @click="alternarMostrarTodas"
          >
            <span>
              {{
                mostrarTodas
                  ? 'Mostrar resumo das principais'
                  : `Ver todas as ${resumo.totalCategorias} categorias`
              }}
            </span>
            <q-icon :name="mostrarTodas ? 'expand_less' : 'expand_more'" size="18px" />
          </button>
        </div>
      </div>

        <div
          v-if="loading && carregouInicialmente"
          class="category-donut-card__overlay"
          :class="
            $q.dark.isActive
              ? 'category-donut-card__overlay--dark'
              : 'category-donut-card__overlay--light'
          "
          role="status"
          aria-label="Carregando distribuição de categorias"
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
import { useDashboardStore } from 'src/stores/dashboardStore';
import obterDashboardService from 'src/services/DashboardService';
import { TipoCategoriaETransacao } from 'src/Model/Categoria';
import type { CategoriaDashboardModel } from 'src/models/Dashboard';
import {
  MAX_CATEGORIAS_VISIVEIS,
  prepararCategoriasDashboard,
  obterPaletaCategorias,
  formatarMoedaBRL,
  formatarMoedaCompactaBRL,
  formatarPercentual,
  formatarPeriodoCurto,
  obterRotuloTipoCategoria,
  calcularFatiasDonut,
} from 'src/helpers/DashboardCategoryHelper.mjs';

const $q = useQuasar();
const store = useDashboardStore();
const service = obterDashboardService();

const loading = ref(false);
const carregouInicialmente = ref(false);
const bodyWrapperRef = ref<HTMLDivElement | null>(null);
const alturaTravada = ref<number | null>(null);
const tipoCategoriaSelecionada = ref<TipoCategoriaETransacao>(TipoCategoriaETransacao.Despesa);
const tipoCategoriaExibida = ref<TipoCategoriaETransacao>(TipoCategoriaETransacao.Despesa);
const categoriasBrutas = ref<CategoriaDashboardModel[]>([]);
const itemHoverId = ref<string | null>(null);
const itemFixadoId = ref<string | null>(null);
const mostrarTodas = ref(false);
let sequenciaRequisicao = 0;

const ALTURA_MINIMA_CORPO = 410;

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

const paletaResumo = computed(() =>
  obterPaletaCategorias(
    tipoCategoriaExibida.value,
    $q.dark.isActive,
    resumo.value.exibidas.length,
  ),
);

const paletaCompleta = computed(() =>
  obterPaletaCategorias(
    tipoCategoriaExibida.value,
    $q.dark.isActive,
    resumo.value.todas.length,
  ),
);

const fatiasComCor = computed(() => {
  const fatias = calcularFatiasDonut(resumo.value.exibidas, {
    cx: 110,
    cy: 110,
    raio: 82,
    gapGraus: 2.6,
  });

  return fatias.map((fatia, indice) => ({
    ...fatia,
    cor: paletaResumo.value[indice] ?? '#7a7a7a',
  }));
});

const itensListaVisiveis = computed(() => {
  const base = mostrarTodas.value ? resumo.value.todas : resumo.value.exibidas;
  const paleta = mostrarTodas.value ? paletaCompleta.value : paletaResumo.value;

  return base.map((item, indice) => ({
    ...item,
    cor: paleta[indice] ?? '#7a7a7a',
  }));
});

const itemAtivoId = computed(() => itemHoverId.value ?? itemFixadoId.value);

const itemAtivo = computed(() => {
  if (!itemAtivoId.value) return null;
  return (
    itensListaVisiveis.value.find((item) => item.id === itemAtivoId.value) ??
    fatiasComCor.value.find((fatia) => fatia.id === itemAtivoId.value) ??
    null
  );
});

const textoCentralValor = computed(() => {
  const valor = itemAtivo.value ? itemAtivo.value.valor : resumo.value.total;
  const completo = formatarMoedaBRL(valor);
  return completo.length > 13 ? formatarMoedaCompactaBRL(valor) : completo;
});

const classeTamanhoValorCentral = computed(() => {
  const len = textoCentralValor.value.length;
  if (len >= 12) return 'donut-center__value--xs';
  if (len >= 10) return 'donut-center__value--sm';
  return '';
});

const textoCentralRotulo = computed(() => {
  if (itemAtivo.value) {
    const nome = itemAtivo.value.categoria;
    const curto = nome.length > 14 ? `${nome.slice(0, 13)}…` : nome;
    return `${curto} · ${formatarPercentual(itemAtivo.value.percentual)}`;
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
  const tipoLabel = obterRotuloTipoCategoria(tipoCategoriaExibida.value);
  return `${tipoLabel} · ${periodoTexto.value}`;
});

const ariaLabelGrafico = computed(() => {
  if (semDados.value) return 'Distribuição de Categorias sem dados no período';
  return `Gráfico de rosca da distribuição de categorias totalizando ${formatarMoedaBRL(resumo.value.total)}`;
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

function alternarMostrarTodas() {
  mostrarTodas.value = !mostrarTodas.value;
  itemHoverId.value = null;
  itemFixadoId.value = null;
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
.category-donut-card {
  border-radius: 18px !important;
  background-color: var(--bg-card);
  border-color: var(--border-color);
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  container-type: inline-size;
  container-name: donut-card;
  transition: box-shadow 200ms ease, border-color 200ms ease;
}

.category-donut-card--light {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.07) !important;
}

.category-donut-card--dark {
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4) !important;
}

.category-donut-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
  padding: 20px 22px 12px;
}

.category-donut-card__heading {
  min-width: 0;
  flex: 1 1 200px;
}

.category-donut-card__title {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.3;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--text-primary);
}

.category-donut-card__subtitle {
  margin: 4px 0 0;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--text-secondary);
}

/* Controle segmentado estilo pill */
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

.category-donut-card__body {
  padding: 6px 22px 22px;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.category-donut-card__body-wrap {
  position: relative;
  width: 100%;
  min-height: 410px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.category-donut-card__state {
  min-height: 410px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 180ms ease;
}

.category-donut-card__state--empty {
  flex-direction: column;
  gap: 10px;
  text-align: center;
}

.category-donut-card__empty-text {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.category-donut-card__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  width: 100%;
  transition: opacity 180ms ease;
}

.category-donut-card__content--loading {
  opacity: 0.32;
  pointer-events: none;
  user-select: none;
}

.category-donut-card__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 2;
  backdrop-filter: blur(1.5px);
}

.category-donut-card__overlay--light {
  background-color: rgba(255, 255, 255, 0.45);
}

.category-donut-card__overlay--dark {
  background-color: rgba(30, 32, 33, 0.45);
}

.donut-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.donut-svg {
  width: 100%;
  max-width: 204px;
  height: auto;
  overflow: visible;
}

.donut-slice {
  cursor: pointer;
  outline: none;
  transition: opacity 180ms ease, stroke-width 180ms ease;
}

.donut-slice--dimmed {
  opacity: 0.3;
}

.donut-center__value {
  font-size: 20px;
  font-weight: 700;
  fill: var(--text-primary);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.025em;
}

.donut-center__value--sm {
  font-size: 17px;
}

.donut-center__value--xs {
  font-size: 14.5px;
}

.donut-center__label {
  font-size: 11.5px;
  font-weight: 500;
  fill: var(--text-secondary);
}

.donut-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.donut-list__row {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  width: 100%;
  text-align: left;
  display: grid;
  grid-template-columns: 10px minmax(0, 1fr) auto 46px;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-radius: 10px;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  transition: background-color 160ms ease, opacity 160ms ease, border-color 160ms ease;
}

.category-donut-card--light .donut-list__row:hover,
.category-donut-card--light .donut-list__row--active {
  background-color: rgba(0, 0, 0, 0.035);
  border-color: rgba(0, 0, 0, 0.06);
}

.category-donut-card--dark .donut-list__row:hover,
.category-donut-card--dark .donut-list__row--active {
  background-color: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.08);
}

.donut-list__row:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 1px;
}

.donut-list__row--dimmed {
  opacity: 0.48;
}

.donut-list__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.donut-list__name {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.donut-list__row--active .donut-list__name,
.donut-list__row:hover .donut-list__name {
  color: var(--text-primary);
}

.donut-list__count {
  font-size: 0.8rem;
  opacity: 0.85;
}

.donut-list__value {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-primary);
  text-align: right;
  white-space: nowrap;
}

.donut-list__pct {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-secondary);
  text-align: right;
  white-space: nowrap;
}

.donut-extra {
  width: 100%;
  border-top: 1px solid var(--border-color);
  padding-top: 10px;
}

.donut-extra__toggle {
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

.donut-extra__toggle:hover {
  color: var(--text-primary);
}

@container donut-card (max-width: 460px) {
  .segmented-control {
    width: 100%;
    grid-template-columns: repeat(3, 1fr);
  }

  .segmented-control__item {
    padding: 9px 6px;
    font-size: 0.78rem;
    text-align: center;
  }

  .donut-list__row {
    grid-template-columns: 10px minmax(0, 1fr) auto 42px;
    gap: 8px;
    padding: 8px;
  }
}

@media (max-width: 640px) {
  .category-donut-card__header {
    padding: 16px 16px 10px;
  }

  .category-donut-card__body {
    padding: 4px 16px 18px;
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

  .donut-svg {
    max-width: 188px;
  }

  .donut-list__row {
    grid-template-columns: 10px minmax(0, 1fr) auto 42px;
    gap: 8px;
    padding: 9px 8px;
  }

  .donut-list__name,
  .donut-list__value {
    font-size: 0.84rem;
  }

  .donut-list__pct {
    font-size: 0.8rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .category-donut-card,
  .category-donut-card__state,
  .category-donut-card__content,
  .segmented-control__item,
  .donut-slice,
  .donut-list__row,
  .donut-extra__toggle {
    transition: none;
  }
}
</style>
