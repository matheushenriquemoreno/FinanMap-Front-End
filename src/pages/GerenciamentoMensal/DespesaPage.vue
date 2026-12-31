<template>
  <!--Tabela que mostra os despesas-->
  <div class="row justify-center q-mb-lg">
    <q-table
      :key="useGerenciamentoMensal.mesAtual.ano + useGerenciamentoMensal.mesAtual.mes"
      title="Despesas"
      class="tabela-transacao tabela-despesas"
      :rows="despesasFiltradas"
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
      <template v-slot:top>
        <div class="tabela-despesas__topo">
          <div class="tabela-despesas__cabecalho">
            <q-input
              dense
              clearable
              debounce="200"
              label="Descrição ou categoria"
              color="primary"
              v-model="filter"
              class="tabela-transacao__busca"
            >
              <template v-slot:append>
                <q-icon name="search" />
              </template>
            </q-input>

            <!-- Desktop: botões de ação em lote inline, como antes -->
            <section v-if="$q.screen.gt.xs" class="tabela-transacao__acoes">
              <q-btn
                v-if="existeRegistroSelecionados && compartilhamentoStore.podeEditar"
                color="primary"
                icon="date_range"
                @click="() => enviarRegistrosSelecionadosParaProximoMes()"
              >
                <q-tooltip>Replicar para próximos meses</q-tooltip>
              </q-btn>
              <q-btn
                v-if="existeRegistroSelecionados && compartilhamentoStore.podeEditar"
                color="primary"
                icon="delete_forever"
                @click="() => excluirRegistrosSelecionados()"
              >
                <q-tooltip>Excluir selecionadas</q-tooltip>
              </q-btn>
              <q-btn
                v-if="
                  existeRegistroSelecionados &&
                  compartilhamentoStore.podeEditar &&
                  existeSelecionadaNaoPaga &&
                  podeAlternarPaga
                "
                color="positive"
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
              >
                <q-tooltip>Adicionar despesa</q-tooltip>
              </q-btn>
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
          </div>

          <div
            v-if="podeAlternarPaga && resumoPagamento.total > 0"
            class="tabela-despesas__barra-status"
          >
            <div class="filtro-status" role="tablist" aria-label="Filtrar despesas por status de pagamento">
              <button
                type="button"
                role="tab"
                class="filtro-status__btn"
                :class="{ 'filtro-status__btn--ativo': filtroStatus === FILTRO_STATUS_DESPESA.TODAS }"
                :aria-selected="filtroStatus === FILTRO_STATUS_DESPESA.TODAS"
                @click="filtroStatus = FILTRO_STATUS_DESPESA.TODAS"
              >
                <span>Todas</span>
                <span class="filtro-status__contador">{{ resumoPagamento.total }}</span>
              </button>

              <button
                type="button"
                role="tab"
                class="filtro-status__btn"
                :class="{
                  'filtro-status__btn--ativo': filtroStatus === FILTRO_STATUS_DESPESA.PENDENTES,
                }"
                :aria-selected="filtroStatus === FILTRO_STATUS_DESPESA.PENDENTES"
                @click="filtroStatus = FILTRO_STATUS_DESPESA.PENDENTES"
              >
                <span class="filtro-status__dot filtro-status__dot--pendente" />
                <span>Pendentes</span>
                <span class="filtro-status__contador">{{ resumoPagamento.pendentes }}</span>
              </button>

              <button
                type="button"
                role="tab"
                class="filtro-status__btn"
                :class="{ 'filtro-status__btn--ativo': filtroStatus === FILTRO_STATUS_DESPESA.PAGAS }"
                :aria-selected="filtroStatus === FILTRO_STATUS_DESPESA.PAGAS"
                @click="filtroStatus = FILTRO_STATUS_DESPESA.PAGAS"
              >
                <span class="filtro-status__dot filtro-status__dot--paga" />
                <span>Pagas</span>
                <span class="filtro-status__contador">{{ resumoPagamento.pagas }}</span>
              </button>
            </div>

            <div class="resumo-pagamento">
              <span class="resumo-pagamento__texto">
                <strong>{{ resumoPagamento.pagas }}</strong> de {{ resumoPagamento.total }}
                {{ resumoPagamento.total === 1 ? 'paga' : 'pagas' }}
              </span>
              <div class="resumo-pagamento__barra" aria-hidden="true">
                <div
                  class="resumo-pagamento__preenchimento"
                  :style="{ width: `${resumoPagamento.percentualPagas}%` }"
                />
              </div>
              <span class="resumo-pagamento__percentual">{{ resumoPagamento.percentualPagas }}%</span>
              <q-tooltip>
                Pago: {{ formatarValorBRL(resumoPagamento.valorPago) || 'R$ 0,00' }} · Pendente:
                {{ formatarValorBRL(resumoPagamento.valorPendente) || 'R$ 0,00' }}
              </q-tooltip>
            </div>
          </div>
        </div>
      </template>

      <template v-slot:header-cell-descricao="props">
        <q-th :props="props" style="width: 350px">
          {{ props.col.label }}
        </q-th>
      </template>

      <template v-slot:body="props">
        <q-tr
          :props="props"
          :key="props.row.id"
          v-if="!props.row?.idDespesaAgrupadora"
          :class="obterClassesLinhaPrincipal(props.row)"
        >
          <DespesaTableRow
            :key="props.row.id"
            v-bind:props="props"
            :show-selected="true"
            :pode-editar="compartilhamentoStore.podeEditar"
            :pode-alternar-paga="podeAlternarPaga"
            :carregando-paga="Boolean(props.row.id && alternandoPagaIds.has(props.row.id))"
            @editar="abriModalEditarDespesa"
            @excluir="excluir"
            @alterarValor="alterarValor"
            @expandir="buscarDespesasAgrupadas"
            @visualizarAgrupadas="abrirModalDespesasAgrupadas"
            @alternarPaga="alternarPaga"
          />
        </q-tr>
        <!-- região que vai abrir uma nova linha com toda a listagem de despesa da despesa agrupadora -->
        <tr
          v-show="despesasExpandidas.has(props.row.id)"
          v-for="despesa in props.row.despesasFilhas"
          :key="despesa.id!"
          :class="obterClassesLinhaFilha(despesa, props.row.paga === true)"
        >
          <DespesaTableRow
            :key="despesa.id!"
            :props="getPropsRow(props, despesa)"
            :show-selected="false"
            :pode-editar="compartilhamentoStore.podeEditar"
            :pode-alternar-paga="podeAlternarPaga"
            :agrupadora-paga="props.row.paga ?? false"
            :carregando-paga="Boolean(despesa.id && alternandoPagaIds.has(despesa.id))"
            @editar="abriModalEditarDespesa"
            @excluir="excluir"
            @alterarValor="(id, valor) => alterarValor(id, valor, true)"
            @alternarPaga="alternarPaga"
          />
        </tr>
      </template>

      <template v-slot:no-data>
        <div class="tabela-despesas__vazio">
          <template v-if="resumoPagamento.total > 0">
            <q-icon
              :name="iconeEstadoVazioFiltro"
              :color="corIconeEstadoVazioFiltro"
              size="32px"
            />
            <div class="tabela-despesas__vazio-texto">{{ mensagemEstadoVazioFiltro }}</div>
            <q-btn
              flat
              dense
              no-caps
              color="primary"
              label="Mostrar todas as despesas"
              @click="limparFiltrosDespesas"
            />
          </template>
          <template v-else>
            <q-icon name="receipt_long" color="grey-6" size="28px" />
            <div class="tabela-despesas__vazio-texto">Nenhuma despesa cadastrada neste mês.</div>
          </template>
        </div>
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

  <ModalConfirmarMarcarPagas
    v-model="abriModalConfirmarMarcarPagas"
    :despesas="despesasParaMarcarPagas"
    :quantidade-ja-pagas="quantidadeJaPagasIgnoradas"
    :loading="marcandoPagasEmLote"
    @confirmar="confirmarMarcarSelecionadasComoPagas"
  />

  <ModalDespesasAgrupadas
    v-model="abriModalAgrupadas"
    :agrupadora="agrupadoraModal"
    :periodo-label="periodoAtualFormatado"
    :pode-editar="compartilhamentoStore.podeEditar"
    :pode-alternar-paga="podeAlternarPaga"
    :carregando="carregandoAgrupadasModal"
    :alternando-paga-ids="alternandoPagaIds"
    @alternar-paga="alternarPaga"
    @editar="abriModalEditarDespesa"
    @excluir="excluir"
  />
