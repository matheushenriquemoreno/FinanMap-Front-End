<template>
  <q-td key="selecao">
    <q-checkbox v-if="showSelected && !propsLocal.row.despesaOrigemId" v-model="propsLocal.selected" />
    <q-icon v-else-if="showSelected && propsLocal.row.despesaOrigemId" name="lock" color="grey" size="xs">
      <q-tooltip>Despesas em lote devem ser excluídas individualmente</q-tooltip>
    </q-icon>
  </q-td>

  <q-td
    key="categoriaNome"
    :class="{ 'cursor-pointer': podeAlternarNaLinha }"
    @dblclick="onDuploClique"
    @touchend="onToque"
  >
    <div class="coluna-nome-categoria">
      <q-btn
        v-if="propsLocal.row.ehDespesaAgrupadora"
        size="sm"
        color="primary"
        round
        @click="onExpandClick"
        :icon="propsLocal.expand ? 'arrow_drop_up' : 'arrow_drop_down'"
      >
        <q-tooltip
          v-if="!propsLocal.expand"
          style="font-size: 13px"
          class="bg-dark"
          anchor="top middle"
          self="bottom middle"
          :offset="[10, 10]"
          >Buscar Despesas Agrupadas</q-tooltip
        >
      </q-btn>

      <div class="categoria-texto">
        <q-icon name="arrow_downward" color="red" size="xs" />
        <span>{{ propsLocal.row.categoriaNome }}</span>
      </div>
    </div>
  </q-td>

  <!--
    Duplo clique na célula de categoria ou descrição alterna paga/pendente
    quando `podeAlternarPaga` e `podeEditar` estão ativos. O pill de status
    também permite alternar com um clique direto (e é ignorado pelo handler
    de duplo clique por ser um `<button>`).
  -->
  <q-td
    key="descricao"
    class="coluna-descricao"
    :class="{ 'cursor-pointer': podeAlternarNaLinha }"
    @dblclick="onDuploClique"
    @touchend="onToque"
  >
    <div class="descricao-conteudo">
      <span class="descricao-texto">
        {{ propsLocal.row.descricao }}
        <q-tooltip v-if="podeAlternarPaga && podeEditar">{{
          estaPaga
            ? 'Duplo clique para desmarcar como paga'
            : 'Duplo clique para marcar como paga'
        }}</q-tooltip>
      </span>

      <template v-if="podeAlternarPaga">
        <button
          v-if="podeEditar"
          type="button"
          class="despesa-status-pill"
          :class="exibicaoPaga ? 'despesa-status-pill--paga' : 'despesa-status-pill--pendente'"
          :disabled="carregandoPaga"
          :aria-label="tooltipStatus"
          @click.stop="alternarPagaDespesa"
        >
          <q-spinner-dots v-if="carregandoPaga" size="12px" />
          <q-icon
            v-else
            :name="exibicaoPaga ? 'check_circle' : 'schedule'"
            size="13px"
          />
          <span>{{ exibicaoPaga ? 'Paga' : 'Pendente' }}</span>
          <q-tooltip>{{ tooltipStatus }}</q-tooltip>
        </button>

        <span
          v-else
          class="despesa-status-pill despesa-status-pill--estatico"
          :class="exibicaoPaga ? 'despesa-status-pill--paga' : 'despesa-status-pill--pendente'"
        >
          <q-icon :name="exibicaoPaga ? 'check_circle' : 'schedule'" size="13px" />
          <span>{{ exibicaoPaga ? 'Paga' : 'Pendente' }}</span>
          <q-tooltip>{{ tooltipStatus }}</q-tooltip>
        </span>
      </template>

      <q-badge v-if="propsLocal.row.isParcelado" color="indigo" class="align-middle">
        {{ propsLocal.row.parcelaAtual }}/{{ propsLocal.row.totalParcelas }}
        <q-tooltip>Compra Parcelada</q-tooltip>
      </q-badge>

      <q-icon
        v-if="propsLocal.row.isRecorrente"
        name="autorenew"
        color="deep-orange"
        size="xs"
        class="align-middle cursor-pointer"
      >
        <q-tooltip>Despesa Recorrente</q-tooltip>
      </q-icon>
    </div>
  </q-td>

  <!-- Editar Valor -->
  <q-td
    key="valor"
    :class="podeEditar && !propsLocal.row.despesaOrigemId ? 'cursor-pointer' : ''"
  >
    <span class="despesa-valor" :class="{ 'despesa-valor--paga': exibicaoPaga }">
      <ValorPadraoBR :valor="propsLocal.row.valor" />
    </span>
    <q-popup-edit
      v-if="podeEditar && !propsLocal.row.despesaOrigemId"
      v-model.number="propsLocal.row.valor"
      buttons
      label-set="Alterar"
      label-cancel="Fechar"
      @save="(value) => alterarValor(propsLocal.row.id, value)"
      :validate="(val) => val !== ''"
      v-slot="scope"
    >
      <q-input
        type="number"
        v-model.number="scope.value"
        min="0"
        step="0.01"
        dense
        autofocus
        label="Valor"
        lazy-rules
        prefix="R$ "
        :rules="[(val) => scope.validate(val) || 'Digite um valor valido!']"
        @keyup.enter="scope.set"
      />
    </q-popup-edit>
    <q-tooltip v-if="podeEditar && propsLocal.row.despesaOrigemId">
      Edite através do botão de ação da linha para lote
    </q-tooltip>
  </q-td>

  <!-- Ações -->
  <q-td key="acoes" class="text-center">
    <section class="q-gutter-sm" v-if="$q.screen.gt.xs && podeEditar">
      <q-btn
        v-if="propsLocal.row.ehDespesaAgrupadora"
        style="font-size: 11px"
        round
        size="sm"
        color="secondary"
        icon="list_alt"
        aria-label="Ver despesas agrupadas"
        @click="visualizarAgrupadas"
      >
        <q-tooltip transition-show="scale" transition-hide="scale" class="bg-secondary"
          >Ver despesas agrupadas</q-tooltip
        >
      </q-btn>
      <q-btn
        style="font-size: 11px"
        round
        size="sm"
        color="primary"
        icon="edit_note"
        @click="editarDespesa"
      >
        <q-tooltip transition-show="scale" transition-hide="scale" class="bg-primary"
          >Editar</q-tooltip
        >
      </q-btn>
      <q-btn
        v-if="podeAlternarPaga"
        round
        style="font-size: 11px"
        :color="corBotaoAlternarPaga"
        :icon="estaPaga ? 'undo' : 'check_circle'"
        :loading="carregandoPaga"
        :disable="carregandoPaga"
        @click="alternarPagaDespesa"
      >
        <q-tooltip
          transition-show="scale"
          transition-hide="scale"
          :class="estaPaga ? 'bg-blue-grey-8' : 'bg-positive'"
        >{{ estaPaga ? 'Desmarcar como paga' : 'Marcar como paga' }}</q-tooltip>
      </q-btn>
      <q-btn
        round
        style="font-size: 11px"
        color="red"
        icon="delete_forever"
        @click="excluirDespesa"
      >
        <q-tooltip transition-show="scale" transition-hide="scale" class="bg-red"
          >Excluir</q-tooltip
        >
      </q-btn>
    </section>
    <section class="q-gutter-sm" v-else-if="!$q.screen.gt.xs && podeEditar">
      <q-btn-dropdown round dense color="primary">
        <q-list bordered separator>
          <q-item
            v-if="propsLocal.row.ehDespesaAgrupadora"
            clickable
            v-ripple
            v-close-popup
            @click="visualizarAgrupadas"
          >
            <q-item-section class="text-weight-medium">Ver despesas agrupadas</q-item-section>
            <q-item-section avatar>
              <q-icon size="md" color="secondary" name="list_alt" />
            </q-item-section>
          </q-item>
          <q-item clickable v-ripple v-close-popup @click="editarDespesa">
            <q-item-section class="text-weight-medium">Editar</q-item-section>
            <q-item-section avatar>
              <q-icon size="md" color="primary" name="edit_note" />
            </q-item-section>
          </q-item>
          <q-item
            v-if="podeAlternarPaga"
            clickable
            v-ripple
            v-close-popup
            :disable="carregandoPaga"
            @click="alternarPagaDespesa"
          >
            <q-item-section class="text-weight-medium">{{
              estaPaga ? 'Desmarcar como paga' : 'Marcar como paga'
            }}</q-item-section>
            <q-item-section avatar>
              <q-icon
                size="md"
                :color="corIconeAlternarPagaMobile"
                :name="estaPaga ? 'undo' : 'check_circle'"
              />
            </q-item-section>
          </q-item>
          <q-item clickable v-ripple v-close-popup @click="excluirDespesa">
            <q-item-section class="text-weight-medium">Excluir</q-item-section>
            <q-item-section avatar>
              <q-icon size="md" color="red" name="delete_forever" />
            </q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>
    </section>
    <div v-else class="acoes-somente-leitura">
      <span class="text-grey-6 text-caption">Somente leitura</span>
      <q-btn
        v-if="propsLocal.row.ehDespesaAgrupadora"
        flat
        round
        dense
        size="sm"
        color="primary"
        icon="list_alt"
        aria-label="Ver despesas agrupadas"
        @click="visualizarAgrupadas"
      >
        <q-tooltip>Ver despesas agrupadas</q-tooltip>
      </q-btn>
    </div>
  </q-td>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import ValorPadraoBR from 'src/components/ValorPadraoBR.vue';
