<template>
  <q-card
    flat
    bordered
    class="balance-card"
    :class="$q.dark.isActive ? 'balance-card--dark' : 'balance-card--light'"
  >
    <q-card-section class="balance-card__header">
      <div class="balance-card__top-row">
        <div class="balance-card__heading">
          <div class="balance-card__eyebrow">
            {{ eyebrowTexto }}
          </div>
          <div
            class="balance-card__amount"
            :class="saldoCalculado.saldoPositivo ? 'text-positive' : 'text-negative'"
            aria-live="polite"
          >
            <q-skeleton
              v-if="loading && !carregouInicialmente"
              type="text"
              width="148px"
              height="32px"
            />
            <template v-else>
              <span>{{ formatarMoedaBRL(saldoCalculado.exibido) }}</span>
              <span v-if="modoEfetivo === 'media'" class="balance-card__suffix">/mês</span>
            </template>
          </div>
          <div
            v-if="carregouInicialmente && saldoCalculado.complementar !== null"
            class="balance-card__meta"
          >
            {{ textoComplementar(saldoCalculado.complementar) }}
          </div>
          <div class="balance-card__subtitle" aria-live="polite">
            <q-icon
              v-if="carregouInicialmente"
              :name="saldoCalculado.saldoPositivo ? 'trending_up' : 'trending_down'"
              size="15px"
              :class="saldoCalculado.saldoPositivo ? 'text-positive' : 'text-negative'"
            />
            <span>{{ subtituloDinamico }}</span>
          </div>
        </div>

        <div
          class="balance-icon-wrapper"
          :class="
            saldoCalculado.saldoPositivo
              ? 'balance-icon-wrapper--positive'
              : 'balance-icon-wrapper--negative'
          "
          aria-hidden="true"
        >
          <q-icon
            :name="saldoCalculado.saldoPositivo ? 'savings' : 'money_off'"
            size="26px"
            :color="saldoCalculado.saldoPositivo ? 'positive' : 'negative'"
          />
        </div>
      </div>

      <div
        v-if="exibirToggleMedia"
        class="segmented-control"
        :class="$q.dark.isActive ? 'segmented-control--dark' : 'segmented-control--light'"
        role="tablist"
        aria-label="Alternar saldo entre total do período e média mensal"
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

    <q-card-section class="balance-card__body" :aria-busy="loading">
      <div
        ref="bodyWrapperRef"
        class="balance-card__body-wrap"
        :style="estiloCorpoCard"
      >
        <div v-if="loading && !carregouInicialmente" class="balance-card__state">
          <q-spinner color="primary" size="2.2em" />
        </div>

        <div
          v-else
          class="balance-card__content"
          :class="{ 'balance-card__content--loading': loading }"
        >
          <!-- Rendimentos -->
          <div class="balance-row">
            <div class="balance-row__top">
              <span class="balance-row__label text-positive">Rendimentos</span>
              <span class="balance-row__value">
                {{ formatarMoedaBRL(saldoCalculado.rendimento.exibido) }}
                <span v-if="modoEfetivo === 'media'" class="balance-row__suffix">/mês</span>
              </span>
            </div>
            <div
              class="balance-track"
              :class="$q.dark.isActive ? 'balance-track--dark' : 'balance-track--light'"
              role="progressbar"
              :aria-label="`Rendimentos: ${formatarMoedaBRL(saldoCalculado.rendimento.exibido)}${modoEfetivo === 'media' ? ' por mês' : ''}`"
              aria-valuemin="0"
              :aria-valuemax="valorMaximoBarra"
              :aria-valuenow="saldoCalculado.rendimento.exibido"
            >
              <div
                class="balance-fill balance-fill--positive"
                :class="{ 'balance-fill--nonzero': saldoCalculado.rendimento.percentualBarra > 0 }"
                :style="{ width: `${saldoCalculado.rendimento.percentualBarra}%` }"
              />
            </div>
            <div v-if="saldoCalculado.rendimento.complementar !== null" class="balance-row__meta">
              {{ textoComplementar(saldoCalculado.rendimento.complementar) }}
            </div>
          </div>

          <!-- Despesas -->
          <div class="balance-row">
            <div class="balance-row__top">
              <span class="balance-row__label text-negative">Despesas</span>
              <span class="balance-row__value">
                {{ formatarMoedaBRL(saldoCalculado.despesa.exibido) }}
                <span v-if="modoEfetivo === 'media'" class="balance-row__suffix">/mês</span>
              </span>
            </div>
            <div
              class="balance-track"
              :class="$q.dark.isActive ? 'balance-track--dark' : 'balance-track--light'"
              role="progressbar"
              :aria-label="`Despesas: ${formatarMoedaBRL(saldoCalculado.despesa.exibido)}${modoEfetivo === 'media' ? ' por mês' : ''}`"
              aria-valuemin="0"
              :aria-valuemax="valorMaximoBarra"
              :aria-valuenow="saldoCalculado.despesa.exibido"
            >
              <div
                class="balance-fill balance-fill--negative"
                :class="{ 'balance-fill--nonzero': saldoCalculado.despesa.percentualBarra > 0 }"
                :style="{ width: `${saldoCalculado.despesa.percentualBarra}%` }"
              />
            </div>
            <div v-if="saldoCalculado.despesa.complementar !== null" class="balance-row__meta">
              {{ textoComplementar(saldoCalculado.despesa.complementar) }}
            </div>
          </div>

          <!-- Resumo percentual -->
          <div class="balance-card__footer">
            <q-chip
              v-if="saldoCalculado.rendimento.total > 0"
              outline
              dense
              size="md"
              :color="saldoCalculado.saldoPositivo ? 'positive' : 'negative'"
              class="balance-card__chip text-weight-bold"
            >
              Você gastou {{ saldoCalculado.percentualGasto }}% do seu rendimento
            </q-chip>
            <q-chip
              v-else-if="saldoCalculado.despesa.total > 0"
              outline
              dense
              size="md"
              color="negative"
              class="balance-card__chip text-weight-bold"
            >
              Gastos sem rendimento no período
            </q-chip>
            <div v-else class="balance-card__empty-text">
              Nenhuma movimentação no período
            </div>
          </div>
        </div>

        <div
          v-if="loading && carregouInicialmente"
          class="balance-card__overlay"
          :class="
            $q.dark.isActive
              ? 'balance-card__overlay--dark'
              : 'balance-card__overlay--light'
          "
          role="status"
          aria-label="Carregando saldo do período"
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
import { formatarMoedaBRL, formatarPeriodoCurto } from 'src/helpers/DashboardCategoryHelper.mjs';
import {
  contarMesesPeriodo,
  normalizarModoResumo,
  calcularSaldoResumo,
} from 'src/helpers/DashboardResumoHelper.mjs';

