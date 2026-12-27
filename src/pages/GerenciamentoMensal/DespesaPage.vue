<template>
  <!--Tabela que mostra os despesas-->
  <div class="row justify-center q-pa-sm q-mb-lg">
    <q-table
      :key="useGerenciamentoMensal.mesAtual.ano + useGerenciamentoMensal.mesAtual.mes"
      title="Despesas"
      class="tabela-transacao"
      :rows="despesas"
      :columns="despesasColumns"
      row-key="id"
      color="primary"
      flat
      bordered
      table-class="text-dark text-center"
      v-model:pagination="pagination"
      :rows-per-page-options="[$q.screen.gt.xs ? 7 : 5, 9, 12, 15, 18, 21]"
      :loading="useGerenciamentoMensal.loading"
      selection="multiple"
      v-model:selected="registrosSelecionados"
    >
      <template v-slot:top-left>
        <q-input
          dense
          debounce="300"
          label="Descrição"
          color="primary"
          v-model="filter"
          class="tabela-transacao__busca"
        >
          <template v-slot:append>
            <q-icon name="search" />
          </template>
        </q-input>
      </template>

      <template v-slot:top-right>
        <!-- Desktop: botões de ação em lote inline, como antes -->
        <section v-if="$q.screen.gt.xs" class="tabela-transacao__acoes">
          <q-btn
            v-if="existeRegistroSelecionados && compartilhamentoStore.podeEditar"
            color="primary"
            icon="date_range"
            @click="() => enviarRegistrosSelecionadosParaProximoMes()"
          />
          <q-btn
            v-if="existeRegistroSelecionados && compartilhamentoStore.podeEditar"
            color="primary"
            icon="delete_forever"
            @click="() => excluirRegistrosSelecionados()"
          />
          <q-btn
            v-if="
              existeRegistroSelecionados &&
              compartilhamentoStore.podeEditar &&
              existeSelecionadaNaoPaga &&
              podeAlternarPaga
            "
            color="primary"
            icon="check_circle"
            @click="() => marcarSelecionadasComoPagas()"
          >
            <q-tooltip>Marcar como pagas</q-tooltip>
          </q-btn>
          <q-btn
            v-if="existeRegistroSelecionados === false && compartilhamentoStore.podeEditar"
            color="primary"
            icon="add"
            @click="() => abriModalAdicionar()"
            :loading="useGerenciamentoMensal.loading"
          />
        </section>
        <!-- Mobile: um único botão de menu com as ações em lote, para os
             três botões não caírem numa segunda linha abaixo da pesquisa -->
        <section
          v-else-if="existeRegistroSelecionados && compartilhamentoStore.podeEditar"
          class="tabela-transacao__acoes"
        >
          <!-- q-btn comum quadrado: o q-btn-dropdown esticava o botão numa
               pílula oval larga por causa da seta do dropdown; o redondo
               (round) foi trocado por quadrado (square) a pedido do usuário -->
          <q-btn square dense flat icon="more_vert">
            <q-menu>
              <q-list bordered separator>
                <q-item
                  clickable
                  v-ripple
                  v-close-popup
                  @click="() => enviarRegistrosSelecionadosParaProximoMes()"
                >
                  <q-item-section class="text-weight-medium"
                    >Enviar para o próximo mês</q-item-section
                  >
                  <q-item-section avatar>
                    <q-icon size="md" color="primary" name="date_range" />
                  </q-item-section>
                </q-item>
                <q-item
                  clickable
                  v-ripple
                  v-close-popup
                  @click="() => excluirRegistrosSelecionados()"
                >
                  <q-item-section class="text-weight-medium">Excluir selecionados</q-item-section>
                  <q-item-section avatar>
                    <q-icon size="md" color="red" name="delete_forever" />
                  </q-item-section>
                </q-item>
                <q-item
                  v-if="existeSelecionadaNaoPaga && podeAlternarPaga"
                  clickable
                  v-ripple
                  v-close-popup
                  @click="() => marcarSelecionadasComoPagas()"
                >
                  <q-item-section class="text-weight-medium">Marcar como pagas</q-item-section>
                  <q-item-section avatar>
                    <q-icon size="md" color="positive" name="check_circle" />
                  </q-item-section>
                </q-item>
            </q-list>
            </q-menu>
          </q-btn>
        </section>
        <!-- Mobile, sem seleção: só o botão de adicionar -->
        <section v-else-if="compartilhamentoStore.podeEditar" class="tabela-transacao__acoes">
          <q-btn
            color="primary"
            icon="add"
            @click="() => abriModalAdicionar()"
            :loading="useGerenciamentoMensal.loading"
          />
        </section>
      </template>

      <template v-slot:header-cell-descricao="props">
        <q-th :props="props" style="width: 350px">
          {{ props.col.label }}
        </q-th>
      </template>

      <template v-slot:body="props">
        <q-tr :props="props" :key="props.row.id" v-if="!props.row?.idDespesaAgrupadora">
          <DespesaTableRow
            :key="props.row.id"
            v-bind:props="props"
            :show-selected="true"
            :pode-editar="compartilhamentoStore.podeEditar"
            :pode-alternar-paga="podeAlternarPaga"
            @editar="abriModalEditarDespesa"
            @excluir="excluir"
            @alterarValor="alterarValor"
            @expandir="buscarDespesasAgrupadas"
            @alternarPaga="alternarPaga"
          />
        </q-tr>
        <!-- região que vai abrir uma nova linha com toda a listagem de despesa da despesa agrupadora -->
        <tr
          v-show="despesasExpandidas.has(props.row.id)"
          v-for="despesa in props.row.despesasFilhas"
          :key="despesa.id!"
          :class="$q.dark.isActive ? 'bg-grey-9' : 'bg-grey-4'"
        >
          <DespesaTableRow
            :key="despesa.id!"
            :props="getPropsRow(props, despesa)"
            :show-selected="false"
            :pode-editar="compartilhamentoStore.podeEditar"
            :pode-alternar-paga="podeAlternarPaga"
            :agrupadora-paga="props.row.paga ?? false"
            @editar="abriModalEditarDespesa"
            @excluir="excluir"
            @alterarValor="(id, valor) => alterarValor(id, valor, true)"
            @alternarPaga="alternarPaga"
          />
        </tr>
      </template>
    </q-table>
  </div>

  <!--Modal Adicionar/Editar -->
  <ModalDespesa
    v-model:model-value="abriModal"
    :transacao="despesaEdit"
    :eh-edicao="ehEdicao"
    titulo-add="Adicionar Despesa"
    titulo-edit="Editar Despesa"
    @on-submit-add="adicionar"
    @on-submit-edit="editar"
    @on-submit-add-lote="adicionarEmLote"
    :tipo-categoria-transacao="TipoCategoriaETransacao.Despesa"
    :loading="despesaservice.loading.value"
    :ano="useGerenciamentoMensal.mesAtual.ano"
    :mes="useGerenciamentoMensal.mesAtual.mes"
  />

  <CriarRegistroProximoMesModal
    v-model:model-value="abriModalCriarRegistroProximoMes"
    :ids-transacao="obterIdsRegistrosSelecionados"
    :tipo-categoria-transacao="TipoCategoriaETransacao.Despesa"
    @replicado="aoReplicarRegistros"
  />
