import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ehMesPosteriorAoAtual,
  filtrarDespesasNaoPagasSelecionadas,
  podeMarcarPagaNoPeriodo,
} from '../src/helpers/DespesaPagaHelper.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

const packageJson = JSON.parse(read('package.json'));
const informacoesConta = read('src/components/Configuracoes/InformacoesConta.vue');
const usuarioService = read('src/services/UsuarioService.ts');
const preferenciasStore = read('src/stores/usuario-preferencias-store.ts');
const sessionManager = read('src/services/SessionManager.ts');
const mainLayout = read('src/layouts/MainLayout.vue');
const despesaPage = read('src/pages/GerenciamentoMensal/DespesaPage.vue');
const despesaTableRow = read('src/components/Despesa/DespesaTableRow.vue');

// Regra de período: mês atual/passado sempre liberado; futuro só com preferência
const referenciaDezembro2026 = new Date(2026, 11, 15);
assert.equal(ehMesPosteriorAoAtual({ ano: 2026, mes: 12 }, referenciaDezembro2026), false);
assert.equal(ehMesPosteriorAoAtual({ ano: 2026, mes: 11 }, referenciaDezembro2026), false);
assert.equal(ehMesPosteriorAoAtual({ ano: 2027, mes: 1 }, referenciaDezembro2026), true);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2026, mes: 12 }, false, referenciaDezembro2026),
  true,
);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2026, mes: 11 }, false, referenciaDezembro2026),
  true,
);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2025, mes: 12 }, false, referenciaDezembro2026),
  true,
);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2027, mes: 1 }, false, referenciaDezembro2026),
  false,
);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2027, mes: 1 }, true, referenciaDezembro2026),
  true,
);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2027, mes: 6 }, false, referenciaDezembro2026),
  false,
);

const referenciaJaneiro2027 = new Date(2027, 0, 1);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2027, mes: 1 }, false, referenciaJaneiro2027),
  true,
);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2027, mes: 2 }, false, referenciaJaneiro2027),
  false,
);

// Virada de mês coberta pela referência injetada (o timer da página atualiza a ref)
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2027, mes: 1 }, false, new Date(2026, 11, 31, 23, 59)),
  false,
);
assert.equal(
  podeMarcarPagaNoPeriodo({ ano: 2027, mes: 1 }, false, new Date(2027, 0, 1, 0, 0)),
  true,
);

// Script encadeado no npm test
assert.match(packageJson.scripts.test, /test:despesa-paga-mes-futuro/);
assert.equal(
  packageJson.scripts['test:despesa-paga-mes-futuro'],
  'node scripts/check-despesa-paga-mes-futuro.mjs',
);

// Card em Configurações → Conta
assert.match(informacoesConta, /Pagamento de despesas/);
assert.match(informacoesConta, /Permitir marcar despesas como pagas em meses futuros/);
assert.match(
  informacoesConta,
  /:model-value="preferenciasStore\.permitirMarcarComoPagaEmMesesFuturos"/,
);
assert.match(informacoesConta, /:disable="preferenciasStore\.carregando \|\| preferenciasStore\.salvando"/);
assert.match(
  informacoesConta,
  /@update:model-value="salvarPreferenciaDespesa"/,
);
assert.match(
  informacoesConta,
  /preferenciasStore\.atualizarPermitirMarcarComoPagaEmMesesFuturos\(novoValor\)/,
);
assert.match(informacoesConta, /Preferência de pagamento de despesas atualizada com sucesso!/);
assert.match(informacoesConta, /useUsuarioPreferenciasStore/);

// Contrato HTTP no UsuarioService
assert.match(usuarioService, /obterConfiguracaoDespesa/);
assert.match(usuarioService, /atualizarConfiguracaoDespesa/);
assert.match(usuarioService, /usuarios\/configuracoes\/despesas/);
assert.match(usuarioService, /permitirMarcarComoPagaEmMesesFuturos/);
assert.match(usuarioService, /axios\.get<DespesaConfiguracao>/);
assert.match(usuarioService, /axios\.put<DespesaConfiguracao>/);
assert.match(usuarioService, /handleErrorAxios\(error\)/);

