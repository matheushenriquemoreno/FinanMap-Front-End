<template>
  <q-dialog v-model="localModelValue" backdrop-filter="brightness(60%)">
    <q-card
      class="fm-modal despesas-agrupadas-modal"
      :class="{ 'despesas-agrupadas-modal--dark': $q.dark.isActive }"
      style="--fm-modal-width: 560px"
    >
      <div class="fm-modal__header">
        <div class="despesas-agrupadas-modal__head-main">
          <span class="despesas-agrupadas-modal__icon" aria-hidden="true">
            <q-icon name="credit_card" size="18px" />
          </span>

          <div class="despesas-agrupadas-modal__heading">
            <div class="fm-modal__title text-subtitle1 text-weight-bold">
              {{ agrupadora?.descricao?.trim() || 'Despesas agrupadas' }}
            </div>

            <div class="despesas-agrupadas-modal__meta">
              <span v-if="subtitulo" class="fm-modal__subtitle">{{ subtitulo }}</span>

              <template v-if="agrupadora && podeAlternarPaga">
                <button
                  v-if="podeEditar"
                  type="button"
                  class="despesa-status-pill"
                  :class="
                    agrupadoraPaga ? 'despesa-status-pill--paga' : 'despesa-status-pill--pendente'
                  "
                  :disabled="estaCarregandoPaga(agrupadora.id)"
                  :aria-label="tooltipAgrupadora"
                  @click="alternarPaga(agrupadora)"
                >
                  <q-spinner-dots v-if="estaCarregandoPaga(agrupadora.id)" size="12px" />
                  <q-icon
                    v-else
                    :name="agrupadoraPaga ? 'check_circle' : 'schedule'"
                    size="13px"
                  />
                  <span>{{ agrupadoraPaga ? 'Paga' : 'Pendente' }}</span>
                  <q-tooltip>{{ tooltipAgrupadora }}</q-tooltip>
                </button>

                <span
                  v-else
                  class="despesa-status-pill despesa-status-pill--estatico"
                  :class="
                    agrupadoraPaga ? 'despesa-status-pill--paga' : 'despesa-status-pill--pendente'
                  "
                >
                  <q-icon :name="agrupadoraPaga ? 'check_circle' : 'schedule'" size="13px" />
                  <span>{{ agrupadoraPaga ? 'Paga' : 'Pendente' }}</span>
                  <q-tooltip>{{ tooltipAgrupadora }}</q-tooltip>
                </span>
              </template>
            </div>
          </div>
        </div>

        <div class="despesas-agrupadas-modal__head-right">
          <span
            v-if="agrupadora"
            class="despesas-agrupadas-modal__total"
            :class="{ 'despesas-agrupadas-modal__total--paga': podeAlternarPaga && agrupadoraPaga }"
          >
            {{ formatarValorBRL(agrupadora.valor) }}
          </span>
          <q-btn
            icon="close"
            flat
            round
            dense
            class="despesas-agrupadas-modal__close"
            aria-label="Fechar"
            v-close-popup
          />
        </div>
      </div>

      <q-separator class="fm-modal__separator" />

      <div class="fm-modal__body">
        <div
          v-if="carregando && filhas.length === 0"
          class="despesas-agrupadas-modal__skeletons"
          aria-label="Carregando despesas agrupadas"
        >
          <q-skeleton v-for="n in 3" :key="n" type="rect" height="58px" class="rounded-borders" />
        </div>

        <template v-else>
          <div v-if="podeAlternarPaga && filhas.length > 0" class="despesas-agrupadas-modal__prog">
            <span class="despesas-agrupadas-modal__prog-text">
              <strong>{{ resumo.pagas }}</strong> de {{ resumo.total }}
              {{ resumo.total === 1 ? 'paga' : 'pagas' }}
            </span>
            <div class="despesas-agrupadas-modal__prog-track" aria-hidden="true">
              <div
                class="despesas-agrupadas-modal__prog-fill"
                :style="{ width: `${resumo.percentualPagas}%` }"
              />
            </div>
            <span class="despesas-agrupadas-modal__prog-pct">{{ resumo.percentualPagas }}%</span>
            <q-tooltip>
              Pago: {{ formatarValorBRL(resumo.valorPago) }} · Pendente:
              {{ formatarValorBRL(resumo.valorPendente) }}
            </q-tooltip>
          </div>

          <div
            v-if="podeAlternarPaga && agrupadoraPaga && filhas.length > 0"
            class="despesas-agrupadas-modal__aviso"
            role="note"
          >
            <q-icon name="info_outline" size="16px" class="despesas-agrupadas-modal__aviso-icon" />
            <span>
              A despesa agrupadora está marcada como paga; todos os itens aparecem como pagos
              visualmente.
            </span>
          </div>

          <div v-if="filhas.length === 0" class="despesas-agrupadas-modal__vazio">
            <q-icon name="receipt_long" size="30px" color="grey-6" />
            <span>Nenhuma despesa vinculada a este agrupamento.</span>
          </div>

          <div
            v-else
            class="despesas-agrupadas-modal__list"
            role="list"
            aria-label="Despesas vinculadas ao agrupamento"
          >
            <div
              v-for="(filha, idx) in filhas"
              :key="filha.id ?? `${filha.descricao}-${idx}`"
              class="despesas-agrupadas-modal__row"
              :class="{ 'is-paid': exibicaoPaga(filha) }"
              role="listitem"
            >
              <div class="despesas-agrupadas-modal__item-main">
                <div class="despesas-agrupadas-modal__item-title">
                  <span class="despesas-agrupadas-modal__descricao">
                    {{ filha.descricao.trim() }}
                  </span>

                  <q-badge v-if="filha.isParcelado" color="indigo" class="despesas-agrupadas-modal__parcela">
                    {{ filha.parcelaAtual }}/{{ filha.totalParcelas }}
                    <q-tooltip>Compra Parcelada</q-tooltip>
                  </q-badge>

                  <q-icon
                    v-if="filha.isRecorrente"
                    name="autorenew"
                    color="deep-orange"
                    size="xs"
                  >
                    <q-tooltip>Despesa Recorrente</q-tooltip>
                  </q-icon>
                </div>

                <span class="despesas-agrupadas-modal__categoria">
                  <q-icon name="arrow_downward" color="red" size="12px" />
                  {{ filha.categoriaNome }}
                </span>
              </div>

              <div class="despesas-agrupadas-modal__item-right">
                <span
                  class="despesas-agrupadas-modal__valor"
                  :class="{ 'despesas-agrupadas-modal__valor--paga': exibicaoPaga(filha) }"
                >
                  {{ formatarValorBRL(filha.valor) }}
                </span>

                <template v-if="podeAlternarPaga">
                  <button
                    v-if="podeEditar"
                    type="button"
                    class="despesa-status-pill"
                    :class="
                      exibicaoPaga(filha)
                        ? 'despesa-status-pill--paga'
                        : 'despesa-status-pill--pendente'
                    "
                    :disabled="estaCarregandoPaga(filha.id)"
                    :aria-label="tooltipFilha(filha)"
                    @click="alternarPaga(filha)"
                  >
                    <q-spinner-dots v-if="estaCarregandoPaga(filha.id)" size="12px" />
                    <q-icon
                      v-else
                      :name="exibicaoPaga(filha) ? 'check_circle' : 'schedule'"
                      size="13px"
                    />
                    <span>{{ exibicaoPaga(filha) ? 'Paga' : 'Pendente' }}</span>
                    <q-tooltip>{{ tooltipFilha(filha) }}</q-tooltip>
                  </button>

                  <span
                    v-else
                    class="despesa-status-pill despesa-status-pill--estatico"
                    :class="
                      exibicaoPaga(filha)
                        ? 'despesa-status-pill--paga'
                        : 'despesa-status-pill--pendente'
                    "
                  >
                    <q-icon
                      :name="exibicaoPaga(filha) ? 'check_circle' : 'schedule'"
                      size="13px"
                    />
                    <span>{{ exibicaoPaga(filha) ? 'Paga' : 'Pendente' }}</span>
                    <q-tooltip>{{ tooltipFilha(filha) }}</q-tooltip>
                  </span>
                </template>

                <div v-if="podeEditar" class="despesas-agrupadas-modal__item-actions">
                  <q-btn
                    flat
                    round
                    dense
                    size="sm"
                    color="primary"
                    icon="edit_note"
                    aria-label="Editar despesa"
                    @click="emit('editar', filha)"
                  >
                    <q-tooltip>Editar</q-tooltip>
                  </q-btn>
                  <q-btn
                    flat
                    round
                    dense
                    size="sm"
                    color="red"
                    icon="delete_forever"
                    aria-label="Excluir despesa"
                    @click="filha.id && emit('excluir', filha.id)"
                  >
                    <q-tooltip>Excluir</q-tooltip>
                  </q-btn>
                </div>
              </div>
            </div>
          </div>

          <p v-if="podeAlternarPaga && filhas.length > 0" class="despesas-agrupadas-modal__nota">
            O status pago é informativo e mantém os totais do mês.
          </p>
        </template>
      </div>

      <q-separator class="fm-modal__separator" />

      <div class="fm-modal__footer despesas-agrupadas-modal__footer">
        <span v-if="!podeEditar" class="despesas-agrupadas-modal__readonly">
          <q-icon name="visibility" size="14px" />
          <span>Somente leitura</span>
        </span>
        <q-btn unelevated no-caps color="primary" label="Fechar" v-close-popup />
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';
import {
  calcularResumoDespesasAgrupadas,
  obterTooltipStatusDespesa,
} from 'src/helpers/DespesaPagaHelper.mjs';
import type { DespesaResult } from 'src/Model/Transacao';

