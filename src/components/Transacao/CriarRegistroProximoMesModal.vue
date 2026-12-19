<template>
  <q-dialog
    v-model="localModelValue"
    :persistent="loading"
    backdrop-filter="brightness(60%)"
    @hide="aoEsconderModal"
  >
    <q-card
      class="replicar-modal"
      :class="{ 'replicar-modal--dark': $q.dark.isActive }"
    >
      <q-card-section class="replicar-modal__header row items-start no-wrap q-pb-sm">
        <div class="col q-pr-sm">
          <div class="text-h6 text-bold replicar-modal__title">Replicar registros</div>
          <div class="text-caption replicar-modal__subtitle q-mt-xs">
            {{ subtituloContexto }}
          </div>
        </div>
        <q-btn
          icon="close"
          flat
          round
          dense
          :disable="loading"
          aria-label="Fechar"
          v-close-popup
        />
      </q-card-section>

      <q-separator class="replicar-modal__separator" />

      <q-form class="replicar-modal__form" @submit.prevent="handleCriarRegistroProximoMes">
        <q-card-section class="replicar-modal__body q-gutter-y-md">
          <!-- Seleção de duração (atalhos + seletor completo 1 a 18 meses) -->
          <div class="replicar-section">
            <div class="replicar-section__label q-mb-sm">
              Por quantos meses deseja replicar?
            </div>

            <div class="preset-grid" role="group" aria-label="Atalhos de duração em meses">
              <q-btn
                v-for="meses in ATALHOS_MESES_REPLICACAO"
                :key="meses"
                unelevated
                no-caps
                :icon="quantidadeMeses === meses ? 'check' : undefined"
                :label="meses === 1 ? '1 mês' : `${meses} meses`"
                class="preset-chip"
                :class="{ 'preset-chip--active': quantidadeMeses === meses }"
                :aria-pressed="quantidadeMeses === meses"
                @click="quantidadeMeses = meses"
              />
            </div>

            <q-select
              v-model="quantidadeMeses"
              :options="opcoesQuantidadeMeses"
              outlined
              rounded
              dense
              emit-value
              map-options
              behavior="menu"
              label="Quantidade exata (1 a 18 meses)"
              class="q-mt-md replicar-select"
            />
          </div>

          <!-- Mês inicial automático + editor expansível discreto -->
          <div class="inicio-wrapper">
            <div class="inicio-row">
              <div class="inicio-row__text">
                <q-icon name="calendar_today" size="16px" class="inicio-row__icon" />
                <span>Iniciando em <strong>{{ inicioExtenso }}</strong></span>
              </div>

              <q-btn
                flat
                dense
                no-caps
                :icon="editorInicioAberto ? 'close' : 'edit_calendar'"
                :label="editorInicioAberto ? 'Fechar' : 'Alterar mês inicial'"
                class="inicio-toggle-btn"
                :aria-expanded="editorInicioAberto"
                aria-controls="replicar-inicio-editor"
                @click="editorInicioAberto = !editorInicioAberto"
              />
            </div>

            <q-slide-transition :duration="prefersReducedMotion ? 0 : 240">
              <div
                v-show="editorInicioAberto"
                id="replicar-inicio-editor"
                class="inicio-editor"
              >
                <div class="inicio-editor__grid">
                  <InputSelectMes
                    v-model:model-value="periodoInicial.mes"
                    label="Mês inicial"
                    outlined
                    :styled="selectStyled"
                    class="inicio-editor__field"
                  />
                  <InputSelectAno
                    v-model:model-value="periodoInicial.ano"
                    label="Ano inicial"
                    outlined
                    :styled="selectStyled"
                    class="inicio-editor__field"
                  />
                </div>

                <div v-if="inicioPersonalizado" class="row justify-end q-mt-xs">
                  <q-btn
                    flat
                    dense
                    no-caps
                    size="sm"
                    icon="restart_alt"
                    label="Usar próximo mês"
                    color="primary"
                    @click="restaurarProximoMes"
                  />
                </div>
              </div>
            </q-slide-transition>
          </div>

          <!-- Card de resumo dinâmico do período -->
          <section
            class="replicar-resumo"
            :class="{ 'replicar-resumo--dark': $q.dark.isActive }"
            aria-live="polite"
          >
            <div class="replicar-resumo__top">
              <div class="replicar-resumo__eyebrow">
                <q-icon name="event_repeat" size="22px" class="replicar-resumo__icon" />
                <span>Período de replicação</span>
              </div>
              <span class="replicar-resumo__badge">{{ resumo.badge }}</span>
            </div>

            <div class="replicar-resumo__periodo">{{ resumo.periodo }}</div>
            <div class="replicar-resumo__detalhe">{{ resumo.detalhe }}</div>
          </section>

          <!-- Bloco explicativo -->
          <section
            class="replicar-info"
            :class="{ 'replicar-info--dark': $q.dark.isActive }"
          >
            <div class="replicar-info__title">
              <q-icon name="info_outline" size="18px" />
              <span>Como funciona a replicação</span>
            </div>
            <ul class="replicar-info__list">
              <li>
                <strong>Cópia completa:</strong> mantém descrição, valor e categoria em cada mês
                do período (incluindo vínculo de despesas agrupadas).
              </li>
              <li>
                <strong>Lançamentos independentes:</strong> editar ou excluir um mês futuro depois
                não altera os outros meses.
              </li>
              <li>
                <strong>Sem duplicatas:</strong> se o mês já possuir um registro com mesma
                descrição e categoria, o valor dele é atualizado em vez de criar uma cópia
                duplicada.
              </li>
            </ul>
          </section>
        </q-card-section>

        <q-separator class="replicar-modal__separator" />

        <q-card-actions class="replicar-modal__actions row items-center justify-between">
          <q-btn
            flat
            no-caps
            label="Cancelar"
            class="replicar-modal__cancel"
            :disable="loading"
            v-close-popup
          />
          <q-btn
            unelevated
            rounded
            no-caps
            color="primary"
            icon="content_copy"
            :label="labelBotaoConfirmar"
            type="submit"
            :loading="loading"
            :disable="loading || props.idsTransacao.length === 0"
            class="replicar-modal__submit"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import type { TipoCategoriaETransacao } from 'src/Model/Categoria';