// Store Pinia da preferência
assert.match(preferenciasStore, /defineStore\('usuario-preferencias'/);
assert.match(preferenciasStore, /const permitirMarcarComoPagaEmMesesFuturos = ref\(false\)/);
assert.match(preferenciasStore, /function reset\(\)/);
assert.match(preferenciasStore, /permitirMarcarComoPagaEmMesesFuturos\.value = false/);
assert.match(preferenciasStore, /minhaVersao !== versao/);
assert.match(preferenciasStore, /UsuarioService\.obterConfiguracaoDespesa\(\)/);
assert.match(
  preferenciasStore,
  /UsuarioService\.atualizarConfiguracaoDespesa\(valor\)/,
);

// Ciclo de sessão e carga no layout autenticado: a store registra o reset no
// SessionManager (sem ciclo de importação com o AxiosHelper).
assert.match(sessionManager, /registerResetHandler\(handler: \(\) => void\)/);
assert.match(sessionManager, /this\.resetHandlers\.push\(handler\)/);
assert.match(
  sessionManager,
  /useDashboardStore\(\)\.reset\(\);[\s\S]*?for \(const resetHandler of this\.resetHandlers\) \{\s*resetHandler\(\);/,
);
assert.doesNotMatch(sessionManager, /from 'src\/stores\/usuario-preferencias-store'/);
assert.match(preferenciasStore, /import \{ sessionManager \} from 'src\/services\/SessionManager'/);
assert.match(preferenciasStore, /sessionManager\.registerResetHandler\(reset\)/);
assert.match(mainLayout, /useUsuarioPreferenciasStore/);
assert.match(mainLayout, /void usuarioPreferenciasStore\.carregarPreferencias\(\)/);

// S2 - mês futuro bloqueado por padrão: gate na página, linha e handlers
assert.match(despesaPage, /podeMarcarPagaNoPeriodo/);
assert.match(despesaPage, /useUsuarioPreferenciasStore/);
assert.match(despesaPage, /onUnmounted/);
assert.match(despesaPage, /const INTERVALO_RELOGIO_MS = 60_000/);
assert.match(despesaPage, /const dataReferencia = ref\(new Date\(\)\)/);
assert.match(
  despesaPage,
  /const podeAlternarPaga = computed\(\(\) =>\s*podeMarcarPagaNoPeriodo\([\s\S]*?useGerenciamentoMensal\.mesAtual,[\s\S]*?usuarioPreferenciasStore\.permitirMarcarComoPagaEmMesesFuturos,[\s\S]*?dataReferencia\.value,/,
);
assert.match(despesaPage, /setInterval\([\s\S]*?dataReferencia\.value = new Date\(\)/);
assert.match(despesaPage, /clearInterval\(relogioId\)/);
assert.equal(
  (despesaPage.match(/:pode-alternar-paga="podeAlternarPaga"/g) ?? []).length,
  3,
  'As linhas principais, filhas e o modal de despesas agrupadas devem receber pode-alternar-paga.',
);
assert.match(
  despesaPage,
  /existeSelecionadaNaoPaga &&\s*podeAlternarPaga/,
  'O botão desktop de marcar como pagas deve depender de podeAlternarPaga.',
);
assert.match(
  despesaPage,
  /v-if="existeSelecionadaNaoPaga && podeAlternarPaga"/,
  'O item mobile de marcar como pagas deve depender de podeAlternarPaga.',
);
assert.match(
  despesaPage,
  /async function alternarPaga\(despesa: DespesaResult\) \{[\s\S]*?podeMarcarPagaNoPeriodo\([\s\S]*?despesa,[\s\S]*?dataReferencia\.value,[\s\S]*?return;[\s\S]*?await despesaservice\.(desmarcarPaga|marcarPaga)/,
);
assert.match(
  despesaPage,
  /function marcarSelecionadasComoPagas\(\) \{[\s\S]*?registrosSelecionados\.value\.every\(\(d\) =>\s*podeMarcarPagaNoPeriodo\([\s\S]*?dataReferencia\.value,[\s\S]*?return;[\s\S]*?const naoPagas = filtrarDespesasNaoPagasSelecionadas\(registrosSelecionados\.value\)/,
);

assert.match(despesaTableRow, /podeAlternarPaga\?: boolean/);
assert.match(despesaTableRow, /const podeAlternarPaga = computed\(\(\) => props\.podeAlternarPaga !== false\)/);
assert.match(
  despesaTableRow,
  /const exibicaoPaga = computed\(\s*\(\) => podeAlternarPaga\.value && \(estaPaga\.value \|\| props\.agrupadoraPaga === true\),\s*\)/,
);
assert.match(
  despesaTableRow,
  /<template v-if="podeAlternarPaga">[\s\S]*?despesa-status-pill--paga[\s\S]*?despesa-status-pill--pendente/,
  'Pills Paga/Pendente só podem existir quando podeAlternarPaga.',
);
assert.match(despesaTableRow, /<q-tooltip v-if="podeAlternarPaga && podeEditar">/);
assert.match(
  despesaTableRow,
  /<q-btn\s*v-if="podeAlternarPaga"\s*round[\s\S]*?:icon="estaPaga \? 'undo' : 'check_circle'"/,
);
assert.match(
  despesaTableRow,
  /<q-item[\s\S]*?v-if="podeAlternarPaga"[\s\S]*?@click="alternarPagaDespesa"/,
);
assert.match(
  despesaTableRow,
  /const podeAlternarNaLinha = computed\(\s*\(\) => podeAlternarPaga\.value && props\.podeEditar && !props\.carregandoPaga,\s*\)/,
);
assert.match(
  despesaTableRow,
  /function alternarPagaDespesa\(\) \{\s*if \(!podeAlternarPaga\.value \|\| !props\.podeEditar \|\| props\.carregandoPaga\) return;/,
);
assert.match(
  despesaTableRow,
  /function onDuploClique\(event: MouseEvent\) \{\s*if \(\s*!podeAlternarPaga\.value \|\|[\s\S]*?ignorarToggleDuploClique\(event\)\s*\)/,
);
assert.match(
  despesaTableRow,
  /function onToque\(event: TouchEvent\) \{\s*if \(\s*!podeAlternarPaga\.value \|\|[\s\S]*?ignorarToggleDuploClique\(event\)\s*\)/,
);

// S3 - ativação restaura o fluxo de paga em meses futuros (sem alterar dados)
const selecionadasMistas = filtrarDespesasNaoPagasSelecionadas([
  { id: 'paga-1', paga: true },
  { id: 'pendente-1', paga: false },
  { id: 'sem-flag', paga: undefined },
  { id: '', paga: false },
  null,
]);
assert.deepEqual(
  selecionadasMistas.map((d) => d.id),
  ['pendente-1', 'sem-flag'],
);
assert.deepEqual(
  filtrarDespesasNaoPagasSelecionadas([
    { id: 'paga-1', paga: true },
    { id: 'paga-2', paga: true },
  ]),
  [],
);
assert.deepEqual(filtrarDespesasNaoPagasSelecionadas([]), []);
assert.deepEqual(filtrarDespesasNaoPagasSelecionadas(), []);

// A confirmação existente só recebe as não pagas e o lote só é chamado com os ids delas
assert.match(
  despesaPage,
  /<ModalConfirmarMarcarPagas[\s\S]*?:despesas="despesasParaMarcarPagas"[\s\S]*?@confirmar="confirmarMarcarSelecionadasComoPagas"/,
);
assert.match(
  despesaPage,
  /despesasParaMarcarPagas\.value = naoPagas;[\s\S]*?abriModalConfirmarMarcarPagas\.value = true;[\s\S]*?async function confirmarMarcarSelecionadasComoPagas\(\)[\s\S]*?despesasParaMarcarPagas\.value[\s\S]*?await despesaservice\.marcarPagasEmLote\(ids\)/,
);
assert.match(
  despesaPage,
  /:agrupadora-paga="props\.row\.paga \?\? false"/,
  'Filhas devem continuar herdando apenas o visual da agrupadora paga.',
);
assert.match(
  despesaPage,
  /const podeAlternarPaga = computed\([\s\S]*?usuarioPreferenciasStore\.permitirMarcarComoPagaEmMesesFuturos/,
  'O gate deve ser reativo à preferência para liberar/bloquear sem recarregar.',
);

// A store só aplica o novo valor depois do PUT bem-sucedido; falha mantém o anterior
assert.match(
  preferenciasStore,
  /await UsuarioService\.atualizarConfiguracaoDespesa\(valor\);[\s\S]*?permitirMarcarComoPagaEmMesesFuturos\.value = valor;[\s\S]*?return true;/,
);
assert.match(
  preferenciasStore,
  /catch \{[\s\S]*?return false;/,
  'Falha no PUT não deve alterar o valor reativo anterior.',
);
assert.match(
  informacoesConta,
  /const salva = await preferenciasStore\.atualizarPermitirMarcarComoPagaEmMesesFuturos\(novoValor\);[\s\S]*?if \(!salva\) return;[\s\S]*?\$q\.notify\(\{[\s\S]*?type: 'positive'/,
  'A notificação de sucesso só deve aparecer após salvar a preferência.',
);

console.log('Despesa paga em mês futuro (S1-S3): preferência, bloqueio, ativação e lote validados.');