interface Props {
  modelValue: boolean;
  agrupadora: DespesaResult | null;
  periodoLabel?: string;
  podeEditar?: boolean;
  podeAlternarPaga?: boolean;
  carregando?: boolean;
  alternandoPagaIds?: Set<string>;
}

const props = withDefaults(defineProps<Props>(), {
  periodoLabel: '',
  podeEditar: true,
  podeAlternarPaga: true,
  carregando: false,
  alternandoPagaIds: () => new Set<string>(),
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'alternarPaga', despesa: DespesaResult): void;
  (e: 'editar', despesa: DespesaResult): void;
  (e: 'excluir', id: string): void;
}>();

const $q = useQuasar();

const localModelValue = computed({
  get: () => props.modelValue,
  set: (valor: boolean) => emit('update:modelValue', valor),
});

const filhas = computed<DespesaResult[]>(() => props.agrupadora?.despesasFilhas ?? []);
const agrupadoraPaga = computed(() => props.agrupadora?.paga === true);

const subtitulo = computed(() => {
  const partes = [props.agrupadora?.categoriaNome?.trim(), props.periodoLabel?.trim()].filter(
    Boolean,
  );
  return partes.join(' · ');
});

const resumo = computed(() =>
  calcularResumoDespesasAgrupadas(filhas.value, agrupadoraPaga.value),
);

