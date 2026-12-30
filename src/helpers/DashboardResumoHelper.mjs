import { formatarPeriodoCurto } from './DashboardCategoryHelper.mjs';

/**
 * Calcula a quantidade inclusiva de meses entre dois períodos (mês/ano).
 * @param {number} mesInicial
 * @param {number} anoInicial
 * @param {number} mesFinal
 * @param {number} anoFinal
 * @returns {number}
 */
export function contarMesesPeriodo(mesInicial, anoInicial, mesFinal, anoFinal) {
  const mIni = Number(mesInicial);
  const aIni = Number(anoInicial);
  const mFim = Number(mesFinal);
  const aFim = Number(anoFinal);

  if (
    !Number.isFinite(mIni) ||
    !Number.isFinite(aIni) ||
    !Number.isFinite(mFim) ||
    !Number.isFinite(aFim)
  ) {
    return 1;
  }

  const diferenca = (aFim - aIni) * 12 + (mFim - mIni) + 1;
  return diferenca >= 1 ? Math.floor(diferenca) : 1;
}

/**
 * Normaliza o modo de exibição; em períodos de 1 mês, sempre força "total".
 * @param {'total' | 'media' | string} modo
 * @param {number} quantidadeMeses
 * @returns {'total' | 'media'}
 */
export function normalizarModoResumo(modo, quantidadeMeses) {
  const meses = Number(quantidadeMeses);
  if (!Number.isFinite(meses) || meses <= 1) {
    return 'total';
  }
  return modo === 'media' ? 'media' : 'total';
}

/**
 * Calcula os valores exibidos, complementares e proporções das barras do card Resumo Financeiro.
 * @param {{ rendimento?: number, despesa?: number, investimento?: number }} valores
 * @param {{ modo?: 'total' | 'media' | string, quantidadeMeses?: number }} [opcoes]
 */
export function calcularResumoFinanceiro(valores, opcoes = {}) {
  const mesesRaw = Number(opcoes.quantidadeMeses);
  const quantidadeMeses = Number.isFinite(mesesRaw) && mesesRaw >= 1 ? Math.floor(mesesRaw) : 1;
  const modoEfetivo = normalizarModoResumo(opcoes.modo ?? 'total', quantidadeMeses);
  const divisor = modoEfetivo === 'media' ? quantidadeMeses : 1;
  const exibirComplementar = quantidadeMeses > 1;

  const sanitizar = (valor) => {
    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0 ? numero : 0;
  };

  const base = [
    { id: 'rendimento', label: 'Rendimentos', total: sanitizar(valores?.rendimento) },
    { id: 'despesa', label: 'Despesas', total: sanitizar(valores?.despesa) },
    { id: 'investimento', label: 'Investimentos', total: sanitizar(valores?.investimento) },
  ];

  const maxTotal = Math.max(...base.map((item) => item.total), 0);
  const semMovimentacao = maxTotal <= 0;

  const itens = base.map((item) => {
    const media = item.total / quantidadeMeses;
    const exibido = item.total / divisor;
    const complementar = exibirComplementar ? (modoEfetivo === 'media' ? item.total : media) : null;
    const percentualBarra = maxTotal > 0 ? (item.total / maxTotal) * 100 : 0;

    return {
      id: item.id,
      label: item.label,
      total: item.total,
      media,
      exibido,
      complementar,
      percentualBarra,
    };
  });

  return {
    modoEfetivo,
    quantidadeMeses,
    divisor,
    semMovimentacao,
    itens,
  };
}

/**
 * Calcula saldo, status de superávit/déficit e percentual gasto para o card Saldo do Período.
 * @param {{ rendimento?: number, despesa?: number }} valores
 * @param {{ modo?: 'total' | 'media' | string, quantidadeMeses?: number }} [opcoes]
 */
export function calcularSaldoResumo(valores, opcoes = {}) {
  const mesesRaw = Number(opcoes.quantidadeMeses);
  const quantidadeMeses = Number.isFinite(mesesRaw) && mesesRaw >= 1 ? Math.floor(mesesRaw) : 1;
  const modoEfetivo = normalizarModoResumo(opcoes.modo ?? 'total', quantidadeMeses);
  const divisor = modoEfetivo === 'media' ? quantidadeMeses : 1;
  const exibirComplementar = quantidadeMeses > 1;

  const sanitizar = (valor) => {
    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0 ? numero : 0;
  };

  const rendimentoTotal = sanitizar(valores?.rendimento);
  const despesaTotal = sanitizar(valores?.despesa);
  const total = rendimentoTotal - despesaTotal;
  const media = total / quantidadeMeses;
  const exibido = total / divisor;
  const complementar = exibirComplementar ? (modoEfetivo === 'media' ? total : media) : null;
  const saldoPositivo = total >= 0;
  const percentualGasto = rendimentoTotal === 0 ? 0 : Math.round((despesaTotal / rendimentoTotal) * 100);
  const maxValor = Math.max(rendimentoTotal, despesaTotal);

  return {
    modoEfetivo,
    quantidadeMeses,
    divisor,
    total,
    media,
    exibido,
    complementar,
    saldoPositivo,
    percentualGasto,
    rendimento: {
      total: rendimentoTotal,
      media: rendimentoTotal / quantidadeMeses,
      exibido: rendimentoTotal / divisor,
      complementar: exibirComplementar
        ? modoEfetivo === 'media'
          ? rendimentoTotal
          : rendimentoTotal / quantidadeMeses
        : null,
      percentualBarra: maxValor > 0 ? (rendimentoTotal / maxValor) * 100 : 0,
    },
    despesa: {
      total: despesaTotal,
      media: despesaTotal / quantidadeMeses,
      exibido: despesaTotal / divisor,
      complementar: exibirComplementar
        ? modoEfetivo === 'media'
          ? despesaTotal
          : despesaTotal / quantidadeMeses
        : null,
      percentualBarra: maxValor > 0 ? (despesaTotal / maxValor) * 100 : 0,
    },
    semMovimentacao: maxValor <= 0,
  };
}

/**
 * Monta o subtítulo contextual do card Resumo Financeiro.
 * @param {{ modo?: 'total' | 'media' | string, mesInicial: number, anoInicial: number, mesFinal: number, anoFinal: number, quantidadeMeses?: number }} params
 * @returns {string}
 */
export function formatarSubtituloResumo({
  modo,
  mesInicial,
  anoInicial,
  mesFinal,
  anoFinal,
  quantidadeMeses,
}) {
  const meses =
    quantidadeMeses ?? contarMesesPeriodo(mesInicial, anoInicial, mesFinal, anoFinal);
  const modoEfetivo = normalizarModoResumo(modo ?? 'total', meses);
  const periodo = formatarPeriodoCurto(mesInicial, anoInicial, mesFinal, anoFinal);

  if (meses <= 1) {
    return `Valores totais · ${periodo}`;
  }

  if (modoEfetivo === 'media') {
    return `Média mensal · ${periodo} (÷ ${meses} meses)`;
  }

  return `Valores totais · ${periodo} (${meses} meses)`;
}