import { obterTooltipStatusDespesa } from 'src/helpers/DespesaPagaHelper.mjs';
import type { DespesaResult } from 'src/Model/Transacao';
import type { NamedColor } from 'quasar';
import { computed, ref } from 'vue';

const $q = useQuasar();

// Interface para os dados da linha
interface RowProps {
  key: any;
  row: any;
  rowIndex: number;
  pageIndex: number;
  cols: any;
  colsMap: any;
  selected: boolean;
  expand: boolean; // Este agora vem do controle manual
  color: NamedColor;
  dark?: boolean | null;
  dense: boolean;
  __trClass: string;
  __trStyle?: string;
}

// Props
const props = withDefaults(
  defineProps<{
    props: RowProps;
    showSelected: boolean;
    podeEditar?: boolean;
    // Filhas de uma agrupadora paga aparecem como pagas, mas o `paga` delas
    // não muda e nenhuma chamada à API é feita por elas (só visual).
    agrupadoraPaga?: boolean;
    // Em meses futuros com a preferência desligada, o status de paga e suas
    // ações não existem na linha (o dado `paga` permanece intacto).
    podeAlternarPaga?: boolean;
    carregandoPaga?: boolean;
  }>(),
  {
    podeEditar: true,
    agrupadoraPaga: false,
    podeAlternarPaga: true,
    carregandoPaga: false,
  },
);

