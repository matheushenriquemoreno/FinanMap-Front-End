import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ehMesPosteriorAoAtual,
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

// Ciclo de sessão e carga no layout autenticado
assert.match(sessionManager, /useUsuarioPreferenciasStore/);
assert.match(sessionManager, /useUsuarioPreferenciasStore\(\)\.reset\(\)/);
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
  2,
  'As linhas principais e filhas devem receber pode-alternar-paga.',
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
  /async function marcarSelecionadasComoPagas\(\) \{[\s\S]*?registrosSelecionados\.value\.every\(\(d\) =>\s*podeMarcarPagaNoPeriodo\([\s\S]*?dataReferencia\.value,[\s\S]*?return;[\s\S]*?const naoPagas = registrosSelecionados\.value\.filter/,
);

assert.match(despesaTableRow, /podeAlternarPaga\?: boolean/);
assert.match(despesaTableRow, /const podeAlternarPaga = computed\(\(\) => props\.podeAlternarPaga !== false\)/);
assert.match(
  despesaTableRow,
  /const exibicaoPaga = computed\(\s*\(\) => podeAlternarPaga\.value && \(estaPaga\.value \|\| props\.agrupadoraPaga === true\),\s*\)/,
);
assert.match(
  despesaTableRow,
  /<template v-if="podeAlternarPaga">\s*<q-badge v-if="exibicaoPaga"[\s\S]*?<q-badge v-else/,
  'Badges Paga/Pendente só podem existir quando podeAlternarPaga.',
);
assert.match(despesaTableRow, /<q-tooltip v-if="podeAlternarPaga">/);
assert.match(
  despesaTableRow,
  /<q-btn\s*v-if="podeAlternarPaga"\s*round[\s\S]*?:icon="estaPaga \? 'undo' : 'check_circle'"/,
);
assert.match(
  despesaTableRow,
  /<q-item v-if="podeAlternarPaga" clickable v-ripple @click="alternarPagaDespesa">/,
);
assert.match(
  despesaTableRow,
  /\{ 'cursor-pointer': podeAlternarPaga \}, \{ 'despesa-paga': exibicaoPaga \}/,
);
assert.match(
  despesaTableRow,
  /function alternarPagaDespesa\(\) \{\s*if \(!podeAlternarPaga\.value\) return;/,
);
assert.match(
  despesaTableRow,
  /function onDuploClique\(event: MouseEvent\) \{\s*if \(!podeAlternarPaga\.value \|\| ignorarToggleDuploClique\(event\)\) return;/,
);
assert.match(
  despesaTableRow,
  /function onToque\(event: TouchEvent\) \{\s*if \(!podeAlternarPaga\.value \|\| ignorarToggleDuploClique\(event\)\) return;/,
);

console.log('Despesa paga em mês futuro (S1-S2): preferência de conta e bloqueio de mês futuro validados.');
