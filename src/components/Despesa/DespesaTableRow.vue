<template>
  <q-td key="categoriaNome" :class="{ 'despesa-paga': exibicaoPaga }">
    <q-checkbox v-if="showSelected && !propsLocal.row.despesaOrigemId" v-model="propsLocal.selected" />
    <q-icon v-else-if="showSelected && propsLocal.row.despesaOrigemId" name="lock" color="grey" size="xs">
      <q-tooltip>Despesas em lote devem ser excluídas individualmente</q-tooltip>
    </q-icon>
  </q-td>

  <q-td
    key="categoriaNome"
    :class="{ 'despesa-paga': exibicaoPaga }"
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

      <div>
        <q-icon name="arrow_downward" color="red" size="xs" />
        {{ propsLocal.row.categoriaNome }}
      </div>
    </div>
  </q-td>

  <!--
    A célula de descrição tinha `no-pointer-events` desde a criação das
    despesas agrupadas (ee773bd), sem nenhum `@click` na linha para justificar.
    Foi removida para o duplo clique funcionar aqui; a seleção continua só
    pelo checkbox e o valor continua editável só pela sua própria célula.
  -->
  <q-td
    key="descricao"
    class="coluna-descricao"
    :class="[{ 'cursor-pointer': podeAlternarPaga }, { 'despesa-paga': exibicaoPaga }]"
    @dblclick="onDuploClique"
    @touchend="onToque"
  >
    <span
      >{{ propsLocal.row.descricao }}
      <q-tooltip v-if="podeAlternarPaga">{{
        estaPaga
          ? 'Duplo clique para desmarcar como paga'
          : 'Duplo clique para marcar como paga'
      }}</q-tooltip>
    </span>
    <template v-if="podeAlternarPaga">
      <q-badge v-if="exibicaoPaga" color="positive" class="q-ml-sm align-middle">
        <q-icon name="check" size="12px" class="q-mr-xs" /> Paga
        <q-tooltip>Despesa paga</q-tooltip>
      </q-badge>
      <q-badge v-else color="grey-7" outline class="q-ml-sm align-middle">
        Pendente
        <q-tooltip>Despesa ainda não paga</q-tooltip>
      </q-badge>
    </template>
    <q-badge v-if="propsLocal.row.isParcelado" color="indigo" class="q-ml-sm align-middle">
      {{ propsLocal.row.parcelaAtual }}/{{ propsLocal.row.totalParcelas }}
      <q-tooltip>Compra Parcelada</q-tooltip>
    </q-badge>
    <q-icon v-if="propsLocal.row.isRecorrente" name="autorenew" color="deep-orange" size="xs" class="q-ml-sm align-middle cursor-pointer">
      <q-tooltip>Despesa Recorrente</q-tooltip>
    </q-icon>
  </q-td>

  <!-- Editar Valor -->
  <q-td
    key="valor"
    :class="[
      podeEditar && !propsLocal.row.despesaOrigemId ? 'cursor-pointer' : '',
      { 'despesa-paga': exibicaoPaga },
    ]"
  >
    <ValorPadraoBR :valor="propsLocal.row.valor" />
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
  <q-td key="acoes" class="text-center" :class="{ 'despesa-paga': exibicaoPaga }">
    <section class="q-gutter-sm" v-if="$q.screen.gt.xs && podeEditar">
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
        :color="estaPaga ? 'grey-7' : 'positive'"
        :icon="estaPaga ? 'undo' : 'check_circle'"
        @click="alternarPagaDespesa"
      >
        <q-tooltip transition-show="scale" transition-hide="scale" :class="estaPaga ? 'bg-grey-7' : 'bg-positive'">{{
          estaPaga ? 'Desmarcar como paga' : 'Marcar como paga'
        }}</q-tooltip>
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
          <q-item clickable v-ripple @click="editarDespesa">
            <q-item-section class="text-weight-medium">Editar</q-item-section>
            <q-item-section avatar>
              <q-icon size="md" color="primary" name="edit_note" />
            </q-item-section>
          </q-item>
          <q-item v-if="podeAlternarPaga" clickable v-ripple @click="alternarPagaDespesa">
            <q-item-section class="text-weight-medium">{{
              estaPaga ? 'Desmarcar como paga' : 'Marcar como paga'
            }}</q-item-section>
            <q-item-section avatar>
              <q-icon
                size="md"
                :color="estaPaga ? 'grey-7' : 'positive'"
                :name="estaPaga ? 'undo' : 'check_circle'"
              />
            </q-item-section>
          </q-item>
          <q-item clickable v-ripple @click="excluirDespesa">
            <q-item-section class="text-weight-medium">Excluir</q-item-section>
            <q-item-section avatar>
              <q-icon size="md" color="red" name="delete_forever" />
            </q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>
    </section>
    <div v-else class="text-grey-6 text-caption">Somente leitura</div>
  </q-td>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import ValorPadraoBR from 'src/components/ValorPadraoBR.vue';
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
const props = defineProps<{
  props: RowProps;
  showSelected: boolean;
  podeEditar?: boolean;
  // Filhas de uma agrupadora paga aparecem como pagas, mas o `paga` delas
  // não muda e nenhuma chamada à API é feita por elas (só visual).
  agrupadoraPaga?: boolean;
  // Em meses futuros com a preferência desligada, o status de paga e suas
  // ações não existem na linha (o dado `paga` permanece intacto).
  podeAlternarPaga?: boolean;
}>();

const { podeEditar = true } = props;

const podeAlternarPaga = computed(() => props.podeAlternarPaga !== false);

// `paga` da própria despesa (o que decide qual endpoint chamar) e o que é
// exibido na linha (própria paga OU agrupadora paga, só visual).
const estaPaga = computed(() => props.props.row.paga === true);
const exibicaoPaga = computed(
  () => podeAlternarPaga.value && (estaPaga.value || props.agrupadoraPaga === true),
);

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
  if (!podeAlternarPaga.value) return;
  emit('alternarPaga', props.props.row);
}

// Duplo clique / duplo toque: só na categoria e na descrição. Valor
// (q-popup-edit), checkbox, botão de expandir e botões de ação não alternam.
function ignorarToggleDuploClique(event: Event): boolean {
  const target = event.target as HTMLElement | null;
  if (!target) return true;
  return Boolean(
    target.closest('button, input, select, textarea, a, .q-checkbox, .q-popup-edit, .q-field'),
  );
}

function onDuploClique(event: MouseEvent) {
  if (!podeAlternarPaga.value || ignorarToggleDuploClique(event)) return;
  emit('alternarPaga', props.props.row);
}

// `@dblclick` não dispara de forma confiável em toque: dois `touchend` em
// menos de 300 ms na mesma linha equivalem ao duplo clique.
const ultimoToque = ref<{ id: string | null; tempo: number }>({ id: null, tempo: 0 });

function onToque(event: TouchEvent) {
  if (!podeAlternarPaga.value || ignorarToggleDuploClique(event)) return;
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
</script>

<style scoped>
.coluna-nome-categoria {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  column-gap: 6px;
  justify-content: center;
}

.coluna-descricao {
  white-space: normal;
  word-wrap: break-word; /* Para compatibilidade antiga */
  overflow-wrap: break-word; /* Recomendado atualmente */
  max-width: 350px;
  min-width: 160px;
}

/* Linha paga: atenuada, no mesmo padrão do card de meta arquivada
   (`meta-card--arquivada`, opacity 0.65). */
.despesa-paga {
  opacity: 0.65;
}
</style>
