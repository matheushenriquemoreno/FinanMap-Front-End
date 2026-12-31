/**
 * Regras de exibição, filtragem, resumo e ação do status "paga" de uma despesa.
 * O mês de referência é sempre o mês calendário local do dispositivo.
 */

export const FILTRO_STATUS_DESPESA = {
  TODAS: 'todas',
  PENDENTES: 'pendentes',
  PAGAS: 'pagas',
};

function normalizarTextoBusca(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * @param {{ ano?: number, mes?: number }} periodo
 * @param {Date} referencia
 * @returns {number}
 */
function chaveMes(periodo, referencia) {
  if (periodo && Number.isFinite(Number(periodo.ano)) && Number.isFinite(Number(periodo.mes))) {
    return Number(periodo.ano) * 12 + (Number(periodo.mes) - 1);
  }
  return referencia.getFullYear() * 12 + referencia.getMonth();
}

/**
 * @param {{ ano?: number, mes?: number }} periodo
 * @param {Date} [referencia]
 * @returns {boolean}
 */
export function ehMesPosteriorAoAtual(periodo, referencia = new Date()) {
  const mesAtual = referencia.getFullYear() * 12 + referencia.getMonth();
  return chaveMes(periodo, referencia) > mesAtual;
}

/**
 * Retorna se o status "paga" pode ser exibido/alternado no período informado.
 * Mês atual e meses passados são sempre permitidos; meses futuros só são
 * permitidos quando a preferência da conta está ligada.
 *
 * @param {{ ano?: number, mes?: number }} periodo
 * @param {boolean} [permitirEmMesesFuturos]
 * @param {Date} [referencia]
 * @returns {boolean}
 */
export function podeMarcarPagaNoPeriodo(
  periodo,
  permitirEmMesesFuturos = false,
  referencia = new Date(),
) {
  if (permitirEmMesesFuturos === true) return true;
  return !ehMesPosteriorAoAtual(periodo, referencia);
}

/**
 * Seleciona, dentre as despesas marcadas, somente as que ainda não estão
 * pagas e possuem id — as já pagas são ignoradas sem nova chamada à API.
 *
 * @template {{ id?: string | null, paga?: boolean }} T
 * @param {T[]} [despesas]
 * @returns {T[]}
 */
export function filtrarDespesasNaoPagasSelecionadas(despesas = []) {
  return despesas.filter((despesa) => despesa && despesa.id && despesa.paga !== true);
}

/**
 * Retorna apenas as despesas principais da listagem (exclui filhas vinculadas a agrupadora).
 * @template T
 * @param {T[]} despesas
 * @returns {T[]}
 */
export function obterDespesasPrincipais(despesas) {
  if (!Array.isArray(despesas)) return [];
  return despesas.filter((despesa) => !despesa?.idDespesaAgrupadora);
}

/**
 * Calcula quantitativos e valores de despesas pagas e pendentes.
 * @param {Array<{ valor?: number, paga?: boolean, idDespesaAgrupadora?: string }>} despesas
 * @returns {{
 *   total: number,
 *   pagas: number,
 *   pendentes: number,
 *   percentualPagas: number,
 *   valorTotal: number,
 *   valorPago: number,
 *   valorPendente: number,
 * }}
 */
export function calcularResumoPagamentoDespesas(despesas) {
  const principais = obterDespesasPrincipais(despesas);

  let pagas = 0;
  let valorTotal = 0;
  let valorPago = 0;

  for (const despesa of principais) {
    const valor = Number(despesa?.valor) || 0;
    valorTotal += valor;

    if (despesa?.paga === true) {
      pagas += 1;
      valorPago += valor;
    }
  }

  const total = principais.length;
  const pendentes = total - pagas;
  const valorPendente = Math.max(0, valorTotal - valorPago);
  const percentualPagas = total > 0 ? Math.round((pagas / total) * 100) : 0;

  return {
    total,
    pagas,
    pendentes,
    percentualPagas,
    valorTotal,
    valorPago,
    valorPendente,
  };
}

/**
 * Calcula quantitativos e valores das despesas filhas de uma agrupadora.
 * Quando a agrupadora está paga, todas as filhas aparecem como pagas visualmente.
 * @param {Array<{ valor?: number, paga?: boolean }>} [despesasFilhas]
 * @param {boolean} [agrupadoraPaga]
 * @returns {{
 *   total: number,
 *   pagas: number,
 *   pendentes: number,
 *   percentualPagas: number,
 *   valorTotal: number,
 *   valorPago: number,
 *   valorPendente: number,
 * }}
 */
export function calcularResumoDespesasAgrupadas(despesasFilhas, agrupadoraPaga = false) {
  const filhas = Array.isArray(despesasFilhas) ? despesasFilhas : [];

  let pagas = 0;
  let valorTotal = 0;
  let valorPago = 0;

  for (const filha of filhas) {
    const valor = Number(filha?.valor) || 0;
    const estaPagaVisual = filha?.paga === true || agrupadoraPaga === true;

    valorTotal += valor;
    if (estaPagaVisual) {
      pagas += 1;
      valorPago += valor;
    }
  }

  const total = filhas.length;
  const pendentes = total - pagas;
  const valorPendente = Math.max(0, valorTotal - valorPago);
  const percentualPagas = total > 0 ? Math.round((pagas / total) * 100) : 0;

  return {
    total,
    pagas,
    pendentes,
    percentualPagas,
    valorTotal,
    valorPago,
    valorPendente,
  };
}

/**
 * Filtra as despesas principais por status de pagamento e texto de busca (descrição/categoria).
 * @template T
 * @param {T[]} despesas
 * @param {{ status?: string, termo?: string }} [opcoes]
 * @returns {T[]}
 */
export function filtrarDespesas(despesas, opcoes = {}) {
  const { status = FILTRO_STATUS_DESPESA.TODAS, termo = '' } = opcoes;
  const termoNormalizado = normalizarTextoBusca(termo);

  return obterDespesasPrincipais(despesas).filter((despesa) => {
    const estaPaga = despesa?.paga === true;

    if (status === FILTRO_STATUS_DESPESA.PAGAS && !estaPaga) {
      return false;
    }

    if (status === FILTRO_STATUS_DESPESA.PENDENTES && estaPaga) {
      return false;
    }

    if (!termoNormalizado) {
      return true;
    }

    const correspondePrincipal =
      normalizarTextoBusca(despesa?.descricao).includes(termoNormalizado) ||
      normalizarTextoBusca(despesa?.categoriaNome).includes(termoNormalizado);

    if (correspondePrincipal) {
      return true;
    }

    const filhas = Array.isArray(despesa?.despesasFilhas) ? despesa.despesasFilhas : [];
    return filhas.some(
      (filha) =>
        normalizarTextoBusca(filha?.descricao).includes(termoNormalizado) ||
        normalizarTextoBusca(filha?.categoriaNome).includes(termoNormalizado),
    );
  });
}

/**
 * Retorna a mensagem de tooltip adequada para o pill de status de pagamento.
 * @param {{ estaPaga: boolean, agrupadoraPaga?: boolean, podeEditar?: boolean }} params
 * @returns {string}
 */
export function obterTooltipStatusDespesa({ estaPaga, agrupadoraPaga = false, podeEditar = true }) {
  if (!estaPaga && agrupadoraPaga) {
    return podeEditar
      ? 'Paga via despesa agrupadora — clique para marcar esta despesa individualmente'
      : 'Paga via despesa agrupadora';
  }

  if (estaPaga) {
    return podeEditar
      ? 'Despesa paga — clique para voltar para pendente'
      : 'Despesa paga';
  }

  return podeEditar
    ? 'Despesa pendente — clique para marcar como paga'
    : 'Despesa ainda não paga';
}
