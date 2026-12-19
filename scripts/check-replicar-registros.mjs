import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MESES_REPLICACAO_MIN,
  MESES_REPLICACAO_MAX,
  ATALHOS_MESES_REPLICACAO,
  calcularProximoMes,
  adicionarMeses,
  calcularPeriodoFinalReplicacao,
  formatarMesAnoExtenso,
  gerarOpcoesQuantidadeMeses,
  gerarResumoReplicacao,
  periodoAbrangeMes,
} from '../src/helpers/ReplicarTransacaoHelper.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

// Constantes e atalhos
assert.equal(MESES_REPLICACAO_MIN, 1);
assert.equal(MESES_REPLICACAO_MAX, 18);
assert.deepEqual(ATALHOS_MESES_REPLICACAO, [1, 2, 3, 6, 12, 18]);

// calcularProximoMes (incluindo virada de ano)
assert.deepEqual(calcularProximoMes({ mes: 1, ano: 2026 }), { mes: 2, ano: 2026 });
assert.deepEqual(calcularProximoMes({ mes: 11, ano: 2026 }), { mes: 12, ano: 2026 });
assert.deepEqual(calcularProximoMes({ mes: 12, ano: 2026 }), { mes: 1, ano: 2027 });

// adicionarMeses
assert.deepEqual(adicionarMeses({ mes: 1, ano: 2027 }, 0), { mes: 1, ano: 2027 });
assert.deepEqual(adicionarMeses({ mes: 1, ano: 2027 }, 11), { mes: 12, ano: 2027 });
assert.deepEqual(adicionarMeses({ mes: 1, ano: 2027 }, 12), { mes: 1, ano: 2028 });
assert.deepEqual(adicionarMeses({ mes: 1, ano: 2027 }, 17), { mes: 6, ano: 2028 });
assert.deepEqual(adicionarMeses({ mes: 10, ano: 2026 }, 17), { mes: 3, ano: 2028 });

// calcularPeriodoFinalReplicacao (1, 3, 12 e 18 meses + clamp 1..18)
assert.deepEqual(calcularPeriodoFinalReplicacao({ mes: 1, ano: 2027 }, 1), {
  mes: 1,
  ano: 2027,
});
assert.deepEqual(calcularPeriodoFinalReplicacao({ mes: 12, ano: 2026 }, 3), {
  mes: 2,
  ano: 2027,
});
assert.deepEqual(calcularPeriodoFinalReplicacao({ mes: 1, ano: 2027 }, 12), {
  mes: 12,
  ano: 2027,
});
assert.deepEqual(calcularPeriodoFinalReplicacao({ mes: 1, ano: 2027 }, 18), {
  mes: 6,
  ano: 2028,
});
assert.deepEqual(calcularPeriodoFinalReplicacao({ mes: 1, ano: 2027 }, 0), {
  mes: 1,
  ano: 2027,
});
assert.deepEqual(calcularPeriodoFinalReplicacao({ mes: 1, ano: 2027 }, 24), {
  mes: 6,
  ano: 2028,
});

// formatarMesAnoExtenso
assert.equal(formatarMesAnoExtenso({ mes: 1, ano: 2027 }), 'Janeiro de 2027');
assert.equal(formatarMesAnoExtenso({ mes: 6, ano: 2028 }), 'Junho de 2028');
assert.equal(formatarMesAnoExtenso({ mes: 12, ano: 2026 }), 'Dezembro de 2026');

// gerarOpcoesQuantidadeMeses (exatamente 18 opções)
const opcoes = gerarOpcoesQuantidadeMeses({ mes: 1, ano: 2027 });
assert.equal(opcoes.length, 18);
assert.equal(opcoes[0].value, 1);
assert.equal(opcoes[0].label, '1 mês — somente Janeiro de 2027');
assert.equal(opcoes[5].value, 6);
assert.equal(opcoes[5].label, '6 meses — até Junho de 2027');
assert.equal(opcoes[17].value, 18);
assert.equal(opcoes[17].label, '18 meses — até Junho de 2028');

// gerarResumoReplicacao (singular/plural e tipos)
const resumo1Mes1Despesa = gerarResumoReplicacao({
  periodoInicial: { mes: 1, ano: 2027 },
  quantidadeMeses: 1,
  quantidadeRegistros: 1,
  tipoTransacao: 'Despesa',
});
assert.equal(resumo1Mes1Despesa.badge, '1 mês');
assert.equal(resumo1Mes1Despesa.periodo, 'Somente em Janeiro de 2027');
assert.equal(
  resumo1Mes1Despesa.detalhe,
  'Será criada 1 cópia para a despesa selecionada (1 lançamento no total).',
);
assert.equal(resumo1Mes1Despesa.totalLancamentos, 1);