</template>

<script setup lang="ts">
import ModalDespesa from 'src/components/Despesa/ModalCreateUpdateDespesa.vue';
import CriarRegistroProximoMesModal from 'src/components/Transacao/CriarRegistroProximoMesModal.vue';
import DespesaTableRow from 'src/components/Despesa/DespesaTableRow.vue';
import type { DespesaCreate, DespesaResult, LancarDespesaLoteDTO, AtualizarLoteDespesaDTO } from 'src/Model/Transacao';
import { ModificadorLote } from 'src/Model/Transacao';
import { TipoCategoriaETransacao } from 'src/Model/Categoria';
import { obterAcumuladoMensalReport } from 'src/services/AcumuladoMensalService';
import { useGerenciamentoMensalStore } from 'src/stores/GerenciamentoMensal-store';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { useUsuarioPreferenciasStore } from 'src/stores/usuario-preferencias-store';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import getDespesaService from 'src/services/transacao/DespesaService';
import { periodoAbrangeMes } from 'src/helpers/ReplicarTransacaoHelper.mjs';
import {
  filtrarDespesasNaoPagasSelecionadas,
  podeMarcarPagaNoPeriodo,
} from 'src/helpers/DespesaPagaHelper.mjs';
import GerenciamentoMensalPageIndex from './GerenciamentoMensalPageIndex.vue';

