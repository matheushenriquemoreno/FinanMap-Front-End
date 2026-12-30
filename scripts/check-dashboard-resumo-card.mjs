import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  contarMesesPeriodo,
  normalizarModoResumo,
  calcularResumoFinanceiro,
  calcularSaldoResumo,
  formatarSubtituloResumo,
} from '../src/helpers/DashboardResumoHelper.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

// 1. Contagem inclusiva de meses no período
assert.equal(contarMesesPeriodo(12, 2026, 12, 2026), 1);
assert.equal(contarMesesPeriodo(10, 2026, 12, 2026), 3);
assert.equal(contarMesesPeriodo(1, 2026, 12, 2026), 12);
assert.equal(contarMesesPeriodo(11, 2025, 2, 2026), 4);
assert.equal(contarMesesPeriodo(5, 2026, 3, 2026), 1);
assert.equal(contarMesesPeriodo(NaN, 2026, 12, 2026), 1);

// 2. Normalização do modo conforme quantidade de meses
assert.equal(normalizarModoResumo('media', 1), 'total');
assert.equal(normalizarModoResumo('media', 0), 'total');
assert.equal(normalizarModoResumo('total', 3), 'total');
assert.equal(normalizarModoResumo('media', 3), 'media');
assert.equal(normalizarModoResumo('invalido', 3), 'total');

// 3. Cálculo do resumo em mês único (sem complementar e divisor = 1)
const mesUnico = calcularResumoFinanceiro(
  { rendimento: 5000, despesa: 1620, investimento: 500 },
  { modo: 'media', quantidadeMeses: 1 },
);

assert.equal(mesUnico.modoEfetivo, 'total');
assert.equal(mesUnico.divisor, 1);
assert.equal(mesUnico.semMovimentacao, false);
assert.equal(mesUnico.itens[0].exibido, 5000);
assert.equal(mesUnico.itens[0].complementar, null);
assert.equal(mesUnico.itens[0].percentualBarra, 100);
assert.ok(Math.abs(mesUnico.itens[1].percentualBarra - 32.4) < 0.001);
assert.ok(Math.abs(mesUnico.itens[2].percentualBarra - 10) < 0.001);

// 4. Cálculo multi-mês em modo "total" e "media" (opção A: divide pelo total de meses do período)
const multiTotal = calcularResumoFinanceiro(
  { rendimento: 5000, despesa: 1620, investimento: 500 },
  { modo: 'total', quantidadeMeses: 3 },
);

assert.equal(multiTotal.modoEfetivo, 'total');
assert.equal(multiTotal.divisor, 1);
assert.equal(multiTotal.itens[0].exibido, 5000);
assert.ok(Math.abs(multiTotal.itens[0].complementar - 5000 / 3) < 0.001);
assert.equal(multiTotal.itens[1].exibido, 1620);
assert.equal(multiTotal.itens[2].exibido, 500);

const multiMedia = calcularResumoFinanceiro(
  { rendimento: 5000, despesa: 1620, investimento: 500 },
  { modo: 'media', quantidadeMeses: 3 },
);

assert.equal(multiMedia.modoEfetivo, 'media');
assert.equal(multiMedia.divisor, 3);
assert.ok(Math.abs(multiMedia.itens[0].exibido - 5000 / 3) < 0.001);
assert.ok(Math.abs(multiMedia.itens[1].exibido - 540) < 0.001);
assert.ok(Math.abs(multiMedia.itens[2].exibido - 500 / 3) < 0.001);
assert.equal(multiMedia.itens[0].complementar, 5000);
assert.equal(multiMedia.itens[1].complementar, 1620);
assert.equal(multiMedia.itens[2].complementar, 500);
assert.equal(multiMedia.itens[0].percentualBarra, multiTotal.itens[0].percentualBarra);
assert.equal(multiMedia.itens[1].percentualBarra, multiTotal.itens[1].percentualBarra);
assert.equal(multiMedia.itens[2].percentualBarra, multiTotal.itens[2].percentualBarra);

// 5. Cálculo de saldo (paridade com BR-010 e modo total/media)
const saldoUnico = calcularSaldoResumo(
  { rendimento: 5000, despesa: 1620 },
  { modo: 'media', quantidadeMeses: 1 },
);
assert.equal(saldoUnico.modoEfetivo, 'total');
assert.equal(saldoUnico.exibido, 3380);
assert.equal(saldoUnico.complementar, null);
assert.equal(saldoUnico.saldoPositivo, true);
assert.equal(saldoUnico.percentualGasto, 32);