const resumo1Mes2Despesas = gerarResumoReplicacao({
  periodoInicial: { mes: 1, ano: 2027 },
  quantidadeMeses: 1,
  quantidadeRegistros: 2,
  tipoTransacao: 'Despesa',
});
assert.equal(resumo1Mes2Despesas.periodo, 'Somente em Janeiro de 2027');
assert.equal(
  resumo1Mes2Despesas.detalhe,
  'Será criada 1 cópia para cada uma das 2 despesas selecionadas (2 lançamentos no total).',
);
assert.equal(resumo1Mes2Despesas.totalLancamentos, 2);

const resumo6Meses2Despesas = gerarResumoReplicacao({
  periodoInicial: { mes: 1, ano: 2027 },
  quantidadeMeses: 6,
  quantidadeRegistros: 2,
  tipoTransacao: 'Despesa',
});
assert.equal(resumo6Meses2Despesas.badge, '6 meses');
assert.equal(resumo6Meses2Despesas.periodo, 'De Janeiro de 2027 até Junho de 2027');
assert.equal(
  resumo6Meses2Despesas.detalhe,
  'Serão criadas 6 cópias mensais para cada uma das 2 despesas selecionadas (12 lançamentos no total).',
);
assert.equal(resumo6Meses2Despesas.totalLancamentos, 12);

const resumo3Meses1Rendimento = gerarResumoReplicacao({
  periodoInicial: { mes: 1, ano: 2027 },
  quantidadeMeses: 3,
  quantidadeRegistros: 1,
  tipoTransacao: 'Rendimento',
});
assert.equal(
  resumo3Meses1Rendimento.detalhe,
  'Serão criadas 3 cópias mensais para o rendimento selecionado (3 lançamentos no total).',
);

const resumo2Meses3Investimentos = gerarResumoReplicacao({
  periodoInicial: { mes: 1, ano: 2027 },
  quantidadeMeses: 2,
  quantidadeRegistros: 3,
  tipoTransacao: 'Investimento',
});
assert.equal(
  resumo2Meses3Investimentos.detalhe,
  'Serão criadas 2 cópias mensais para cada um dos 3 investimentos selecionados (6 lançamentos no total).',
);

// periodoAbrangeMes
assert.equal(
  periodoAbrangeMes(new Date(2026, 11, 1), new Date(2027, 1, 1), { mes: 12, ano: 2026 }),
  true,
);
assert.equal(
  periodoAbrangeMes(new Date(2026, 11, 1), new Date(2027, 1, 1), { mes: 1, ano: 2027 }),
  true,
);
assert.equal(
  periodoAbrangeMes(new Date(2027, 0, 1), new Date(2027, 0, 1), { mes: 12, ano: 2026 }),
  false,
);

// Contratos de UI, acessibilidade e dark mode na modal
const packageJson = JSON.parse(read('package.json'));
const modal = read('src/components/Transacao/CriarRegistroProximoMesModal.vue');
const despesaPage = read('src/pages/GerenciamentoMensal/DespesaPage.vue');
const rendimentoPage = read('src/pages/GerenciamentoMensal/RendimentoPage.vue');
const investimentoPage = read('src/pages/GerenciamentoMensal/InvestimentoPage.vue');

assert.match(packageJson.scripts.test, /test:replicar-registros/);
assert.match(packageJson.scripts['test:replicar-registros'], /check-replicar-registros\.mjs/);

assert.match(modal, /Replicar registros</);
assert.doesNotMatch(modal, /Replicar registros\./);
assert.match(modal, /ATALHOS_MESES_REPLICACAO/);
assert.match(modal, /aria-pressed/);
assert.match(modal, /aria-live="polite"/);
assert.match(modal, /Alterar mês inicial/);
assert.match(modal, /q-slide-transition/);
assert.match(modal, /Como funciona a replicação/);
assert.match(modal, /replicar-resumo--dark/);
assert.match(modal, /replicar-info--dark/);
assert.doesNotMatch(modal, /:global\(body\.body--dark\)\s+[^{,]+/);
assert.match(modal, /emit\('replicado'/);
assert.match(modal, /const quantidadeMeses = ref\(1\)/);
assert.doesNotMatch(modal, /min-width:\s*220px/);
assert.doesNotMatch(modal, /finally\s*\{[\s\S]*closeModal\(\)/);

// Páginas consumidoras
for (const [nome, content] of [
  ['DespesaPage.vue', despesaPage],
  ['RendimentoPage.vue', rendimentoPage],
  ['InvestimentoPage.vue', investimentoPage],
]) {
  assert.match(
    content,
    /@replicado="aoReplicarRegistros"/,
    `${nome} deve escutar @replicado="aoReplicarRegistros".`,
  );
  assert.match(
    content,
    /registrosSelecionados\.value\s*=\s*\[\]/,
    `${nome} deve limpar registrosSelecionados após replicar.`,
  );
  assert.match(
    content,
    /periodoAbrangeMes/,
    `${nome} deve recarregar o mês atual se estiver no período replicado.`,
  );
}

console.log(
  'Replicação de registros: cálculos (1 a 18 meses), resumo, acessibilidade, dark mode e integração validados.',
);