</template>

<script setup lang="ts">
import ModalDespesa from 'src/components/Despesa/ModalCreateUpdateDespesa.vue';
import ModalConfirmarMarcarPagas from 'src/components/Despesa/ModalConfirmarMarcarPagas.vue';
import ModalDespesasAgrupadas from 'src/components/Despesa/ModalDespesasAgrupadas.vue';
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
  FILTRO_STATUS_DESPESA,
  calcularResumoPagamentoDespesas,
  filtrarDespesas,
  filtrarDespesasNaoPagasSelecionadas,
  podeMarcarPagaNoPeriodo,
} from 'src/helpers/DespesaPagaHelper.mjs';

// services
const despesaservice = getDespesaService();
const $q = useQuasar();

// Variaveis
const filter = ref<string | null>('');
const filtroStatus = ref<string>(FILTRO_STATUS_DESPESA.TODAS);
const alternandoPagaIds = ref<Set<string>>(new Set());
const abriModal = ref(false);
const ehEdicao = ref(false);
const despesaEdit = ref<DespesaResult>({} as DespesaResult);

// Controle manual do estado de expansão
const despesasExpandidas = ref<Set<string>>(new Set());

// Estado da modal de despesas agrupadas
const abriModalAgrupadas = ref(false);
const agrupadoraModalId = ref<string | null>(null);
const carregandoAgrupadasModal = ref(false);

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
    // Limpa as categorias expandidas, filtro e modal de agrupadas ao mudar de mês
    despesasExpandidas.value = new Set();
    filtroStatus.value = FILTRO_STATUS_DESPESA.TODAS;
    abriModalAgrupadas.value = false;
    agrupadoraModalId.value = null;
    getReportAcumulado();
  },
  { deep: true },
);