const $q = useQuasar();
const store = useDashboardStore();
const compartilhamentoStore = useCompartilhamentoStore();

const bodyWrapperRef = ref<HTMLDivElement | null>(null);
const alturaTravada = ref<number | null>(null);
const ALTURA_MINIMA_CORPO = 186;

const modosOpcoes: Array<{ label: string; value: ModoResumoDashboard }> = [
  { label: 'Total', value: 'total' },
  { label: 'Média', value: 'media' },
];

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

const saldoCalculado = computed(() =>
  calcularSaldoResumo(
    {
      rendimento: store.resumo?.rendimento.total ?? 0,
      despesa: store.resumo?.despesa.total ?? 0,
    },
    {
      modo: modoEfetivo.value,
      quantidadeMeses: quantidadeMesesExibida.value,
    },
  ),
);

const valorMaximoBarra = computed(() =>
  Math.max(saldoCalculado.value.rendimento.exibido, saldoCalculado.value.despesa.exibido, 0),
);

const eyebrowTexto = computed(() =>
  modoEfetivo.value === 'media' ? 'SALDO MÉDIO MENSAL' : 'SALDO DO PERÍODO',
);

const subtituloDinamico = computed(() => {
  const status = saldoCalculado.value.saldoPositivo ? 'Superávit financeiro' : 'Déficit financeiro';
  const periodo = formatarPeriodoCurto(
    periodoExibido.value.mesInicial,
    periodoExibido.value.anoInicial,
    periodoExibido.value.mesFinal,
    periodoExibido.value.anoFinal,
  );
  if (quantidadeMesesExibida.value <= 1) {
    return `${status} · ${periodo}`;
  }
  if (modoEfetivo.value === 'media') {
    return `${status} · ${periodo} (÷ ${quantidadeMesesExibida.value} meses)`;
  }
  return `${status} · ${periodo} (${quantidadeMesesExibida.value} meses)`;
});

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
.balance-card {
  border-radius: 18px !important;
  background-color: var(--bg-card);
  border-color: var(--border-color);
  overflow: hidden;
  height: 100%;
  display: flex;
  flex-direction: column;
  container-type: inline-size;
  container-name: balance-card;
  transition: box-shadow 200ms ease, border-color 200ms ease;
}