// services
const despesaservice = getDespesaService();
const $q = useQuasar();

// Variaveis
const filter = ref('');
const abriModal = ref(false);
const ehEdicao = ref(false);
const despesaEdit = ref<DespesaResult>({} as DespesaResult);

// Controle manual do estado de expansão
const despesasExpandidas = ref<Set<string>>(new Set());

const despesasColumns: any[] = [
  {
    name: 'categoriaNome',
    field: 'categoriaNome',
    label: 'Categoria',
    align: 'center',
  },
  {
    name: 'descricao',
    field: 'descricao',
    label: 'Descrição',
    format: (val: string) => `${val.trim()}`,
    align: 'center',
  },
  {
    name: 'valor',
    label: 'Valor',
    field: 'valor',
    align: 'center',
    format: (val: number) =>
      val ? val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '',
    sortable: true,
    sort: (a: any, b: any) => parseInt(a, 10) - parseInt(b, 10),
  },
  {
    name: 'acoes',
    field: 'acoes',
    label: 'Ações',
    align: 'center',
  },
];

const despesas = ref<DespesaResult[]>([]);
const pagination = ref({
  rowsPerPage: $q.screen.gt.xs ? 7 : 5,
});

// stores
const useGerenciamentoMensal = useGerenciamentoMensalStore();
const compartilhamentoStore = useCompartilhamentoStore();
const usuarioPreferenciasStore = useUsuarioPreferenciasStore();

// Referência de data reativa para o gate de mês futuro: sem ela, um computed
// avaliado antes da meia-noite ficaria congelado depois da virada do mês.
const INTERVALO_RELOGIO_MS = 60_000;
const dataReferencia = ref(new Date());
let relogioId: ReturnType<typeof setInterval> | null = null;

const podeAlternarPaga = computed(() =>
  podeMarcarPagaNoPeriodo(
    useGerenciamentoMensal.mesAtual,
    usuarioPreferenciasStore.permitirMarcarComoPagaEmMesesFuturos,
    dataReferencia.value,
  ),
);

// Methods Lifecycle
onMounted(async () => {
  relogioId = setInterval(() => {
    dataReferencia.value = new Date();
  }, INTERVALO_RELOGIO_MS);
  await getReportAcumulado();
});

onUnmounted(() => {
  if (relogioId !== null) {
    clearInterval(relogioId);
    relogioId = null;
  }
});

watch(
  useGerenciamentoMensal.mesAtual,
  () => {
    // Limpa as categorias expandidas ao mudar de mês
    despesasExpandidas.value = new Set();
    getReportAcumulado();
  },
  { deep: true },
);

async function getReportAcumulado() {
  useGerenciamentoMensal.setLoading(true);

  try {
    const report = await obterAcumuladoMensalReport(
      useGerenciamentoMensal.mesAtual.ano,
      useGerenciamentoMensal.mesAtual.mes,
      TipoCategoriaETransacao.Despesa,
    );

    useGerenciamentoMensal.setAcumuladoMensal(report);

    const resultDespesas = report.despesas ?? [];

    // O campo `paga` vem do relatório; documentos antigos não o têm.
    // Fallback false = não paga, para não tratar ausência como paga.
    for (const despesa of resultDespesas) {
      despesa.paga = despesa.paga ?? false;
      for (const filha of despesa.despesasFilhas ?? []) {
        filha.paga = filha.paga ?? false;
      }
    }

    const idsExpandidos = Array.from(despesasExpandidas.value);

    for (const despesaId of idsExpandidos) {
      // Verificar se a despesa agrupadora ainda existe
      const despesaAgrupada = resultDespesas.find(
        (d) => d.id === despesaId && d.ehDespesaAgrupadora,
      );
      if (despesaAgrupada) {
        const despesasDaAgrupada = await despesaservice.getDespesasAgrupadas(despesaId);
        for (const filha of despesasDaAgrupada) {
          filha.paga = filha.paga ?? false;
        }
        despesaAgrupada.despesasFilhas = despesasDaAgrupada;
      } else {
        // Remove do conjunto se não existe mais
        despesasExpandidas.value.delete(despesaId);
      }
    }

    // realizo a atribuição da despesa somente no final para ja mostrar a tela pronta, com as despesas agrupadas
    // que foram carregadas anteriormente com todos os dados carregados.
    despesas.value = resultDespesas;
  } catch (error) {
    console.log(error);
  }

  registrosSelecionados.value = [];
  useGerenciamentoMensal.setLoading(false);
}

