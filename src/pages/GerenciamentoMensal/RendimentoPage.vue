<template>
  <!--Tabela que mostra os rendimentos-->
  <div class="row justify-center q-mb-lg">
    <q-table
      title="Recebimentos"
      class="tabela-transacao"
      :rows="rendimentos"
      :columns="rendimentosColumns"
      :filter="filter"
      row-key="id"
      color="primary"
      flat
      v-model:pagination="pagination"
      :rows-per-page-options="[$q.screen.gt.xs ? 7 : 5, 9, 12, 15, 18, 21]"
      :loading="useGerenciamentoMensal.loading"
      selection="multiple"
      v-model:selected="registrosSelecionados"
    >
      <template v-slot:top-left>
        <q-input
          outlined
          rounded
          dense
          clearable
          debounce="200"
          placeholder="Buscar por descrição..."
          color="primary"
          v-model="filter"
          class="tabela-transacao__busca"
        >
          <template v-slot:prepend>
            <q-icon name="search" size="18px" />
          </template>
        </q-input>
      </template>

      <template v-slot:top-right>
        <section class="tabela-transacao__acoes">
          <q-btn
            v-if="existeRegistroSelecionados && compartilhamentoStore.podeEditar"
            unelevated
            no-caps
            color="primary"
            icon="date_range"
            :label="$q.screen.gt.xs ? 'Replicar' : undefined"
            class="fm-btn-primario"
            @click="() => enviarRegistrosSelecionadosParaProximoMes()"
          >
            <q-tooltip>Replicar para próximos meses</q-tooltip>
          </q-btn>
          <q-btn
            v-if="existeRegistroSelecionados && compartilhamentoStore.podeEditar"
            unelevated
            no-caps
            color="negative"
            icon="delete_outline"
            :label="$q.screen.gt.xs ? 'Excluir' : undefined"
            class="fm-btn-primario"
            @click="() => excluirRegistrosSelecionados()"
          >
            <q-tooltip>Excluir selecionados</q-tooltip>
          </q-btn>
          <q-btn
            v-if="existeRegistroSelecionados === false && compartilhamentoStore.podeEditar"
            unelevated
            no-caps
            color="primary"
            icon="add"
            :label="$q.screen.gt.xs ? 'Novo rendimento' : undefined"
            class="fm-btn-primario"
            @click="() => abriModalAdicionar()"
            :loading="useGerenciamentoMensal.loading"
          >
            <q-tooltip v-if="!$q.screen.gt.xs">Novo rendimento</q-tooltip>
          </q-btn>
        </section>
      </template>

      <template v-slot:header-selection="scope">
        <q-checkbox dense v-model="scope.selected" />
      </template>

      <template v-slot:body="props">
        <q-tr :props="props">
          <q-td key="selecao" auto-width>
            <q-checkbox dense v-model="props.selected" />
          </q-td>

          <q-td key="categoriaNome" :props="props" class="no-pointer-events">
            <span class="fm-categoria-item">
              <span class="fm-categoria-dot fm-categoria-dot--rendimento" aria-hidden="true" />
              <span>{{ props.row.categoriaNome }}</span>
            </span>
          </q-td>
          <q-td key="Descricao" :props="props" class="no-pointer-events fm-celula-descricao">
            {{ props.row.descricao?.trim() }}
          </q-td>

          <!-- Editar Valor -->
          <q-td
            key="valor"
            :props="props"
            :class="compartilhamentoStore.podeEditar ? 'cursor-pointer' : ''"
          >
            <span class="fm-valor-celula">
              <q-icon
                v-if="compartilhamentoStore.podeEditar"
                name="edit"
                size="14px"
                class="fm-valor-celula__edit-icon"
              />
              <ValorPadraoBR :valor="props.row.valor" />
            </span>
            <q-popup-edit
              v-if="compartilhamentoStore.podeEditar"
              v-model.number="props.row.valor"
              buttons
              label-set="Alterar"
              label-cancel="Fechar"
              @save="(value) => alterarValor(props.row.id, value)"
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
                :rules="[(val) => scope.validate(val) || 'Dite um valor valido!']"
                @keyup.enter="scope.set"
              />
            </q-popup-edit>
          </q-td>
          <!-- Ações -->
          <q-td :props="props" key="acoes">
            <section
              class="fm-acoes-linha"
              v-if="$q.screen.gt.xs && compartilhamentoStore.podeEditar"
            >
              <q-btn
                flat
                round
                dense
                size="sm"
                class="fm-acao-btn fm-acao-btn--editar"
                icon="edit"
                aria-label="Editar rendimento"
                @click="abriModalEditarRendimento(props.row)"
              >
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn
                flat
                round
                dense
                size="sm"
                class="fm-acao-btn fm-acao-btn--excluir"
                icon="delete_outline"
                aria-label="Excluir rendimento"
                @click="excluirRendimento(props.row.id)"
              >
                <q-tooltip>Excluir</q-tooltip>
              </q-btn>
            </section>
            <section
              class="fm-acoes-linha"
              v-else-if="!$q.screen.gt.xs && compartilhamentoStore.podeEditar"
            >
              <q-btn
                flat
                round
                dense
                size="sm"
                class="fm-acao-btn"
                icon="more_vert"
                aria-label="Ações do rendimento"
              >
                <q-menu auto-close>
                  <q-list bordered separator style="min-width: 150px">
                    <q-item clickable v-ripple @click="abriModalEditarRendimento(props.row)">
                      <q-item-section class="text-weight-medium">Editar</q-item-section>
                      <q-item-section avatar>
                        <q-icon size="sm" color="primary" name="edit" />
                      </q-item-section>
                    </q-item>
                    <q-item clickable v-ripple @click="excluirRendimento(props.row.id)">
                      <q-item-section class="text-weight-medium">Excluir</q-item-section>
                      <q-item-section avatar>
                        <q-icon size="sm" color="negative" name="delete_outline" />
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </section>
            <div v-else class="text-grey-6 text-caption">Somente leitura</div>
          </q-td>
        </q-tr>
      </template>

      <template v-slot:no-data>
        <div class="fm-tabela-vazio">
          <q-icon name="trending_up" color="grey-6" size="28px" />
          <span>Nenhum rendimento cadastrado neste mês.</span>
        </div>
      </template>
    </q-table>
  </div>

  <!--Modal Adicionar/Editar Rendimento-->
  <TransacaoBaseModal
    v-model:model-value="abriModal"
    :transacao="rendimentoEdit"
    titulo-add="Adicionar Rendimento"
    titulo-edit="Editar Rendimento"
    @on-submit-add="adicionarRendimento"
    @on-submit-edit="editarRendimento"
    :tipo-categoria-transacao="TipoCategoriaETransacao.Rendimento"
    :loading="useGerenciamentoMensal.loading"
    :eh-edicao="ehEdicao"
  />

  <CriarRegistroProximoMesModal
    v-model:model-value="abriModalCriarRegistroProximoMes"
    :ids-transacao="obterIdsRegistrosSelecionados"
    :tipo-categoria-transacao="TipoCategoriaETransacao.Rendimento"
    @replicado="aoReplicarRegistros"
  />
