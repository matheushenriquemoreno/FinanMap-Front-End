<template>
  <q-dialog
    v-model="localModelValue"
    :persistent="loading"
    backdrop-filter="brightness(60%)"
  >
    <q-card
      class="marcar-pagas-modal"
      :class="{ 'marcar-pagas-modal--dark': $q.dark.isActive }"
    >
      <q-card-section class="marcar-pagas-modal__header">
        <div class="marcar-pagas-modal__header-row">
          <div class="marcar-pagas-modal__heading">
            <div class="marcar-pagas-modal__eyebrow">{{ eyebrow }}</div>
            <h2 class="marcar-pagas-modal__title">{{ titulo }}</h2>
            <p class="marcar-pagas-modal__subtitle">{{ subtitulo }}</p>
          </div>

          <q-btn
            icon="close"
            flat
            round
            dense
            class="marcar-pagas-modal__close"
            :disable="loading"
            aria-label="Fechar"
            v-close-popup
          />
        </div>
      </q-card-section>

      <div class="marcar-pagas-modal__body">
        <div class="marcar-pagas-modal__list-wrap">
          <ol class="marcar-pagas-modal__list" aria-label="Despesas que serão marcadas como pagas">
            <li
              v-for="(despesa, index) in despesas"
              :key="despesa.id ?? `${despesa.descricao}-${index}`"
              class="marcar-pagas-modal__row"
            >
              <div class="marcar-pagas-modal__item-main">
                <span class="marcar-pagas-modal__index" aria-hidden="true">
                  {{ index + 1 }}
                </span>
                <span class="marcar-pagas-modal__descricao">
                  {{ despesa.descricao.trim() }}
                </span>
              </div>
              <span class="marcar-pagas-modal__valor">
                {{ formatarValorBRL(despesa.valor) }}
              </span>
            </li>
          </ol>
        </div>
      </div>

      <div v-if="despesas.length > 1 || possuiJaPagas" class="marcar-pagas-modal__summary">
        <div v-if="despesas.length > 1" class="marcar-pagas-modal__total">
          <span class="marcar-pagas-modal__total-label">Total</span>
          <span class="marcar-pagas-modal__total-valor">
            {{ formatarValorBRL(valorTotal) }}
          </span>
        </div>

        <div v-if="possuiJaPagas" class="marcar-pagas-modal__aviso" role="note">
          <q-icon name="info_outline" size="16px" class="marcar-pagas-modal__aviso-icon" />
          <span>{{ textoJaPagas }}</span>
        </div>
      </div>

      <q-card-actions class="marcar-pagas-modal__actions">
        <q-btn
          flat
          no-caps
          label="Cancelar"
          class="marcar-pagas-modal__cancel"
          :disable="loading"
          v-close-popup
        />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="check"
          :label="labelConfirmar"
          class="marcar-pagas-modal__submit"
          :loading="loading"
          :disable="loading || despesas.length === 0"
          @click="emit('confirmar')"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';
import type { DespesaResult } from 'src/Model/Transacao';

interface Props {
  modelValue: boolean;
  despesas: DespesaResult[];
  quantidadeJaPagas?: number;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  quantidadeJaPagas: 0,
  loading: false,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirmar'): void;
}>();

const $q = useQuasar();

const localModelValue = computed({
  get: () => props.modelValue,
  set: (valor: boolean) => emit('update:modelValue', valor),
});

const ehUnica = computed(() => props.despesas.length === 1);

const eyebrow = computed(() =>
  ehUnica.value ? 'Confirmação de pagamento' : 'Pagamento em lote',
);

const titulo = computed(() =>
  ehUnica.value ? 'Marcar como paga?' : 'Marcar como pagas?',
);

const subtitulo = computed(() =>
  ehUnica.value
    ? '1 despesa será marcada como paga'
    : `${props.despesas.length} despesas serão marcadas como pagas`,
);

const labelConfirmar = computed(() =>
  ehUnica.value ? 'Marcar como paga' : 'Marcar como pagas',
);

const valorTotal = computed(() =>
  props.despesas.reduce((acc, item) => acc + (Number(item.valor) || 0), 0),
);

const possuiJaPagas = computed(() => props.quantidadeJaPagas > 0);

const textoJaPagas = computed(() =>
  props.quantidadeJaPagas === 1
    ? '1 despesa já paga na seleção não será alterada.'
    : `${props.quantidadeJaPagas} despesas já pagas na seleção não serão alteradas.`,
);