const tooltipAgrupadora = computed(() =>
  obterTooltipStatusDespesa({
    estaPaga: agrupadoraPaga.value,
    agrupadoraPaga: false,
    podeEditar: props.podeEditar,
  }),
);

function exibicaoPaga(filha: DespesaResult): boolean {
  return props.podeAlternarPaga && (filha.paga === true || agrupadoraPaga.value);
}

function tooltipFilha(filha: DespesaResult): string {
  return obterTooltipStatusDespesa({
    estaPaga: filha.paga === true,
    agrupadoraPaga: agrupadoraPaga.value,
    podeEditar: props.podeEditar,
  });
}

function estaCarregandoPaga(id?: string | null): boolean {
  return Boolean(id && props.alternandoPagaIds.has(id));
}

function alternarPaga(despesa: DespesaResult): void {
  if (!props.podeAlternarPaga || !props.podeEditar || estaCarregandoPaga(despesa.id)) return;
  emit('alternarPaga', despesa);
}

function formatarValorBRL(valor: number): string {
  const numero = Number.isFinite(valor) ? valor : 0;
  return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
</script>

<style scoped lang="scss">
.despesas-agrupadas-modal {
  --dag-border: rgba(15, 23, 42, 0.1);
  --dag-icon-bg: rgba(29, 22, 156, 0.1);
  --dag-icon-color: #1d169c;
  --dag-aviso-bg: #f6f6f8;
  --dag-aviso-border: rgba(15, 23, 42, 0.08);
}

.despesas-agrupadas-modal--dark {
  --dag-border: rgba(255, 255, 255, 0.1);
  --dag-icon-bg: rgba(124, 140, 255, 0.16);
  --dag-icon-color: #a5b4fc;
  --dag-aviso-bg: rgba(255, 255, 255, 0.04);
  --dag-aviso-border: rgba(255, 255, 255, 0.1);
}

.despesas-agrupadas-modal__head-main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
  flex: 1 1 auto;
}

.despesas-agrupadas-modal__icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  background-color: var(--dag-icon-bg);
  color: var(--dag-icon-color);
}

.despesas-agrupadas-modal__heading {
  min-width: 0;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.despesas-agrupadas-modal__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.despesas-agrupadas-modal__head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.despesas-agrupadas-modal__total {
  font-size: 1rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-primary);
  white-space: nowrap;
}

.despesas-agrupadas-modal__total--paga {
  color: var(--despesa-paga-valor);
}

.despesas-agrupadas-modal__close {
  color: var(--text-secondary);
}