import type { MesAno } from 'src/Model/Transacao';
import replicarTransacoesPorPeriodo from 'src/services/ReplicarTranscoes';
import { useGerenciamentoMensalStore } from 'src/stores/GerenciamentoMensal-store';
import InputSelectMes from 'src/components/Inputs/InputSelectMes.vue';
import InputSelectAno from 'src/components/Inputs/InputSelectAno.vue';
import {
  ATALHOS_MESES_REPLICACAO,
  calcularPeriodoFinalReplicacao,
  calcularProximoMes,
  formatarMesAnoExtenso,
  formatarRegistrosSelecionados,
  gerarOpcoesQuantidadeMeses,
  gerarResumoReplicacao,
} from 'src/helpers/ReplicarTransacaoHelper.mjs';

interface Props {
  modelValue: boolean;
  idsTransacao: string[];
  tipoCategoriaTransacao: TipoCategoriaETransacao;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'closeModal'): void;
  (e: 'replicado', payload: { periodoInicial: Date; periodoFinal: Date }): void;
}>();

const $q = useQuasar();
const useGerenciamentoMensal = useGerenciamentoMensalStore();

const selectStyled = { dense: true, filled: false, rounded: true, borderless: false };
const loading = ref(false);
const quantidadeMeses = ref(1);
const editorInicioAberto = ref(false);
const periodoInicial = ref<MesAno>(calcularProximoMes(useGerenciamentoMensal.mesAtual));
const prefersReducedMotion = ref(false);
let reducedMotionMediaQuery: MediaQueryList | undefined;

const localModelValue = computed({
  get: () => props.modelValue,
  set: (valor: boolean) => emit('update:modelValue', valor),
});

const proximoMesPadrao = computed<MesAno>(() =>
  calcularProximoMes(useGerenciamentoMensal.mesAtual),
);

const inicioPersonalizado = computed(
  () =>
    periodoInicial.value.mes !== proximoMesPadrao.value.mes ||
    periodoInicial.value.ano !== proximoMesPadrao.value.ano,
);

const inicioExtenso = computed(() => formatarMesAnoExtenso(periodoInicial.value));

const subtituloContexto = computed(() => {
  const selecionados = formatarRegistrosSelecionados(
    props.idsTransacao.length,
    props.tipoCategoriaTransacao,
  );
  const mesOrigem = formatarMesAnoExtenso(useGerenciamentoMensal.mesAtual);
  return mesOrigem ? `${selecionados} em ${mesOrigem}` : selecionados;
});

const opcoesQuantidadeMeses = computed(() => gerarOpcoesQuantidadeMeses(periodoInicial.value));

const resumo = computed(() =>
  gerarResumoReplicacao({
    periodoInicial: periodoInicial.value,
    quantidadeMeses: quantidadeMeses.value,
    quantidadeRegistros: props.idsTransacao.length,
    tipoTransacao: props.tipoCategoriaTransacao,
  }),
);

