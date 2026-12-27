/**
 * Regras de exibição/ação do status "paga" de uma despesa.
 * O mês de referência é sempre o mês calendário local do dispositivo.
 */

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
