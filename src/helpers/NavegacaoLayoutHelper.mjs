export const LIMITE_MOBILE = 600;
export const LIMITE_DESKTOP = 1100;

export const ITENS_MENU = [
  {
    id: 'mes-a-mes',
    label: 'Mês a Mês',
    icon: 'edit_calendar',
    to: '/',
    rotas: ['/', '/despesas', '/investimentos'],
  },
  { id: 'dashboard', label: 'Dashboard', icon: 'equalizer', to: '/dashbord', rotas: ['/dashbord'] },
  { id: 'metas', label: 'Metas Financeiras', icon: 'emoji_events', to: '/metas', rotas: ['/metas'] },
  {
    id: 'compras-planejadas',
    label: 'Compras Planejadas',
    icon: 'shopping_cart',
    to: '/compras-planejadas',
    rotas: ['/compras-planejadas'],
  },
  {
    id: 'custos-fixos',
    label: 'Custos Fixos',
    icon: 'receipt_long',
    to: '/custos-fixos',
    rotas: ['/custos-fixos'],
  },
];

export const TITULO_PADRAO = 'FinanMap';

function normalizarCaminho(caminho) {
  const semQuery = String(caminho ?? '/').split(/[?#]/)[0].toLowerCase();
  const semBarraFinal = semQuery.length > 1 ? semQuery.replace(/\/+$/, '') : semQuery;
  return semBarraFinal || '/';
}

/** BR-008: Custos Fixos não aparece em modo compartilhado. */
export function obterItensMenuVisiveis(emModoCompartilhado) {
  return ITENS_MENU.filter((item) => !(emModoCompartilhado && item.id === 'custos-fixos'));
}

export function obterItemAtivo(caminho) {
  const alvo = normalizarCaminho(caminho);
  return ITENS_MENU.find((item) => item.rotas.includes(alvo)) ?? null;
}

export function obterTituloTela(caminho) {
  return obterItemAtivo(caminho)?.label ?? TITULO_PADRAO;
}

export function obterFaixaViewport(largura) {
  if (largura < LIMITE_MOBILE) return 'mobile';
  if (largura < LIMITE_DESKTOP) return 'tablet';
  return 'desktop';
}

/** Estado inicial do drawer em cada faixa (também aplicado ao cruzar um limite). */
export function obterEstadoPadraoDrawer(faixa) {
  if (faixa === 'desktop') return { aberto: true, mini: false, miniToOverlay: false };
  if (faixa === 'tablet') return { aberto: true, mini: true, miniToOverlay: true };
  return { aberto: false, mini: false, miniToOverlay: false };
}

/** Clique no botão hambúrguer. */
export function alternarDrawer(faixa, estado) {
  if (faixa === 'mobile') return { ...estado, aberto: !estado.aberto, mini: false };
  return { ...estado, aberto: true, mini: !estado.mini };
}

/** Seleção de item de navegação ou clique fora: tablet volta ao mini-rail, celular fecha. */
export function recolherDrawerAposNavegacao(faixa, estado) {
  if (faixa === 'mobile') return { ...estado, aberto: false, mini: false };
  if (faixa === 'tablet') return { ...estado, aberto: true, mini: true };
  return { ...estado };
}

/** Gera até 2 iniciais para o avatar compacto do proprietário compartilhado. */
export function obterIniciaisNome(nome) {
  const partes = String(nome ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (partes.length === 0) return '??';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

/** Dados normalizados de exibição para o dock e o seletor em modo compartilhado. */
export function obterInfoModoCompartilhado(contextoAtivo) {
  if (!contextoAtivo?.proprietarioId) {
    return {
      ativo: false,
      proprietarioNome: '',
      iniciais: '',
      podeEditar: true,
      permissaoLabel: '',
      permissaoCurta: '',
    };
  }
  const proprietarioNome = String(contextoAtivo.proprietarioNome ?? '').trim() || 'Conta compartilhada';
  const podeEditar = contextoAtivo.permissao === 'Editar';
  return {
    ativo: true,
    proprietarioNome,
    iniciais: obterIniciaisNome(proprietarioNome),
    podeEditar,
    permissaoLabel: podeEditar ? 'Edição' : 'Somente leitura',
    permissaoCurta: podeEditar ? 'Edição' : 'Leitura',
  };
}

/** Valor, rótulo e ícone do seletor de contexto a partir do contexto ativo da store. */
export function obterApresentacaoContexto(contextoAtivo) {
  const info = obterInfoModoCompartilhado(contextoAtivo);
  if (!info.ativo) {
    return { valor: '', label: 'Meus Dados', icone: 'person', compartilhado: false, iniciais: '', podeEditar: true };
  }
  return {
    valor: contextoAtivo.proprietarioId,
    label: `Dados de ${info.proprietarioNome}`,
    icone: 'share',
    compartilhado: true,
    iniciais: info.iniciais,
    podeEditar: info.podeEditar,
  };
}