const labelBotaoConfirmar = computed(() =>
  quantidadeMeses.value === 1
    ? 'Replicar por 1 mês'
    : `Replicar por ${quantidadeMeses.value} meses`,
);

watch(
  () => props.modelValue,
  (abrirModal) => {
    if (abrirModal) {
      inicializarModal();
    }
  },
);

onMounted(() => {
  reducedMotionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  prefersReducedMotion.value = reducedMotionMediaQuery.matches;
  reducedMotionMediaQuery.addEventListener('change', atualizarPreferenciaDeMovimento);
});

onBeforeUnmount(() => {
  reducedMotionMediaQuery?.removeEventListener('change', atualizarPreferenciaDeMovimento);
});

function atualizarPreferenciaDeMovimento(event: MediaQueryListEvent) {
  prefersReducedMotion.value = event.matches;
}

function inicializarModal() {
  quantidadeMeses.value = 1;
  editorInicioAberto.value = false;
  restaurarProximoMes();
}

function restaurarProximoMes() {
  const proximo = calcularProximoMes(useGerenciamentoMensal.mesAtual);
  periodoInicial.value = { mes: proximo.mes, ano: proximo.ano };
}

function aoEsconderModal() {
  editorInicioAberto.value = false;
  emit('closeModal');
}

function closeModal() {
  localModelValue.value = false;
}

async function handleCriarRegistroProximoMes() {
  if (loading.value || props.idsTransacao.length === 0) return;

  const periodoFinalMesAno = calcularPeriodoFinalReplicacao(
    periodoInicial.value,
    quantidadeMeses.value,
  );
  const dataInicial = new Date(periodoInicial.value.ano, periodoInicial.value.mes - 1, 1);
  const dataFinal = new Date(periodoFinalMesAno.ano, periodoFinalMesAno.mes - 1, 1);

  try {
    loading.value = true;
    await replicarTransacoesPorPeriodo(
      props.idsTransacao,
      dataInicial,
      dataFinal,
      props.tipoCategoriaTransacao,
    );
    emit('replicado', { periodoInicial: dataInicial, periodoFinal: dataFinal });
    closeModal();
  } catch {
    // O serviço já exibe a notificação de erro; mantemos a modal aberta para nova tentativa.
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.replicar-modal {
  display: flex;
  flex-direction: column;
  width: min(610px, calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  border-radius: 18px;
  overflow: hidden;
  border: 1px solid rgba(45, 55, 72, 0.12);
}

.replicar-modal__form {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
}

.replicar-modal--dark {
  background: #1a1b20;
  border-color: rgba(255, 255, 255, 0.1);
}

.replicar-modal__header {
  padding: 20px 24px 14px;
  flex: 0 0 auto;
}

.replicar-modal__title {
  color: #1f2937;
  line-height: 1.25;
}

.replicar-modal--dark .replicar-modal__title {
  color: #f3f4f6;
}

.replicar-modal__subtitle {
  color: #6b7280;
  font-size: 13px;
}

.replicar-modal--dark .replicar-modal__subtitle {
  color: #a3abb8;
}

.replicar-modal__separator {
  opacity: 0.55;
}

.replicar-modal__body {
  padding: 20px 24px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.replicar-section__label {
  font-size: 14px;
  font-weight: 700;
  color: #1f2937;
}

.replicar-modal--dark .replicar-section__label {
  color: #f3f4f6;
}

.preset-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.preset-chip {
  min-height: 36px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #4b5563;
  background: #f3f4f6;
  border: 1px solid rgba(75, 85, 99, 0.22);
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease;
}

.preset-chip:hover {
  background: rgba(63, 81, 181, 0.1);
  border-color: rgba(63, 81, 181, 0.35);
}

.preset-chip--active {
  color: var(--q-primary);
  background: rgba(63, 81, 181, 0.12);
  border-color: rgba(63, 81, 181, 0.5);
}

.replicar-modal--dark .preset-chip {
  color: #d1d5db;
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.16);
}

.replicar-modal--dark .preset-chip:hover {
  background: rgba(120, 136, 255, 0.14);
  border-color: rgba(151, 163, 255, 0.4);
}

.replicar-modal--dark .preset-chip--active {
  color: #c7d2fe;
  background: rgba(76, 68, 231, 0.24);
  border-color: rgba(129, 140, 248, 0.72);
}

.preset-chip:focus-visible,
.inicio-toggle-btn:focus-visible,
.replicar-modal__cancel:focus-visible,
.replicar-modal__submit:focus-visible {
  outline: 3px solid rgba(63, 81, 181, 0.42);
  outline-offset: 2px;
}

.replicar-modal--dark .preset-chip:focus-visible,
.replicar-modal--dark .inicio-toggle-btn:focus-visible,
.replicar-modal--dark .replicar-modal__cancel:focus-visible,
.replicar-modal--dark .replicar-modal__submit:focus-visible {
  outline-color: rgba(165, 180, 252, 0.72);
}

.inicio-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.inicio-row__text {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #4b5563;
}

.inicio-row__icon {
  color: #6b7280;
}

.replicar-modal--dark .inicio-row__text {
  color: #d1d5db;
}

.replicar-modal--dark .inicio-row__icon {
  color: #9ca3af;
}

.inicio-toggle-btn {
  color: var(--q-primary);
  font-weight: 600;
  font-size: 13px;
  border-radius: 8px;
  padding: 2px 8px;
}

.replicar-modal--dark .inicio-toggle-btn {
  color: #93a0ff;
}

.inicio-editor {
  margin-top: 10px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(63, 81, 181, 0.045);
  border: 1px solid rgba(63, 81, 181, 0.14);
}

.replicar-modal--dark .inicio-editor {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.12);
}

.inicio-editor__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 10px;
}

.inicio-editor__field {
  min-width: 0;
}

.replicar-resumo {
  padding: 16px 18px;
  border-radius: 14px;
  background: rgba(63, 81, 181, 0.07);
  border: 1px solid rgba(63, 81, 181, 0.24);
}

.replicar-resumo--dark {
  background: rgba(76, 68, 231, 0.16);
  border-color: rgba(129, 140, 248, 0.42);
}

.replicar-resumo__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.replicar-resumo__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--q-primary);
}