.balance-card--light {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.07) !important;
}

.balance-card--dark {
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4) !important;
}

.balance-card__header {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 22px 10px;
}

.balance-card__top-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.balance-card__heading {
  min-width: 0;
  flex: 1 1 auto;
}

.balance-card__eyebrow {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.balance-card__amount {
  font-size: 1.5rem;
  line-height: 1.2;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px;
}

.balance-card__suffix {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.balance-card__meta {
  margin-top: 2px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.balance-card__subtitle {
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8125rem;
  line-height: 1.35;
  color: var(--text-secondary);
}

.balance-icon-wrapper {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.balance-icon-wrapper--positive {
  background: rgba(33, 186, 69, 0.12);
}

.balance-icon-wrapper--negative {
  background: rgba(193, 0, 21, 0.12);
}

/* Controle segmentado estilo pill */
.segmented-control {
  display: inline-grid;
  grid-template-columns: repeat(2, minmax(0, auto));
  align-items: center;
  align-self: flex-start;
  padding: 3px;
  border-radius: 999px;
  gap: 2px;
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

.balance-card__body {
  padding: 8px 22px 22px;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.balance-card__body-wrap {
  position: relative;
  width: 100%;
  min-height: 186px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.balance-card__state {
  min-height: 186px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.balance-card__content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  transition: opacity 180ms ease;
}

.balance-card__content--loading {
  opacity: 0.32;
  pointer-events: none;
  user-select: none;
}

.balance-card__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 2;
  backdrop-filter: blur(1.5px);
}

.balance-card__overlay--light {
  background-color: rgba(255, 255, 255, 0.45);
}

.balance-card__overlay--dark {
  background-color: rgba(30, 32, 33, 0.45);
}

.balance-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.balance-row__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 10px;
}

.balance-row__label {
  font-size: 0.8125rem;
  font-weight: 700;
}

.balance-row__value {
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.balance-row__suffix {
  font-size: 0.72rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-left: 2px;
}

.balance-row__meta {
  font-size: 0.75rem;
  line-height: 1.3;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.balance-track {
  width: 100%;
  height: 12px;
  border-radius: 999px;
  overflow: hidden;
}

.balance-track--light {
  background-color: rgba(0, 0, 0, 0.06);
}

.balance-track--dark {
  background-color: rgba(255, 255, 255, 0.08);
}

.balance-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 320ms ease;
}

.balance-fill--nonzero {
  min-width: 6px;
}

.balance-fill--positive {
  background-color: #21ba45;
}

.balance-fill--negative {
  background-color: #c10015;
}

.balance-card--dark .balance-fill--positive {
  background-color: #21ba45;
}

.balance-card--dark .balance-fill--negative {
  background-color: #e53935;
}

.balance-card__footer {
  padding-top: 14px;
  border-top: 1px dashed var(--border-color);
  display: flex;
  justify-content: center;
}

.balance-card__chip {
  height: auto;
  max-width: 100%;
  padding: 5px 12px;
  text-align: center;
}

.balance-card__chip :deep(.q-chip__content) {
  white-space: normal;
  text-align: center;
  line-height: 1.3;
}

.balance-card__empty-text {
  font-size: 0.8125rem;
  color: var(--text-secondary);
  text-align: center;
}

@container balance-card (max-width: 440px) {
  .segmented-control {
    width: 100%;
    grid-template-columns: repeat(2, 1fr);
  }

  .segmented-control__item {
    padding: 9px 10px;
    text-align: center;
  }

  .balance-card__amount {
    font-size: 1.3rem;
  }

  .balance-icon-wrapper {
    width: 42px;
    height: 42px;
  }
}

@media (max-width: 640px) {
  .balance-card__header {
    padding: 16px 16px 10px;
  }

  .balance-card__body {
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
}

@media (prefers-reduced-motion: reduce) {
  .balance-card,
  .balance-card__content,
  .segmented-control__item,
  .balance-fill {
    transition: none;
  }
}
</style>