const saldoMultiTotal = calcularSaldoResumo(
  { rendimento: 5000, despesa: 1620 },
  { modo: 'total', quantidadeMeses: 3 },
);
assert.equal(saldoMultiTotal.exibido, 3380);
assert.ok(Math.abs(saldoMultiTotal.complementar - 3380 / 3) < 0.001);
assert.equal(saldoMultiTotal.percentualGasto, 32);

const saldoMultiMedia = calcularSaldoResumo(
  { rendimento: 5000, despesa: 1620 },
  { modo: 'media', quantidadeMeses: 3 },
);
assert.ok(Math.abs(saldoMultiMedia.exibido - 3380 / 3) < 0.001);
assert.equal(saldoMultiMedia.complementar, 3380);
assert.ok(Math.abs(saldoMultiMedia.rendimento.exibido - multiMedia.itens[0].exibido) < 0.001);
assert.ok(Math.abs(saldoMultiMedia.despesa.exibido - multiMedia.itens[1].exibido) < 0.001);
assert.equal(saldoMultiMedia.percentualGasto, 32);

const saldoDeficit = calcularSaldoResumo(
  { rendimento: 0, despesa: 900 },
  { modo: 'media', quantidadeMeses: 3 },
);
assert.equal(saldoDeficit.total, -900);
assert.equal(saldoDeficit.exibido, -300);
assert.equal(saldoDeficit.saldoPositivo, false);
assert.equal(saldoDeficit.percentualGasto, 0);
assert.equal(saldoDeficit.semMovimentacao, false);

// 6. Estado sem movimentação e sanitização de valores inválidos/negativos
const vazio = calcularResumoFinanceiro(
  { rendimento: 0, despesa: -10, investimento: NaN },
  { modo: 'media', quantidadeMeses: 3 },
);

assert.equal(vazio.semMovimentacao, true);
assert.ok(vazio.itens.every((item) => item.exibido === 0 && item.percentualBarra === 0));

// 7. Subtítulos dinâmicos
assert.equal(
  formatarSubtituloResumo({
    modo: 'media',
    mesInicial: 12,
    anoInicial: 2026,
    mesFinal: 12,
    anoFinal: 2026,
  }),
  'Valores totais · Dez 2026',
);
assert.equal(
  formatarSubtituloResumo({
    modo: 'total',
    mesInicial: 10,
    anoInicial: 2026,
    mesFinal: 12,
    anoFinal: 2026,
  }),
  'Valores totais · Out – Dez 2026 (3 meses)',
);
assert.equal(
  formatarSubtituloResumo({
    modo: 'media',
    mesInicial: 10,
    anoInicial: 2026,
    mesFinal: 12,
    anoFinal: 2026,
  }),
  'Média mensal · Out – Dez 2026 (÷ 3 meses)',
);

// 8. Centralização e deduplicação de GET dashboard/resumo na store
const packageJson = JSON.parse(read('package.json'));
const dashboardStore = read('src/stores/dashboardStore.ts');
const dashboardPage = read('src/pages/Dashbord/dashbord-Gerenciamento-Mensal.vue');
const summaryCards = read('src/components/Dashbord/DashboardSummaryCards.vue');
const balanceCard = read('src/components/Dashbord/DashboardBalanceCard.vue');
const resumoCard = read('src/components/Dashbord/DashboardRadialComposition.vue');

assert.match(packageJson.scripts.test, /test:dashboard-resumo/);
assert.match(packageJson.scripts['test:dashboard-resumo'], /check-dashboard-resumo-card\.mjs/);

assert.match(dashboardStore, /promessaResumoEmVoo/, 'Store deve deduplicar requisições em voo.');
assert.match(dashboardStore, /chaveResumoEmVoo/, 'Store deve indexar requisição em voo pela chave.');
assert.match(dashboardStore, /chaveResumoCarregada/, 'Store deve reaproveitar resumo da mesma chave.');
assert.match(dashboardStore, /sequenciaResumo/, 'Store deve descartar respostas obsoletas.');
assert.match(dashboardStore, /proprietarioId/, 'Chave de cache deve incluir o contexto compartilhado.');
assert.match(dashboardStore, /modoResumo/, 'Store deve compartilhar o modo Total/Média entre cards.');
assert.match(dashboardStore, /setModoResumo/, 'Store deve expor setModoResumo.');
assert.match(
  dashboardPage,
  /dashboardStore\.carregarResumo\(true\)/,
  'Página do dashboard deve atualizar o resumo uma única vez ao entrar.',
);