const podeAlternarPaga = computed(() => props.podeAlternarPaga !== false);
const podeAlternarNaLinha = computed(
  () => podeAlternarPaga.value && props.podeEditar && !props.carregandoPaga,
);

// `paga` da própria despesa (o que decide qual endpoint chamar) e o que é
// exibido na linha (própria paga OU agrupadora paga, só visual).
const estaPaga = computed(() => props.props.row.paga === true);
const exibicaoPaga = computed(
  () => podeAlternarPaga.value && (estaPaga.value || props.agrupadoraPaga === true),
);

const tooltipStatus = computed(() =>
  obterTooltipStatusDespesa({
    estaPaga: estaPaga.value,
    agrupadoraPaga: props.agrupadoraPaga,
    podeEditar: props.podeEditar,
  }),
);

const corBotaoAlternarPaga = computed(() => {
  if (!estaPaga.value) return 'positive';
  return $q.dark.isActive ? 'blue-grey-5' : 'blue-grey-7';
});

const corIconeAlternarPagaMobile = computed(() => {
  if (!estaPaga.value) return 'positive';
  return $q.dark.isActive ? 'blue-grey-3' : 'blue-grey-7';
});

const propsLocal = computed({
  get() {
    return props.props;
  },
  set(value) {
    emit('update:modelValue', value);
  },
});