const agrupadoraModal = computed<DespesaResult | null>(
  () => despesas.value.find((d) => d.id === agrupadoraModalId.value) ?? null,
);

const periodoAtualFormatado = computed(() => {
  const { ano, mes } = useGerenciamentoMensal.mesAtual;
  if (!ano || !mes) return '';
  const data = new Date(ano, mes - 1, 1);
  const texto = data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
});

const resumoPagamento = computed(() => calcularResumoPagamentoDespesas(despesas.value));

const despesasFiltradas = computed(() =>
  filtrarDespesas(despesas.value, {
    status: podeAlternarPaga.value ? filtroStatus.value : FILTRO_STATUS_DESPESA.TODAS,
    termo: filter.value ?? '',
  }),
);

const iconeEstadoVazioFiltro = computed(() => {
  if (
    podeAlternarPaga.value &&
    filtroStatus.value === FILTRO_STATUS_DESPESA.PENDENTES &&
    !(filter.value ?? '').trim()
  ) {
    return 'task_alt';
  }
  if (
    podeAlternarPaga.value &&
    filtroStatus.value === FILTRO_STATUS_DESPESA.PAGAS &&
    !(filter.value ?? '').trim()
  ) {
    return 'schedule';
  }
  return 'search_off';
});

const corIconeEstadoVazioFiltro = computed(() => {
  if (
    podeAlternarPaga.value &&
    filtroStatus.value === FILTRO_STATUS_DESPESA.PENDENTES &&
    !(filter.value ?? '').trim()
  ) {
    return 'positive';
  }
  return 'grey-6';
});

const mensagemEstadoVazioFiltro = computed(() => {
  if (
    podeAlternarPaga.value &&
    filtroStatus.value === FILTRO_STATUS_DESPESA.PENDENTES &&
    !(filter.value ?? '').trim()
  ) {
    return 'Todas as despesas deste mês estão pagas!';
  }
  if (
    podeAlternarPaga.value &&
    filtroStatus.value === FILTRO_STATUS_DESPESA.PAGAS &&
    !(filter.value ?? '').trim()
  ) {
    return 'Nenhuma despesa paga neste mês ainda.';
  }
  return 'Nenhuma despesa encontrada para os filtros aplicados.';
});

function limparFiltrosDespesas() {
  filtroStatus.value = FILTRO_STATUS_DESPESA.TODAS;
  filter.value = '';
}

function obterClassesLinhaPrincipal(despesa: DespesaResult) {
  return [
    'despesa-linha',
    { 'despesa-linha--paga': podeAlternarPaga.value && despesa.paga === true },
  ];
}

