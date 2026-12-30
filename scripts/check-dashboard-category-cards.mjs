import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MAX_CATEGORIAS_VISIVEIS,
  prepararCategoriasDashboard,
  obterPaletaCategorias,
  formatarMoedaBRL,
  formatarMoedaCompactaBRL,
  formatarPercentual,
  formatarPeriodoCurto,
  obterRotuloTipoCategoria,
  calcularAneisRadiais,
  calcularFatiasDonut,
} from '../src/helpers/DashboardCategoryHelper.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

assert.equal(MAX_CATEGORIAS_VISIVEIS, 5);

// 1. Ordenação e cálculo de percentuais para <= 5 categorias
const rendimentos = prepararCategoriasDashboard([
  { categoria: 'Benefícios', valor: 1870 },
  { categoria: 'Cashback', valor: 26.25 },
  { categoria: 'Salario', valor: 5930 },
  { categoria: 'Resgate Investimento', valor: 100 },
  { categoria: 'Zerada', valor: 0 },
]);

assert.equal(rendimentos.totalCategorias, 4);
assert.equal(rendimentos.total, 7926.25);
assert.equal(rendimentos.temOutras, false);
assert.equal(rendimentos.exibidas.length, 4);
assert.equal(rendimentos.exibidas[0].categoria, 'Salario');
assert.equal(rendimentos.exibidas[1].categoria, 'Benefícios');
assert.equal(rendimentos.exibidas[2].categoria, 'Resgate Investimento');
assert.equal(rendimentos.exibidas[3].categoria, 'Cashback');
assert.ok(Math.abs(rendimentos.exibidas[0].percentual - 74.814697997) < 0.01);

// 2. Agrupamento em "Outras" quando há mais de 5 categorias
const despesas = prepararCategoriasDashboard([
  { categoria: 'Dívidas e Financiamentos', valor: 2200 },
  { categoria: 'Cartão de Crédito', valor: 1850 },
  { categoria: 'Contas e Serviços', valor: 1200 },
  { categoria: 'Alimentação', valor: 980 },
  { categoria: 'Transporte', valor: 650 },
  { categoria: 'Festas e Eventos', valor: 520 },
  { categoria: 'Presentes', valor: 320.67 },
  { categoria: 'Saúde', valor: 200 },
]);

assert.equal(despesas.totalCategorias, 8);
assert.equal(despesas.temOutras, true);
assert.equal(despesas.exibidas.length, 5);
assert.equal(despesas.restantes.length, 4);
assert.equal(despesas.exibidas[4].categoria, 'Outras');
assert.equal(despesas.exibidas[4].isOutras, true);
assert.equal(despesas.exibidas[4].quantidadeAgrupada, 4);
assert.ok(Math.abs(despesas.exibidas[4].valor - 1690.67) < 0.001);

const somaPercentuais = despesas.exibidas.reduce((acc, item) => acc + item.percentual, 0);
assert.ok(Math.abs(somaPercentuais - 100) < 0.001);

// 3. Lista vazia
const vazio = prepararCategoriasDashboard([]);
assert.equal(vazio.total, 0);
assert.equal(vazio.exibidas.length, 0);
assert.equal(vazio.temOutras, false);

// 4. Formatações
assert.equal(formatarPercentual(53.4), '53%');
assert.equal(formatarPercentual(7.42), '7,4%');
assert.equal(formatarPercentual(0.33), '0,3%');
assert.equal(formatarPercentual(0.05), '<0,1%');
assert.equal(formatarPercentual(0), '0%');
assert.match(formatarMoedaBRL(7920.67), /7\.920,67/);
assert.match(formatarMoedaCompactaBRL(1_500_000), /1,5 mi/);
assert.equal(formatarPeriodoCurto(12, 2026, 12, 2026), 'Dez 2026');
assert.equal(formatarPeriodoCurto(1, 2026, 6, 2026), 'Jan – Jun 2026');
assert.equal(formatarPeriodoCurto(11, 2025, 2, 2026), 'Nov 2025 – Fev 2026');
assert.equal(obterRotuloTipoCategoria('Despesa'), 'Despesas');