function formatarValorBRL(valor: number): string {
  const numero = Number.isFinite(valor) ? valor : 0;
  return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
</script>

<style scoped>
.marcar-pagas-modal {
  display: flex;
  flex-direction: column;
  width: min(520px, calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  max-height: min(680px, calc(100vh - 32px));
  max-height: min(680px, calc(100dvh - 32px));
  border-radius: 18px;
  overflow: hidden;
  background: var(--bg-card);
  border: 1px solid rgba(17, 24, 39, 0.08);
  box-shadow: 0 22px 48px rgba(15, 23, 42, 0.14);
}

.marcar-pagas-modal--dark {
  background: #1a1b20;
  border-color: rgba(255, 255, 255, 0.1);
  box-shadow: 0 26px 60px rgba(0, 0, 0, 0.55);
}

.marcar-pagas-modal__header {
  padding: 28px 28px 20px;
  flex: 0 0 auto;
}

.marcar-pagas-modal__header-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.marcar-pagas-modal__heading {
  min-width: 0;
  flex: 1 1 auto;
}

.marcar-pagas-modal__eyebrow {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  color: #8c8c94;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__eyebrow {
  color: #8e96a4;
}

.marcar-pagas-modal__title {
  margin: 6px 0 0;
  font-size: 26px;
  font-weight: 600;
  line-height: 1.18;
  letter-spacing: -0.025em;
  color: #111113;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__title {
  color: #f5f6f8;
}

.marcar-pagas-modal__subtitle {
  margin: 8px 0 0;
  font-size: 14.5px;
  font-weight: 400;
  line-height: 1.45;
  color: #7a7a82;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__subtitle {
  color: #9aa2b0;
}

.marcar-pagas-modal__close {
  color: #8c8c94;
  margin: -4px -6px 0 0;
  flex-shrink: 0;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__close {
  color: #9aa2b0;
}

.marcar-pagas-modal__body {
  padding: 0 28px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.marcar-pagas-modal__list-wrap {
  border-top: 1px solid rgba(17, 24, 39, 0.09);
}

.marcar-pagas-modal--dark .marcar-pagas-modal__list-wrap {
  border-top-color: rgba(255, 255, 255, 0.09);
}

.marcar-pagas-modal__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.marcar-pagas-modal__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 0;
  border-bottom: 1px solid rgba(17, 24, 39, 0.08);
}

.marcar-pagas-modal--dark .marcar-pagas-modal__row {
  border-bottom-color: rgba(255, 255, 255, 0.08);
}

.marcar-pagas-modal__row:last-child {
  border-bottom: none;
}

.marcar-pagas-modal__item-main {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1 1 auto;
}

.marcar-pagas-modal__index {
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  background: #f3f3f5;
  color: #71717a;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__index {
  background: rgba(255, 255, 255, 0.07);
  color: #a1a8b5;
}

.marcar-pagas-modal__descricao {
  font-size: 14.5px;
  font-weight: 400;
  line-height: 1.38;
  color: #6e6e77;
  min-width: 0;
  overflow-wrap: break-word;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__descricao {
  color: #aeb5c2;
}

.marcar-pagas-modal__valor {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.35;
  color: #111113;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex-shrink: 0;
  text-align: right;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__valor {
  color: #f5f6f8;
}

.marcar-pagas-modal__summary {
  padding: 0 28px;
  flex: 0 0 auto;
}

.marcar-pagas-modal__total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0 4px;
  border-top: 1px solid rgba(17, 24, 39, 0.12);
}

.marcar-pagas-modal--dark .marcar-pagas-modal__total {
  border-top-color: rgba(255, 255, 255, 0.12);
}

.marcar-pagas-modal__total-label {
  font-size: 13.5px;
  font-weight: 500;
  color: #7a7a82;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__total-label {
  color: #9aa2b0;
}

.marcar-pagas-modal__total-valor {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: #111113;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__total-valor {
  color: #ffffff;
}

.marcar-pagas-modal__aviso {
  margin-top: 12px;
  padding: 9px 12px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  line-height: 1.4;
  color: #6e6e77;
  background: #f6f6f8;
  border: 1px solid rgba(17, 24, 39, 0.06);
}

.marcar-pagas-modal--dark .marcar-pagas-modal__aviso {
  color: #aeb5c2;
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.08);
}

.marcar-pagas-modal__aviso-icon {
  flex-shrink: 0;
  color: #8c8c94;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__aviso-icon {
  color: #9aa2b0;
}

.marcar-pagas-modal__actions {
  padding: 20px 28px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex: 0 0 auto;
}

.marcar-pagas-modal__cancel {
  color: #6e6e77;
  font-weight: 600;
  border-radius: 10px;
  padding: 0 14px;
  min-height: 40px;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__cancel {
  color: #cfd5df;
}

.marcar-pagas-modal__submit {
  border-radius: 10px;
  padding: 0 18px;
  min-height: 40px;
  font-weight: 600;
}

.marcar-pagas-modal__close:focus-visible,
.marcar-pagas-modal__cancel:focus-visible,
.marcar-pagas-modal__submit:focus-visible {
  outline: 3px solid rgba(63, 81, 181, 0.42);
  outline-offset: 2px;
}

.marcar-pagas-modal--dark .marcar-pagas-modal__close:focus-visible,
.marcar-pagas-modal--dark .marcar-pagas-modal__cancel:focus-visible,
.marcar-pagas-modal--dark .marcar-pagas-modal__submit:focus-visible {
  outline-color: rgba(165, 180, 252, 0.72);
}

@media (max-width: 520px) {
  .marcar-pagas-modal__header {
    padding: 22px 20px 16px;
  }

  .marcar-pagas-modal__title {
    font-size: 22px;
  }

  .marcar-pagas-modal__body,
  .marcar-pagas-modal__summary {
    padding-left: 20px;
    padding-right: 20px;
  }

  .marcar-pagas-modal__row {
    gap: 12px;
    padding: 12px 0;
  }

  .marcar-pagas-modal__item-main {
    gap: 10px;
  }

  .marcar-pagas-modal__actions {
    padding: 16px 20px 20px;
    flex-direction: column-reverse;
    align-items: stretch;
  }

  .marcar-pagas-modal__actions :deep(.q-btn),
  .marcar-pagas-modal__cancel,
  .marcar-pagas-modal__submit {
    width: 100%;
    margin-left: 0;
  }
}
</style>