// Emits
const emit = defineEmits<{
  (e: 'editar', despesa: DespesaResult): void;
  (e: 'excluir', id: string): void;
  (e: 'alterarValor', id: string, valor: number): void;
  (e: 'expandir', id: string, expand: boolean): void;
  (e: 'visualizarAgrupadas', despesa: DespesaResult): void;
  (e: 'alternarPaga', despesa: DespesaResult): void;
  (e: 'update:modelValue', value: any): void;
}>();

function alterarValor(id: string, valor: number) {
  emit('alterarValor', id, valor);
}

function editarDespesa() {
  emit('editar', props.props.row);
}

function excluirDespesa() {
  emit('excluir', props.props.row.id);
}

function alternarPagaDespesa() {
  if (!podeAlternarPaga.value || !props.podeEditar || props.carregandoPaga) return;
  emit('alternarPaga', props.props.row);
}

// Duplo clique / duplo toque: só na categoria e na descrição. Valor
// (q-popup-edit), checkbox, pill de status, botão de expandir e botões de ação não alternam.
function ignorarToggleDuploClique(event: Event): boolean {
  const target = event.target as HTMLElement | null;
  if (!target) return true;
  return Boolean(
    target.closest('button, input, select, textarea, a, .q-checkbox, .q-popup-edit, .q-field'),
  );
}

function onDuploClique(event: MouseEvent) {
  if (
    !podeAlternarPaga.value ||
    !props.podeEditar ||
    props.carregandoPaga ||
    ignorarToggleDuploClique(event)
  ) {
    return;
  }
  emit('alternarPaga', props.props.row);
}

// `@dblclick` não dispara de forma confiável em toque: dois `touchend` em
// menos de 300 ms na mesma linha equivalem ao duplo clique.
const ultimoToque = ref<{ id: string | null; tempo: number }>({ id: null, tempo: 0 });

function onToque(event: TouchEvent) {
  if (
    !podeAlternarPaga.value ||
    !props.podeEditar ||
    props.carregandoPaga ||
    ignorarToggleDuploClique(event)
  ) {
    return;
  }
  const agora = Date.now();
  const id = props.props.row.id as string;
  if (ultimoToque.value.id === id && agora - ultimoToque.value.tempo < 300) {
    ultimoToque.value = { id: null, tempo: 0 };
    emit('alternarPaga', props.props.row);
  } else {
    ultimoToque.value = { id, tempo: agora };
  }
}

function onExpandClick() {
  propsLocal.value.expand = !propsLocal.value.expand;
  emit('expandir', props.props.row.id, propsLocal.value.expand);
}

function visualizarAgrupadas() {
  emit('visualizarAgrupadas', props.props.row);
}
</script>

<style scoped>
.coluna-nome-categoria {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  column-gap: 8px;
  justify-content: center;
}

.categoria-texto {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
}

.coluna-descricao {
  white-space: normal;
  word-wrap: break-word; /* Para compatibilidade antiga */
  overflow-wrap: break-word; /* Recomendado atualmente */
  max-width: 350px;
  min-width: 180px;
}

.descricao-conteudo {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px 8px;
}

.descricao-texto {
  font-weight: 500;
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
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.12s ease,
    box-shadow 0.18s ease;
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

.despesa-valor {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.despesa-valor--paga {
  color: var(--despesa-paga-valor);
}

.acoes-somente-leitura {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
</style>