async function adicionar(despesa: DespesaCreate) {
  despesa.ano = useGerenciamentoMensal.mesAtual.ano;
  despesa.mes = useGerenciamentoMensal.mesAtual.mes;

  await despesaservice.create(despesa);
  abriModal.value = false;
  getReportAcumulado();
}

async function adicionarEmLote(dto: LancarDespesaLoteDTO) {
  await despesaservice.criarEmLote(dto);
  abriModal.value = false;
  getReportAcumulado();
}

function abrirDialogModificadorLote(acao: string, transacao: DespesaResult): Promise<ModificadorLote | null> {
  return new Promise((resolve) => {
    $q.dialog({
      title: `Opções de ${acao} em Lote`,
      message: 'Esta despesa faz parte de um parcelamento ou recorrência. Deseja aplicar a alteração a:',
      options: {
        type: 'radio',
        model: String(ModificadorLote.ApenasEsta),
        items: [
          { label: 'Apenas esta despesa', value: String(ModificadorLote.ApenasEsta) },
          { label: 'Esta e as próximas (futuras)', value: String(ModificadorLote.EstaEProximas), disable: transacao.isParcelado && transacao.parcelaAtual === transacao.totalParcelas },
          { label: 'Todas as despesas do lote', value: String(ModificadorLote.TodasDoLote) },
        ]
      },
      cancel: true,
      persistent: true
    }).onOk((data: ModificadorLote) => {
      resolve(Number(data) as ModificadorLote);
    }).onCancel(() => {
      resolve(null);
    });
  });
}

async function editar(despesaUpdate: DespesaCreate) {
  const original = despesas.value.find(d => d.id === despesaUpdate.id) || 
                   despesas.value.flatMap(d => d.despesasFilhas || []).find(d => d.id === despesaUpdate.id) ||
                   despesaEdit.value;

  if (original?.despesaOrigemId) {
    const modificador = await abrirDialogModificadorLote('Edição', original);
    if (modificador === null) return;
    
    const dtoLote: AtualizarLoteDespesaDTO = {
      novoValor: Number(despesaUpdate.valor),
      novaDescricao: despesaUpdate.descricao,
      novaCategoriaId: despesaUpdate.categoriaId,
      idDespesaAgrupadora: despesaUpdate.idDespesaAgrupadora ?? '',
      modificador: modificador
    };

    await despesaservice.atualizarLote(despesaUpdate.id!, dtoLote);
  } else {
    await despesaservice.update(despesaUpdate);
  }
  
  fecharModal();
  getReportAcumulado();
}

function excluir(id: string) {
  const despesaParaExcluir = despesas.value.find(d => d.id === id) || 
                             despesas.value.flatMap(d => d.despesasFilhas || []).find(d => d.id === id);

  if (despesaParaExcluir?.despesaOrigemId) {
    abrirDialogModificadorLote('Exclusão', despesaParaExcluir).then((modificador) => {
      if (modificador !== null) {
        despesaservice.excluirLote(id, modificador).then(() => {
          getReportAcumulado();
        });
      }
    });
  } else {
    $q.dialog({
      message: 'Deseja realmente excluir essa despesa?',
      cancel: true,
      persistent: false,
    }).onOk(() => {
      despesaservice.delete(id).then(() => {
        getReportAcumulado();
      });
    });
  }
}

function abriModalEditarDespesa(despesa: DespesaResult) {
  despesaEdit.value = despesa;
  abriModalAdicionar(true);
}

