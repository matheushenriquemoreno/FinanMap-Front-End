export const MESES_REPLICACAO_MIN = 1;
export const MESES_REPLICACAO_MAX = 18;
export const ATALHOS_MESES_REPLICACAO = [1, 2, 3, 6, 12, 18];

const NOMES_MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const ROTULOS_TIPO_TRANSACAO = {
  Despesa: {
    singular: 'despesa selecionada',
    plural: 'despesas selecionadas',
    artigoSingular: 'a',
    cadaUmPlural: 'cada uma das',
  },
  Rendimento: {
    singular: 'rendimento selecionado',
    plural: 'rendimentos selecionados',
    artigoSingular: 'o',
    cadaUmPlural: 'cada um dos',
  },
  Investimento: {
    singular: 'investimento selecionado',
    plural: 'investimentos selecionados',
    artigoSingular: 'o',
    cadaUmPlural: 'cada um dos',
  },
};

function normalizarQuantidadeMeses(quantidadeMeses) {
  const numero = Number(quantidadeMeses);
  if (!Number.isFinite(numero)) return MESES_REPLICACAO_MIN;
  const inteiro = Math.round(numero);
  return Math.min(MESES_REPLICACAO_MAX, Math.max(MESES_REPLICACAO_MIN, inteiro));
}

function obterRotuloTipo(tipoTransacao) {
  return ROTULOS_TIPO_TRANSACAO[tipoTransacao] ?? ROTULOS_TIPO_TRANSACAO.Despesa;
}

/**
 * Soma meses a um período { mes, ano } sem problemas de fuso horário ou dia 31.
 * @param {{ mes: number, ano: number }} periodoInicial
 * @param {number} deslocamentoMeses
 * @returns {{ mes: number, ano: number }}
 */
export function adicionarMeses(periodoInicial, deslocamentoMeses) {
  const totalMeses = periodoInicial.ano * 12 + (periodoInicial.mes - 1) + deslocamentoMeses;
  const ano = Math.floor(totalMeses / 12);
  const mes = ((totalMeses % 12) + 12) % 12 + 1;
  return { mes, ano };
}

/**
 * Retorna o mês imediatamente seguinte ao mês informado.
 * @param {{ mes: number, ano: number }} mesAtual
 * @returns {{ mes: number, ano: number }}
 */
export function calcularProximoMes(mesAtual) {
  return adicionarMeses(mesAtual, 1);
}

/**
 * Calcula o período final inclusivo para uma replicação de 1 a 18 meses.
 * @param {{ mes: number, ano: number }} periodoInicial
 * @param {number} quantidadeMeses
 * @returns {{ mes: number, ano: number }}
 */
export function calcularPeriodoFinalReplicacao(periodoInicial, quantidadeMeses) {
  const quantidade = normalizarQuantidadeMeses(quantidadeMeses);
  return adicionarMeses(periodoInicial, quantidade - 1);
}

/**
 * Formata um período { mes, ano } por extenso em pt-BR (ex.: "Janeiro de 2027").
 * @param {{ mes: number, ano: number }} periodo
 * @returns {string}
 */
export function formatarMesAnoExtenso(periodo) {
  const nomeMes = NOMES_MESES[(periodo?.mes ?? 1) - 1] ?? '';
  if (!nomeMes || !periodo?.ano) return '';
  return `${nomeMes} de ${periodo.ano}`;
}

/**
 * Gera a descrição da quantidade de registros selecionados (ex.: "2 despesas selecionadas").
 * @param {number} quantidadeRegistros
 * @param {string} tipoTransacao
 * @returns {string}
 */
export function formatarRegistrosSelecionados(quantidadeRegistros, tipoTransacao) {
  const qtd = Math.max(0, Number(quantidadeRegistros) || 0);
  const rotulo = obterRotuloTipo(tipoTransacao);
  return qtd === 1 ? `1 ${rotulo.singular}` : `${qtd} ${rotulo.plural}`;
}

/**
 * Gera as 18 opções do seletor de duração com o respectivo mês final.
 * @param {{ mes: number, ano: number }} periodoInicial
 * @returns {Array<{ value: number, label: string }>}
 */
export function gerarOpcoesQuantidadeMeses(periodoInicial) {
  const opcoes = [];
  for (let meses = MESES_REPLICACAO_MIN; meses <= MESES_REPLICACAO_MAX; meses += 1) {
    const periodoFinal = calcularPeriodoFinalReplicacao(periodoInicial, meses);
    const mesFinalTexto = formatarMesAnoExtenso(periodoFinal);
    opcoes.push({
      value: meses,
      label:
        meses === 1
          ? `1 mês — somente ${mesFinalTexto}`
          : `${meses} meses — até ${mesFinalTexto}`,
    });
  }
  return opcoes;
}

/**
 * Gera os textos estruturados do card de resumo dinâmico.
 * @param {{
 *   periodoInicial: { mes: number, ano: number },
 *   quantidadeMeses: number,
 *   quantidadeRegistros: number,
 *   tipoTransacao: string,
 * }} params
 * @returns {{
 *   badge: string,
 *   periodo: string,
 *   detalhe: string,
 *   totalLancamentos: number,
 *   periodoFinal: { mes: number, ano: number },
 * }}
 */
export function gerarResumoReplicacao({
  periodoInicial,
  quantidadeMeses,
  quantidadeRegistros,
  tipoTransacao,
}) {
  const meses = normalizarQuantidadeMeses(quantidadeMeses);
  const qtdRegistros = Math.max(0, Number(quantidadeRegistros) || 0);
  const periodoFinal = calcularPeriodoFinalReplicacao(periodoInicial, meses);
  const rotulo = obterRotuloTipo(tipoTransacao);
  const totalLancamentos = meses * qtdRegistros;

  const badge = meses === 1 ? '1 mês' : `${meses} meses`;
  const inicioTexto = formatarMesAnoExtenso(periodoInicial);
  const fimTexto = formatarMesAnoExtenso(periodoFinal);

  const periodo =
    meses === 1 ? `Somente em ${inicioTexto}` : `De ${inicioTexto} até ${fimTexto}`;

  const alvoTexto =
    qtdRegistros === 1
      ? `${rotulo.artigoSingular} ${rotulo.singular}`
      : `${rotulo.cadaUmPlural} ${qtdRegistros} ${rotulo.plural}`;

  const lancamentosTexto =
    totalLancamentos === 1
      ? '1 lançamento no total'
      : `${totalLancamentos} lançamentos no total`;

  const detalhe =
    meses === 1
      ? `Será criada 1 cópia para ${alvoTexto} (${lancamentosTexto}).`
      : `Serão criadas ${meses} cópias mensais para ${alvoTexto} (${lancamentosTexto}).`;

  return {
    badge,
    periodo,
    detalhe,
    totalLancamentos,
    periodoFinal,
  };
}

/**
 * Verifica se o intervalo replicado (datas de início e fim) abrange um mês específico.
 * @param {Date} periodoInicial
 * @param {Date} periodoFinal
 * @param {{ mes: number, ano: number }} mesReferencia
 * @returns {boolean}
 */
export function periodoAbrangeMes(periodoInicial, periodoFinal, mesReferencia) {
  const inicioChave = periodoInicial.getFullYear() * 100 + (periodoInicial.getMonth() + 1);
  const fimChave = periodoFinal.getFullYear() * 100 + (periodoFinal.getMonth() + 1);
  const refChave = mesReferencia.ano * 100 + mesReferencia.mes;
  return refChave >= inicioChave && refChave <= fimChave;
}