function obterClassesLinhaFilha(despesa: DespesaResult, agrupadoraPaga: boolean) {
  return [
    'despesa-linha',
    'despesa-linha--filha',
    {
      'despesa-linha--paga':
        podeAlternarPaga.value && (despesa.paga === true || agrupadoraPaga),
    },
  ];
}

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

    const idsExpandidos = new Set<string>(despesasExpandidas.value);
    if (abriModalAgrupadas.value && agrupadoraModalId.value) {
      idsExpandidos.add(agrupadoraModalId.value);
    }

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
        if (agrupadoraModalId.value === despesaId) {
          abriModalAgrupadas.value = false;
          agrupadoraModalId.value = null;
        }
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
// nenhuma contagem/total: é só informativo na listagem. Atualiza o estado
// local imediatamente após sucesso (evitando piscar/recarregar toda a tabela)
// e recorre ao reload completo apenas em caso de erro.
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

  const id = despesa.id;
  if (alternandoPagaIds.value.has(id)) return;

  const estavaPaga = despesa.paga === true;
  const proximosEmAndamento = new Set(alternandoPagaIds.value);
  proximosEmAndamento.add(id);
  alternandoPagaIds.value = proximosEmAndamento;

  try {
    if (estavaPaga) {
      await despesaservice.desmarcarPaga(id);
    } else {
      await despesaservice.marcarPaga(id);
    }
    despesa.paga = !estavaPaga;
  } catch {
    // O service já notifica o erro; recarrega para mostrar o estado real.
    await getReportAcumulado();
  } finally {
    const atualizados = new Set(alternandoPagaIds.value);
    atualizados.delete(id);
    alternandoPagaIds.value = atualizados;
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
const abriModalConfirmarMarcarPagas = ref(false);
const despesasParaMarcarPagas = ref<DespesaResult[]>([]);
const quantidadeJaPagasIgnoradas = ref(0);
const marcandoPagasEmLote = ref(false);

function marcarSelecionadasComoPagas() {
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

  despesasParaMarcarPagas.value = naoPagas;
  quantidadeJaPagasIgnoradas.value = registrosSelecionados.value.length - naoPagas.length;
  abriModalConfirmarMarcarPagas.value = true;
}

async function confirmarMarcarSelecionadasComoPagas() {
  if (!compartilhamentoStore.podeEditar || marcandoPagasEmLote.value) return;

  const ids = despesasParaMarcarPagas.value
    .map((d) => d.id)
    .filter((id): id is string => Boolean(id));
  if (ids.length === 0) return;

  marcandoPagasEmLote.value = true;
  try {
    await despesaservice.marcarPagasEmLote(ids);
  } catch {
    // O service já notifica o erro; recarrega para mostrar o estado real.
  } finally {
    await getReportAcumulado();
    marcandoPagasEmLote.value = false;
    abriModalConfirmarMarcarPagas.value = false;
  }
}

// Mesma formatação da coluna de valor da tabela.
function formatarValorBRL(valor: number): string {
  return valor ? valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '';
}

function fecharModal() {
  abriModal.value = false;
  ehEdicao.value = false;
  despesaEdit.value = {} as DespesaResult;
}

async function abrirModalDespesasAgrupadas(despesa: DespesaResult) {
  if (!despesa.id) return;

  agrupadoraModalId.value = despesa.id;
  abriModalAgrupadas.value = true;
  carregandoAgrupadasModal.value = true;

  try {
    const despesasDaAgrupada = await despesaservice.getDespesasAgrupadas(despesa.id);
    for (const filha of despesasDaAgrupada) {
      filha.paga = filha.paga ?? false;
    }

    const indexAgrupadora = despesas.value.findIndex((x) => x.id === despesa.id);
    if (indexAgrupadora !== -1) {
      despesas.value[indexAgrupadora]!.despesasFilhas = despesasDaAgrupada;
    }
  } finally {
    carregandoAgrupadasModal.value = false;
  }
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

<style scoped>
.tabela-despesas__topo {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tabela-despesas__cabecalho {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.tabela-despesas__barra-status {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
}

.filtro-status {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 10px;
  background-color: var(--despesa-filtro-track-bg);
  border: 1px solid var(--despesa-filtro-track-border);
}

.filtro-status__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.filtro-status__btn:hover:not(.filtro-status__btn--ativo) {
  color: var(--text-primary);
}

.filtro-status__btn:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 1px;
}

.filtro-status__btn--ativo {
  background-color: var(--despesa-filtro-ativo-bg);
  color: var(--text-primary);
  box-shadow: var(--despesa-filtro-ativo-shadow);
}

.filtro-status__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.filtro-status__dot--paga {
  background-color: var(--despesa-paga-accent);
}

.filtro-status__dot--pendente {
  background-color: #f59e0b;
}

.filtro-status__contador {
  font-size: 11.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

.resumo-pagamento {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.resumo-pagamento__texto strong {
  color: var(--text-primary);
}

.resumo-pagamento__barra {
  width: 84px;
  height: 7px;
  border-radius: 999px;
  background-color: var(--despesa-filtro-track-bg);
  border: 1px solid var(--despesa-filtro-track-border);
  overflow: hidden;
}

.resumo-pagamento__preenchimento {
  height: 100%;
  border-radius: 999px;
  background-color: var(--despesa-paga-accent);
  transition: width 0.25s ease;
}

.resumo-pagamento__percentual {
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--despesa-paga-valor);
  min-width: 34px;
  text-align: right;
}

.tabela-despesas__vazio {
  width: 100%;
  padding: 28px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
}

.tabela-despesas__vazio-texto {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
}

@media (max-width: 600px) {
  .tabela-despesas__barra-status {
    flex-direction: column;
    align-items: stretch;
  }

  .filtro-status {
    width: 100%;
    justify-content: space-between;
  }

  .filtro-status__btn {
    flex: 1 1 auto;
    justify-content: center;
    padding: 6px 8px;
  }

  .resumo-pagamento {
    justify-content: space-between;
  }

  .resumo-pagamento__barra {
    flex: 1 1 auto;
  }
}
</style>
