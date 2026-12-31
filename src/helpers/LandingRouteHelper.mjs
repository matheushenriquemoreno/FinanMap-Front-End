export const ROTA_LANDING = '/apresentacao';

export const ROTAS_PUBLICAS = [ROTA_LANDING, '/login', '/register', '/verify'];

/**
 * Normaliza um caminho de rota removendo query string, hash e barras finais.
 * Preserva '/' para a raiz.
 * @param {string} path
 * @returns {string}
 */
export function normalizarCaminhoRota(path) {
  const semQuery = String(path ?? '/').split(/[?#]/)[0].trim().toLowerCase();
  const comBarraInicial = semQuery.startsWith('/') ? semQuery : `/${semQuery}`;
  const semBarraFinal = comBarraInicial.length > 1 ? comBarraInicial.replace(/\/+$/, '') : comBarraInicial;
  return semBarraFinal || '/';
}

/**
 * Indica se a rota pode ser acessada sem sessão autenticada.
 * @param {string} path
 * @returns {boolean}
 */
export function ehRotaPublica(path) {
  const normalizado = normalizarCaminhoRota(path);
  return ROTAS_PUBLICAS.includes(normalizado);
}

/**
 * Define o redirecionamento para visitantes sem sessão válida,
 * conforme docs/landing-page-fluxo.md.
 * Retorna null quando a navegação pode prosseguir normalmente.
 * @param {string} path
 * @returns {{ name: string } | null}
 */
export function resolverDestinoSemSessao(path) {
  const normalizado = normalizarCaminhoRota(path);

  if (normalizado === '/') {
    return { name: 'LandingPage' };
  }

  if (ehRotaPublica(normalizado)) {
    return null;
  }

  return { name: 'LoginPage' };
}

/**
 * Define o redirecionamento para usuários com sessão válida,
 * conforme docs/landing-page-fluxo.md.
 * Usuários logados que acessarem /apresentacao são redirecionados para '/'.
 * @param {string} path
 * @returns {string | null}
 */
export function resolverDestinoComSessao(path) {
  const normalizado = normalizarCaminhoRota(path);

  if (normalizado === ROTA_LANDING) {
    return '/';
  }

  return null;
}