</template>

<script setup lang="ts">
import ValorPadraoBR from 'src/components/ValorPadraoBR.vue';
import TransacaoBaseModal from 'src/components/Transacao/TransacaoBaseModal.vue';
import CriarRegistroProximoMesModal from 'src/components/Transacao/CriarRegistroProximoMesModal.vue';

import type { RendimentosCreate, RendimentosResult } from 'src/Model/Transacao';
import { TipoCategoriaETransacao } from 'src/Model/Categoria';

import getRendimentoService from 'src/services/transacao/RendimentoService';
import { obterAcumuladoMensalReport } from 'src/services/AcumuladoMensalService';
import { useGerenciamentoMensalStore } from 'src/stores/GerenciamentoMensal-store';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { computed, onMounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { periodoAbrangeMes } from 'src/helpers/ReplicarTransacaoHelper.mjs';

// services
const rendimentoService = getRendimentoService();
const $q = useQuasar();

// Variaveis

const filter = ref('');
const abriModal = ref(false);
const ehEdicao = ref(false);
const rendimentoEdit = ref<RendimentosCreate>({} as RendimentosCreate);
const rendimentosColumns: any[] = [
  {
    name: 'categoriaNome',
    field: 'categoriaNome',
    label: 'Categoria',
    align: 'left',
  },
  {
    name: 'Descricao',
    field: 'descricao',
    label: 'Descrição',
    format: (val: string) => `${val.trim()}`,
    align: 'left',
  },
  {
    name: 'valor',
    label: 'Valor',
    field: 'valor',
    align: 'right',
    format: (val: number) =>
      val ? val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '',
    sortable: true,
    sort: (a: any, b: any) => parseInt(a, 10) - parseInt(b, 10),
  },
  {
    name: 'acoes',
    field: 'acoes',
    label: 'Ações',
    align: 'right',
  },
];
const rendimentos = ref<RendimentosResult[]>([]);
const pagination = ref({
  rowsPerPage: $q.screen.gt.xs ? 7 : 5,
});

// stores
const useGerenciamentoMensal = useGerenciamentoMensalStore();
const compartilhamentoStore = useCompartilhamentoStore();

// Methods Lifecycle
onMounted(async () => {
  await getReportAcumulado();
});

watch(
  useGerenciamentoMensal.mesAtual,
  () => {
    getReportAcumulado();
  },
  { deep: true },
);

async function getReportAcumulado() {
  useGerenciamentoMensal.setLoading(true);
  const report = await obterAcumuladoMensalReport(
    useGerenciamentoMensal.mesAtual.ano,
    useGerenciamentoMensal.mesAtual.mes,
    TipoCategoriaETransacao.Rendimento,
  );
  useGerenciamentoMensal.setAcumuladoMensal(report);
  rendimentos.value = report.rendimentos ?? [];
  useGerenciamentoMensal.setLoading(false);
}

async function adicionarRendimento(rendimentoCreate: RendimentosCreate) {
  rendimentoCreate.ano = useGerenciamentoMensal.mesAtual.ano;
  rendimentoCreate.mes = useGerenciamentoMensal.mesAtual.mes;

  await rendimentoService.create(rendimentoCreate);
  abriModal.value = false;
  getReportAcumulado();
}

async function editarRendimento(rendimentoUpdate: RendimentosCreate) {
  await rendimentoService.update(rendimentoUpdate);
  fecharModal();
  getReportAcumulado();
}

function excluirRendimento(id: string) {
  $q.dialog({
    message: 'Deseja realmente excluir esse rendimento?',
    cancel: true,
    persistent: false,
  }).onOk(() => {
    rendimentoService.delete(id).then(() => {
      getReportAcumulado();
    });
  });
}

function abriModalEditarRendimento(rendimento: RendimentosResult) {
  rendimentoEdit.value.categoriaId = rendimento.categoriaId;
  rendimentoEdit.value.categoriaNome = rendimento.categoriaNome;
  rendimentoEdit.value.id = rendimento.id;
  rendimentoEdit.value.descricao = rendimento.descricao;
  rendimentoEdit.value.valor = rendimento.valor;
  abriModalAdicionar(true);
}

async function alterarValor(id: string, valor: number) {
  try {
    const result = await rendimentoService.updateValor(id, valor);
    useGerenciamentoMensal.setAcumuladoMensal(result.reportAcumulado);
  } catch {
    await getReportAcumulado();
  }
}

function abriModalAdicionar(isEdit = false) {
  abriModal.value = true;
  ehEdicao.value = isEdit;
}

function fecharModal() {
  abriModal.value = false;
  ehEdicao.value = false;
  rendimentoEdit.value = {} as RendimentosCreate;
}

// Ações de seleção de registros

const registrosSelecionados = ref<RendimentosResult[]>([]);
const abriModalCriarRegistroProximoMes = ref(false);

function excluirRegistrosSelecionados() {
  const registros = registrosSelecionados.value.length;
  const mensagemRegistros =
    registros === 1
      ? `Deseja realmente excluir o registro selecionado?`
      : `Deseja realmente excluir os ${registros} registros selecionados?`;
  $q.dialog({
    message: mensagemRegistros,
    cancel: true,
    persistent: false,
  }).onOk(() => {
    const ids = obterIdsRegistrosSelecionados.value;
    useGerenciamentoMensal.setLoading(true);
    rendimentoService.deleteMany(ids).then(() => {
      getReportAcumulado();
    });
    useGerenciamentoMensal.setLoading(false);
    registrosSelecionados.value = [];
  });
}

function enviarRegistrosSelecionadosParaProximoMes() {
  abriModalCriarRegistroProximoMes.value = true;
}

async function aoReplicarRegistros(payload: { periodoInicial: Date; periodoFinal: Date }) {
  registrosSelecionados.value = [];
  if (periodoAbrangeMes(payload.periodoInicial, payload.periodoFinal, useGerenciamentoMensal.mesAtual)) {
    await getReportAcumulado();
  }
}

const obterIdsRegistrosSelecionados = computed(() => {
  const ids = registrosSelecionados.value?.map((x) => x.id!) ?? [];
  return ids;
});

const existeRegistroSelecionados = computed(() => {
  return registrosSelecionados.value.length >= 1;
});
</script>