async function alterarValor(id: string, valor: number, despesaAgrupada = false) {
  try {
    useGerenciamentoMensal.setLoading(true);

    const result = await despesaservice.updateValor(id, valor);

    if (despesaAgrupada) {
      const indexAgrupadora = despesas.value.findIndex(
        (x) => x.despesasFilhas && x.despesasFilhas.some((x) => x.id === id),
      );

      const agrupadora = despesas.value[indexAgrupadora]!;
      agrupadora.valor = result.agrupadora?.valor ?? agrupadora.valor;

      const despesaFilha = agrupadora.despesasFilhas?.find((x) => x.id === id);
      if (despesaFilha) despesaFilha.valor = result.valor;
      return;
    }

    const indexDespesa = despesas.value.findIndex((x) => x.id === id);

    const despesa = despesas.value[indexDespesa]!;

    despesa.valor = result.valor;

    useGerenciamentoMensal.setAcumuladoMensal(result.reportAcumulado);
  } catch {
    await getReportAcumulado();
  } finally {
    useGerenciamentoMensal.setLoading(false);
  }
}

function abriModalAdicionar(isEdit = false) {
  abriModal.value = true;
  ehEdicao.value = isEdit;
}

// Marca/desmarca a despesa como paga, só para a despesa clicada — inclusive
// quando ela é filha de uma agrupadora paga (o `paga` da filha é o dela, o
// visual herdado da agrupadora não muda o que é enviado à API). Não afeta
// nenhuma contagem/total: é só informativo na listagem. Sem confirmação,
// só a notificação do service; depois recarrega o relatório.
async function alternarPaga(despesa: DespesaResult) {
  if (!compartilhamentoStore.podeEditar || !despesa.id) return;
  if (
    !podeMarcarPagaNoPeriodo(
      despesa,
      usuarioPreferenciasStore.permitirMarcarComoPagaEmMesesFuturos,
      dataReferencia.value,
    )
  ) {
    return;
  }

  try {
    if (despesa.paga) {
      await despesaservice.desmarcarPaga(despesa.id);
    } else {
      await despesaservice.marcarPaga(despesa.id);
    }
  } catch {
    // O service já notifica o erro; recarrega para mostrar o estado real.
  } finally {
    await getReportAcumulado();
  }
}

// Marca como pagas, em lote, só as despesas selecionadas que ainda não estão
// pagas — as já pagas são puladas, sem nova chamada à API. A seleção só
// existe nas linhas principais (filhas têm show-selected=false), então uma
// agrupadora marcada faz as filhas aparecerem como pagas visualmente, como
// já acontece no toggle individual. Antes de marcar, abre uma confirmação
// listando as despesas que serão marcadas (descrição e valor); cancelar não
// chama o service, não recarrega e não limpa a seleção. Sem afetar nenhum
// total/contagem: é só informativo na listagem. Uma única notificação no
// final, pelo service; depois recarrega o relatório (que limpa a seleção).
async function marcarSelecionadasComoPagas() {
  if (!compartilhamentoStore.podeEditar) return;
  if (
    !registrosSelecionados.value.every((d) =>
      podeMarcarPagaNoPeriodo(
        d,
        usuarioPreferenciasStore.permitirMarcarComoPagaEmMesesFuturos,
        dataReferencia.value,
      ),
    )
  ) {
    return;
  }

  const naoPagas = filtrarDespesasNaoPagasSelecionadas(registrosSelecionados.value);
  if (naoPagas.length === 0) return;

  const confirmada = await abrirDialogConfirmarMarcarPagas(naoPagas);
  if (!confirmada) return;

  try {
    await despesaservice.marcarPagasEmLote(naoPagas.map((d) => d.id!));
  } catch {
    // O service já notifica o erro; recarrega para mostrar o estado real.
  } finally {
    await getReportAcumulado();
  }
}

// Mesma formatação da coluna de valor da tabela.
function formatarValorBRL(valor: number): string {
  return valor ? valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '';
}

