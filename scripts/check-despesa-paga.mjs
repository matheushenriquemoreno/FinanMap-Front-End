import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FILTRO_STATUS_DESPESA,
  calcularResumoPagamentoDespesas,
  filtrarDespesas,
  obterTooltipStatusDespesa,
} from '../src/helpers/DespesaPagaHelper.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const failures = [];

async function read(path) {
  return readFile(join(root, path), 'utf8');
}

function requirePattern(content, pattern, message) {
  if (!pattern.test(content)) {
    failures.push(message);
  }
}

function forbidPattern(content, pattern, message) {
  if (pattern.test(content)) {
    failures.push(message);
  }
}

const row = await read('src/components/Despesa/DespesaTableRow.vue');
const page = await read('src/pages/GerenciamentoMensal/DespesaPage.vue');
const styles = await read('src/css/app.scss');

// 1. Garante que a linha paga não usa mais opacidade reduzida na linha/células
forbidPattern(
  row,
  /\.despesa-paga\s*\{[\s\S]*?opacity\s*:/,
  'DespesaTableRow não deve aplicar opacity reduzida nas despesas pagas.',
);
forbidPattern(
  row,
  /opacity:\s*0\.65/,
  'DespesaTableRow não deve manter opacity: 0.65 nas despesas pagas.',
);

// 2. Garante tokens de tema claro e escuro para linhas e pills de status
requirePattern(
  styles,
  /:root\s*\{[\s\S]*?--despesa-paga-bg:[\s\S]*?--despesa-paga-badge-bg:[\s\S]*?--despesa-pendente-badge-bg:/,
  'src/css/app.scss deve definir variáveis de cor de despesa paga/pendente no tema claro.',
);
requirePattern(
  styles,
  /body\.body--dark\s*\{[\s\S]*?--despesa-paga-bg:[\s\S]*?--despesa-paga-badge-bg:[\s\S]*?--despesa-pendente-badge-bg:/,
  'src/css/app.scss deve definir variáveis de cor de despesa paga/pendente no tema escuro.',
);
requirePattern(
  styles,
  /\.tabela-transacao tbody tr\.despesa-linha--paga > td:first-child\s*\{[\s\S]*?box-shadow:\s*inset 4px 0 0 var\(--despesa-paga-accent\);/,
  'src/css/app.scss deve aplicar a faixa lateral esquerda na linha paga.',
);

// 3. Garante fluxo interativo, loading por linha e respeito a somente leitura e mês futuro
requirePattern(
  row,
  /despesa-status-pill/,
  'DespesaTableRow deve exibir o pill de status de pagamento.',
);
requirePattern(
  row,
  /carregandoPaga/,
  'DespesaTableRow deve suportar estado de carregamento por linha ao alternar pagamento.',
);
requirePattern(
  page,
  /alternandoPagaIds/,
  'DespesaPage deve bloquear cliques concorrentes e exibir loading por linha ao alternar pagamento.',
);
requirePattern(
  page,
  /despesa\.paga\s*=\s*!estavaPaga/,
  'DespesaPage deve atualizar o estado local imediatamente após sucesso sem recarregar toda a tabela.',
);
requirePattern(
  page,
  /v-if="podeAlternarPaga && resumoPagamento\.total > 0"/,
  'DespesaPage deve respeitar podeAlternarPaga ao exibir barra de filtro e resumo de pagamento.',
);
requirePattern(
  page,
  /despesa-linha--paga/,
  'DespesaPage deve aplicar classe semântica de linha paga diretamente na tr.',
);

// 4. Testes unitários do DespesaPagaHelper
const amostra = [
  { id: '1', descricao: 'Energia', categoriaNome: 'Contas e Serviços', valor: 400, paga: true },
  { id: '2', descricao: 'Água', categoriaNome: 'Contas e Serviços', valor: 200, paga: false },
  {
    id: '3',
    descricao: 'Cartão Inter',
    categoriaNome: 'Cartão de Crédito',
    valor: 988.28,
    paga: true,
    despesasFilhas: [
      { id: '3-1', descricao: 'Farmácia', categoriaNome: 'Saúde', valor: 88.28, idDespesaAgrupadora: '3', paga: false },
    ],
  },
  { id: '3-1', descricao: 'Farmácia', categoriaNome: 'Saúde', valor: 88.28, idDespesaAgrupadora: '3', paga: false },
];

const resumo = calcularResumoPagamentoDespesas(amostra);
assert.equal(resumo.total, 3, 'Deve contabilizar apenas despesas principais.');
assert.equal(resumo.pagas, 2);
assert.equal(resumo.pendentes, 1);
assert.equal(resumo.percentualPagas, 67);
assert.equal(Number(resumo.valorPago.toFixed(2)), 1388.28);
assert.equal(Number(resumo.valorPendente.toFixed(2)), 200);

assert.equal(filtrarDespesas(amostra, { status: FILTRO_STATUS_DESPESA.TODAS }).length, 3);
assert.equal(filtrarDespesas(amostra, { status: FILTRO_STATUS_DESPESA.PAGAS }).length, 2);
assert.equal(filtrarDespesas(amostra, { status: FILTRO_STATUS_DESPESA.PENDENTES }).length, 1);
assert.equal(
  filtrarDespesas(amostra, { status: FILTRO_STATUS_DESPESA.TODAS, termo: 'agua' }).length,
  1,
  'Busca deve ignorar acentos e maiúsculas.',
);
assert.equal(
  filtrarDespesas(amostra, { status: FILTRO_STATUS_DESPESA.TODAS, termo: 'farmacia' }).length,
  1,
  'Busca deve localizar despesa agrupadora quando filha corresponde ao termo.',
);

assert.match(
  obterTooltipStatusDespesa({ estaPaga: false, agrupadoraPaga: true, podeEditar: true }),
  /agrupadora/i,
);
assert.match(
  obterTooltipStatusDespesa({ estaPaga: true, podeEditar: false }),
  /^Despesa paga$/,
);

if (failures.length > 0) {
  console.error('Falha na verificação do fluxo de despesa paga:\n');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('Fluxo e visibilidade de despesa paga validados.');
}