// 5. Paleta e geometria SVG
const paletaLight = obterPaletaCategorias('Rendimento', false, 5);
const paletaDark = obterPaletaCategorias('Despesa', true, 5);
const paletaInvest = obterPaletaCategorias('Investimento', false, 2);
assert.equal(paletaLight.length, 5);
assert.equal(paletaDark.length, 5);
assert.equal(paletaLight[0], '#21ba45');
assert.equal(obterPaletaCategorias('Despesa', false, 2)[0], '#c10015');
assert.equal(paletaDark[0], '#e53935');
assert.equal(paletaInvest[0], '#31ccec');
assert.notEqual(paletaLight[0], paletaLight[1]);
assert.notEqual(paletaDark[0], paletaDark[1]);
assert.doesNotMatch(
  paletaDark.slice(1).join(','),
  /#94a3b8|#738096|#566275|#404a5c|#323a49/,
  'Escala neutra escura deve usar grafite neutro do dashboard em vez de slate azulado.',
);

const aneis = calcularAneisRadiais(despesas.exibidas);
assert.equal(aneis.length, 5);
assert.ok(aneis[0].raio > aneis[4].raio);
assert.ok(aneis.every((a) => a.trilhoPath.startsWith('M ') && a.progressoPath.startsWith('M ')));

const fatias = calcularFatiasDonut(despesas.exibidas);
assert.equal(fatias.length, 5);
assert.ok(fatias.every((f) => !f.isCirculoCompleto && f.path.startsWith('M ')));

const fatiaUnica = calcularFatiasDonut([rendimentos.exibidas[0]]);
assert.equal(fatiaUnica.length, 1);
assert.equal(fatiaUnica[0].isCirculoCompleto, true);

// 6. Contratos de UI, acessibilidade, segurança e dark mode nos componentes
const packageJson = JSON.parse(read('package.json'));
const radialCard = read('src/components/Dashbord/DashboardCategoryChart.vue');
const donutCard = read('src/components/Dashbord/DashboardCategoryDistributionChart.vue');
const dashboardPage = read('src/pages/Dashbord/dashbord-Gerenciamento-Mensal.vue');

assert.match(packageJson.scripts.test, /test:dashboard-categorias/);
assert.match(
  packageJson.scripts['test:dashboard-categorias'],
  /check-dashboard-category-cards\.mjs/,
);

for (const [nome, content] of [
  ['DashboardCategoryChart.vue', radialCard],
  ['DashboardCategoryDistributionChart.vue', donutCard],
]) {
  assert.doesNotMatch(content, /\bv-html\b/, `${nome} não deve usar v-html.`);
  assert.doesNotMatch(
    content,
    /:global\(body\.body--dark\)\s+[^{,]+/,
    `${nome} não deve usar :global(body.body--dark) parcial.`,
  );
  assert.match(content, /role="tablist"/, `${nome} deve expor controle segmentado acessível.`);
  assert.match(content, /prefers-reduced-motion/, `${nome} deve respeitar prefers-reduced-motion.`);
  assert.match(content, /@media\s*\(max-width:\s*640px\)/, `${nome} deve ter adaptação mobile.`);
  assert.match(content, /tabular-nums/, `${nome} deve alinhar números com tabular-nums.`);
  assert.match(
    content,
    /carregouInicialmente/,
    `${nome} deve preservar o conteúdo montado com overlay em recarregamentos para evitar layout shift.`,
  );
  assert.match(
    content,
    /alturaTravada/,
    `${nome} deve travar a altura mínima durante o loading para evitar salto dos cards abaixo.`,
  );
  assert.match(
    content,
    /sequenciaRequisicao/,
    `${nome} deve ignorar respostas obsoletas em trocas rápidas de categoria.`,
  );
}

assert.match(radialCard, /calcularAneisRadiais/);
assert.match(donutCard, /calcularFatiasDonut/);
assert.match(dashboardPage, /items-stretch/);

console.log(
  'Cards de categorias da dashboard: helper, geometria SVG, responsividade, acessibilidade e dark mode validados.',
);