.replicar-resumo--dark .replicar-resumo__eyebrow {
  color: #c7d2fe;
}

.replicar-resumo__icon {
  color: var(--q-primary);
}

.replicar-resumo--dark .replicar-resumo__icon {
  color: #a5b4fc;
}

.replicar-resumo__badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--q-primary);
  background: rgba(63, 81, 181, 0.14);
  border: 1px solid rgba(63, 81, 181, 0.26);
  white-space: nowrap;
}

.replicar-resumo--dark .replicar-resumo__badge {
  color: #e0e7ff;
  background: rgba(99, 102, 241, 0.28);
  border-color: rgba(165, 180, 252, 0.45);
}

.replicar-resumo__periodo {
  margin-top: 8px;
  font-size: 19px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: #1e293b;
}

.replicar-resumo--dark .replicar-resumo__periodo {
  color: #ffffff;
}

.replicar-resumo__detalhe {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.45;
  color: #475569;
}

.replicar-resumo--dark .replicar-resumo__detalhe {
  color: #d1d5db;
}

.replicar-info {
  padding: 14px 16px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid rgba(100, 116, 139, 0.2);
}

.replicar-info--dark {
  background: rgba(255, 255, 255, 0.03);
  border-color: rgba(255, 255, 255, 0.12);
}

.replicar-info__title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #334155;
}

.replicar-info--dark .replicar-info__title {
  color: #e5e7eb;
}

.replicar-info__list {
  margin: 8px 0 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12.5px;
  line-height: 1.45;
  color: #475569;
}

.replicar-info--dark .replicar-info__list {
  color: #b4bcc8;
}

.replicar-modal__actions {
  padding: 14px 24px 18px;
  gap: 10px;
  flex: 0 0 auto;
}

.replicar-modal__cancel {
  color: #4b5563;
  font-weight: 600;
}

.replicar-modal--dark .replicar-modal__cancel {
  color: #d1d5db;
}

.replicar-modal__submit {
  padding: 0 20px;
  min-height: 40px;
  font-weight: 600;
}

@media (max-width: 520px) {
  .replicar-modal__header,
  .replicar-modal__body,
  .replicar-modal__actions {
    padding-left: 16px;
    padding-right: 16px;
  }

  .inicio-toggle-btn {
    margin-left: -8px;
  }

  .replicar-resumo__eyebrow {
    font-size: 10.5px;
    letter-spacing: 0.04em;
  }

  .inicio-editor__grid {
    grid-template-columns: 1fr;
  }

  .replicar-resumo__periodo {
    font-size: 17px;
  }

  .replicar-modal__actions {
    flex-direction: column-reverse;
    align-items: stretch;
  }

  .replicar-modal__actions :deep(.q-btn) {
    width: 100%;
    margin-left: 0;
  }

  .replicar-modal__cancel,
  .replicar-modal__submit {
    width: 100%;
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .preset-chip {
    transition-duration: 0.01ms;
  }
}
</style>