for (const [nome, content] of [
  ['DashboardSummaryCards.vue', summaryCards],
  ['DashboardBalanceCard.vue', balanceCard],
  ['DashboardRadialComposition.vue', resumoCard],
]) {
  assert.doesNotMatch(
    content,
    /obterDashboardService|service\.obterResumo/,
    `${nome} não deve chamar DashboardService.obterResumo diretamente; use dashboardStore.carregarResumo().`,
  );
  assert.match(
    content,
    /store\.carregarResumo\(\)/,
    `${nome} deve consumir o resumo pela dashboardStore.`,
  );
}

// 9. Contratos de UI, paridade de média mensal, acessibilidade, tema e responsividade
for (const [nome, content] of [
  ['DashboardBalanceCard.vue', balanceCard],
  ['DashboardRadialComposition.vue', resumoCard],
]) {
  assert.doesNotMatch(content, /\bv-html\b/, `${nome} não deve usar v-html.`);
  assert.doesNotMatch(
    content,
    /:global\(body\.body--dark\)\s+[^{,]+/,
    `${nome} não deve usar :global(body.body--dark) parcial.`,
  );
  assert.match(content, /DashboardResumoHelper/, `${nome} deve usar DashboardResumoHelper.`);
  assert.match(content, /formatarMoedaBRL/, `${nome} deve formatar valores em BRL (pt-BR).`);
  assert.match(content, /store\.modoResumo/, `${nome} deve sincronizar modoResumo via store.`);
  assert.match(content, /store\.setModoResumo/, `${nome} deve atualizar modoResumo via store.`);
  assert.match(content, /v-if="exibirToggleMedia"/, `${nome} deve exibir toggle apenas com > 1 mês.`);
  assert.match(content, /role="tablist"/, `${nome} deve ter controle segmentado acessível.`);
  assert.match(content, /role="progressbar"/, `${nome} deve expor barras acessíveis.`);
  assert.match(content, /tabular-nums/, `${nome} deve usar tabular-nums.`);
  assert.match(content, /container-type:\s*inline-size/, `${nome} deve usar container queries.`);
  assert.match(content, /@media\s*\(max-width:\s*640px\)/, `${nome} deve ter adaptação mobile.`);
  assert.match(content, /prefers-reduced-motion/, `${nome} deve respeitar prefers-reduced-motion.`);
  assert.match(content, /carregouInicialmente/, `${nome} deve preservar conteúdo montado com overlay.`);
  assert.match(content, /alturaTravada/, `${nome} deve travar altura mínima durante loading.`);
}

assert.doesNotMatch(
  resumoCard,
  /formatarValorCurto/,
  'DashboardRadialComposition.vue deve usar formatarMoedaBRL em pt-BR.',
);
assert.match(
  balanceCard,
  /calcularSaldoResumo/,
  'DashboardBalanceCard.vue deve calcular o saldo via calcularSaldoResumo.',
);
assert.match(
  balanceCard,
  /SALDO MÉDIO MENSAL/,
  'DashboardBalanceCard.vue deve atualizar o rótulo no modo Média.',
);

const demostrativoCard = read('src/components/Dashbord/DemostrativoPage.vue');
assert.doesNotMatch(
  demostrativoCard,
  /id:\s*'Demostrativo'/,
  'DemostrativoPage.vue não deve usar chart.id fixo compartilhado entre os 3 cards.',
);
assert.doesNotMatch(
  demostrativoCard,
  /group:\s*'sparklines'/,
  'DemostrativoPage.vue não deve compartilhar group no ApexCharts 4 (evita sobrescrever cards ao alternar tema).',
);
assert.match(
  demostrativoCard,
  /yaxis:\s*\{[\s\S]*?show:\s*false/,
  'DemostrativoPage.vue deve ocultar o eixo Y explicitamente para evitar rótulos cortados.',
);
assert.match(
  demostrativoCard,
  /categories:\s*props\.mesesGrafico/,
  'DemostrativoPage.vue deve informar xaxis.categories para o tooltip não exibir índice numérico.',
);
assert.match(
  demostrativoCard,
  /props\.mesesGrafico\[idx\]/,
  'DemostrativoPage.vue deve resolver o rótulo do mês no tooltip pelo dataPointIndex.',
);
assert.match(
  summaryCards,
  /'Setembro'/,
  'DashboardSummaryCards.vue deve fornecer os nomes dos meses por extenso nos sparklines.',
);

console.log(
  'Dashboard (resumo centralizado, deduplicação HTTP e paridade de média mensal entre Saldo e Resumo) validado.',
);