.despesas-agrupadas-modal__skeletons {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.despesas-agrupadas-modal__prog {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.despesas-agrupadas-modal__prog-text {
  white-space: nowrap;
  flex-shrink: 0;
}

.despesas-agrupadas-modal__prog-text strong {
  color: var(--text-primary);
}

.despesas-agrupadas-modal__prog-track {
  flex: 1 1 auto;
  height: 7px;
  border-radius: 999px;
  background-color: var(--despesa-filtro-track-bg);
  border: 1px solid var(--despesa-filtro-track-border);
  overflow: hidden;
}

.despesas-agrupadas-modal__prog-fill {
  height: 100%;
  border-radius: 999px;
  background-color: var(--despesa-paga-accent);
  transition: width 0.25s ease;
}

.despesas-agrupadas-modal__prog-pct {
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--despesa-paga-valor);
  min-width: 34px;
  text-align: right;
  flex-shrink: 0;
}

.despesas-agrupadas-modal__aviso {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--dag-aviso-border);
  background-color: var(--dag-aviso-bg);
  color: var(--text-secondary);
  font-size: 12.5px;
  line-height: 1.4;
}

.despesas-agrupadas-modal__aviso-icon {
  margin-top: 1px;
  flex-shrink: 0;
}

.despesas-agrupadas-modal__vazio {
  padding: 28px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
}

.despesas-agrupadas-modal__list {
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  border: 1px solid var(--dag-border);
  overflow: hidden;
}

.despesas-agrupadas-modal__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--dag-border);
  background-color: var(--despesa-filha-bg);
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.despesas-agrupadas-modal__row:hover {
  background-color: var(--despesa-filha-bg-hover);
}

.despesas-agrupadas-modal__row.is-paid {
  background-color: var(--despesa-filha-paga-bg);
  box-shadow: inset 3px 0 0 var(--despesa-paga-accent);
}

.despesas-agrupadas-modal__row.is-paid:hover {
  background-color: var(--despesa-filha-paga-bg-hover);
}

.despesas-agrupadas-modal__row:last-child {
  border-bottom: 0;
}

.despesas-agrupadas-modal__item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1 1 auto;
}

.despesas-agrupadas-modal__item-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.despesas-agrupadas-modal__descricao {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-primary);
  overflow-wrap: break-word;
}

.despesas-agrupadas-modal__parcela {
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.2;
}

.despesas-agrupadas-modal__categoria {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  color: var(--text-secondary);
}

.despesas-agrupadas-modal__item-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.despesas-agrupadas-modal__valor {
  font-size: 13.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--text-primary);
  white-space: nowrap;
}

.despesas-agrupadas-modal__valor--paga {
  color: var(--despesa-paga-valor);
}

.despesas-agrupadas-modal__item-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.despesa-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.45;
  letter-spacing: 0.01em;
  border: 1px solid transparent;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.12s ease;
}

.despesa-status-pill:hover:not(:disabled):not(.despesa-status-pill--estatico) {
  transform: translateY(-1px);
}

.despesa-status-pill:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

.despesa-status-pill:disabled {
  cursor: wait;
}

.despesa-status-pill--estatico {
  cursor: default;
}

.despesa-status-pill--paga {
  background-color: var(--despesa-paga-badge-bg);
  color: var(--despesa-paga-badge-text);
  border-color: var(--despesa-paga-badge-border);
}

.despesa-status-pill--paga:hover:not(:disabled):not(.despesa-status-pill--estatico) {
  background-color: var(--despesa-paga-badge-bg-hover);
}

.despesa-status-pill--pendente {
  background-color: var(--despesa-pendente-badge-bg);
  color: var(--despesa-pendente-badge-text);
  border-color: var(--despesa-pendente-badge-border);
}

.despesa-status-pill--pendente:hover:not(:disabled):not(.despesa-status-pill--estatico) {
  background-color: var(--despesa-pendente-badge-bg-hover);
}

.despesas-agrupadas-modal__nota {
  margin: 0;
  font-size: 12px;
  line-height: 1.4;
  color: var(--text-secondary);
}

.despesas-agrupadas-modal__footer {
  justify-content: space-between;
}

.despesas-agrupadas-modal__readonly {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
}

.despesas-agrupadas-modal__footer .q-btn:only-child {
  margin-left: auto;
}

@media (max-width: 520px) {
  .despesas-agrupadas-modal__head-right {
    flex-direction: column-reverse;
    align-items: flex-end;
    gap: 2px;
  }

  .despesas-agrupadas-modal__row {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px;
  }

  .despesas-agrupadas-modal__item-right {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px 10px;
  }

  .despesas-agrupadas-modal__footer {
    align-items: stretch;
  }

  .despesas-agrupadas-modal__readonly {
    justify-content: center;
  }

  .despesas-agrupadas-modal__footer .q-btn:only-child {
    margin-left: 0 !important;
  }
}
</style>