// Confirmação de marcar em lote: lista as despesas que serão marcadas
// (descrição e valor) em texto plano e informa quantas selecionadas já pagas
// serão ignoradas. Mostra no máximo 10 itens e o restante como "e mais N…".
function abrirDialogConfirmarMarcarPagas(naoPagas: DespesaResult[]): Promise<boolean> {
  return new Promise((resolve) => {
    const jaPagas = registrosSelecionados.value.length - naoPagas.length;
    const limiteLista = 10;
    const visiveis = naoPagas.slice(0, limiteLista);
    const restantes = naoPagas.length - visiveis.length;

    const linhas: string[] = [
      naoPagas.length === 1
        ? '1 despesa será marcada como paga:'
        : `${naoPagas.length} despesas serão marcadas como pagas:`,
      '',
      ...visiveis.map((d) => `${d.descricao.trim()} — ${formatarValorBRL(d.valor)}`),
    ];

    if (restantes > 0) {
      linhas.push(`e mais ${restantes} ${restantes === 1 ? 'despesa' : 'despesas'}…`);
    }

    if (jaPagas > 0) {
      linhas.push('');
      linhas.push(
        jaPagas === 1
          ? '1 despesa já paga não será alterada.'
          : `${jaPagas} despesas já pagas não serão alteradas.`,
      );
    }

    $q.dialog({
      title: 'Marcar como pagas?',
      message: linhas.join('\n'),
      // Modal maior que o padrão: mais larga (sem estourar o celular) e
      // com mais respiro interno.
      style: 'width: min(600px, 94vw); padding: 12px 8px;',
      // Classe no card do diálogo (vira cardClass no Quasar): centraliza
      // título, mensagem e botões, que o $q.dialog alinha à esquerda/direita por
      // padrão — ver o bloco <style> no fim do arquivo.
      class: 'dialog-confirmar-pagas',
      ok: { label: 'Marcar como pagas' },
      cancel: true,
      persistent: false,
    })
      .onOk(() => resolve(true))
      .onCancel(() => resolve(false));
  });
}

function fecharModal() {
  abriModal.value = false;
  ehEdicao.value = false;
  despesaEdit.value = {} as DespesaResult;
}

async function buscarDespesasAgrupadas(id: string, expandir = true) {
  useGerenciamentoMensal.setLoading(true);

  despesas.value = despesas.value.filter((x) => x.idDespesaAgrupadora !== id);

  if (expandir) {
    const despesasDaAgrupada = await despesaservice.getDespesasAgrupadas(id);

    for (const filha of despesasDaAgrupada) {
      filha.paga = filha.paga ?? false;
    }

    const indexAgrupadora = despesas.value.findIndex((x) => x.id === id);
    const agrupadora = despesas.value[indexAgrupadora]!;
    agrupadora.despesasFilhas = despesasDaAgrupada;

    // Adicionar ao conjunto de expandidas
    despesasExpandidas.value.add(id);
  } else {
    // Remover do conjunto de expandidas
    despesasExpandidas.value.delete(id);
  }

  useGerenciamentoMensal.setLoading(false);
}

function filtrarDespesasDaAgrupadora(id: string) {
  if (despesasExpandidas.value.has(id)) {
    return despesas.value.filter((x) => x.idDespesaAgrupadora === id);
  }
  return [];
}

function getPropsRow(props: any, despesa: DespesaResult) {
  const newProps = { ...props };
  newProps.row = despesa;
  newProps.key = despesa.id;
  return newProps;
}

// Ações de seleção de registros
const registrosSelecionados = ref<DespesaResult[]>([]);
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
    despesaservice.deleteMany(ids).then(() => {
      getReportAcumulado();
    });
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

const existeSelecionadaNaoPaga = computed(() => {
  return registrosSelecionados.value.some((d) => d.paga !== true);
});
</script>

<!-- Estilo SEM scoped: o diálogo do $q.dialog é renderizado fora do
componente (no body), então CSS com scoped não o alcançaria. A classe é
exclusiva da confirmação de marcar em lote, para não afetar outros
diálogos. O $q.dialog alinha o título à esquerda e os botões à direita
por padrão; aqui tudo fica centralizado, como o conteúdo da mensagem. -->
<style>
.dialog-confirmar-pagas .q-dialog__title {
  text-align: center;
}

.dialog-confirmar-pagas .q-dialog__message {
  text-align: center;
  white-space: pre-line;
  padding: 12px 8px;
  line-height: 1.7;
}

.dialog-confirmar-pagas .q-card__actions {
  justify-content: center;
}
</style>
