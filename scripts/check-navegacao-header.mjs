import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  alternarDrawer,
  obterApresentacaoContexto,
  obterEstadoPadraoDrawer,
  obterFaixaViewport,
  obterInfoModoCompartilhado,
  obterIniciaisNome,
  obterItemAtivo,
  obterItensMenuVisiveis,
  obterTituloTela,
  recolherDrawerAposNavegacao,
} from '../src/helpers/NavegacaoLayoutHelper.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const failures = [];

const read = (path) => readFile(join(root, path), 'utf8');
const esperar = (condicao, mensagem) => {
  if (!condicao) failures.push(mensagem);
};
const igual = (atual, esperado, mensagem) =>
  esperar(
    JSON.stringify(atual) === JSON.stringify(esperado),
    `${mensagem} (esperado ${JSON.stringify(esperado)}, obtido ${JSON.stringify(atual)})`,
  );

// S1 - criterio 2: exatamente um item ativo por rota
const rotasAtivas = {
  '/': 'mes-a-mes',
  '/Despesas': 'mes-a-mes',
  '/Investimentos': 'mes-a-mes',
  '/dashbord': 'dashboard',
  '/metas': 'metas',
  '/compras-planejadas': 'compras-planejadas',
  '/custos-fixos': 'custos-fixos',
};
for (const [rota, id] of Object.entries(rotasAtivas)) {
  igual(obterItemAtivo(rota)?.id, id, `criterio 2: rota ${rota}`);
}
igual(obterItemAtivo('/desconhecida'), null, 'criterio 2: rota desconhecida nao tem item ativo');

// S1 - criterio 3: titulo mobile e fallback
igual(obterTituloTela('/'), 'Mês a Mês', 'criterio 3: titulo de /');
igual(obterTituloTela('/dashbord'), 'Dashboard', 'criterio 3: titulo de /dashbord');
igual(obterTituloTela('/metas'), 'Metas Financeiras', 'criterio 3: titulo de /metas');
igual(obterTituloTela('/compras-planejadas'), 'Compras Planejadas', 'criterio 3: titulo compras');
igual(obterTituloTela('/custos-fixos'), 'Custos Fixos', 'criterio 3: titulo custos fixos');
igual(obterTituloTela('/xyz'), 'FinanMap', 'criterio 3: fallback FinanMap');

// S1 - criterios 4 e 5: BR-008 e rotulo Dashboard
igual(
  obterItensMenuVisiveis(true).map((i) => i.label),
  ['Mês a Mês', 'Dashboard', 'Metas Financeiras', 'Compras Planejadas'],
  'criterio 4: modo compartilhado oculta Custos Fixos',
);
igual(obterItensMenuVisiveis(false).length, 5, 'criterio 4: modo proprio exibe 5 itens');
esperar(
  !obterItensMenuVisiveis(false).some((i) => i.label === 'Dashbord'),
  'criterio 5: rotulo nao pode ser Dashbord',
);
igual(obterItensMenuVisiveis(false)[1].to, '/dashbord', 'criterio 5: rota /dashbord preservada');

// S2 - criterios 6 a 10
igual(obterFaixaViewport(599), 'mobile', 'faixa 599');
igual(obterFaixaViewport(600), 'tablet', 'faixa 600');
igual(obterFaixaViewport(1099), 'tablet', 'faixa 1099');
igual(obterFaixaViewport(1100), 'desktop', 'faixa 1100');

const desktop = obterEstadoPadraoDrawer('desktop');
const tablet = obterEstadoPadraoDrawer('tablet');
const mobile = obterEstadoPadraoDrawer('mobile');
igual(desktop, { aberto: true, mini: false, miniToOverlay: false }, 'criterio 6: padrao desktop');
igual(tablet, { aberto: true, mini: true, miniToOverlay: true }, 'criterio 7: padrao tablet');
igual(mobile, { aberto: false, mini: false, miniToOverlay: false }, 'criterio 8: padrao mobile');

const desktopMini = alternarDrawer('desktop', desktop);
igual([desktopMini.aberto, desktopMini.mini], [true, true], 'criterio 6: hamburguer recolhe no mini-rail');
igual(alternarDrawer('desktop', desktopMini).mini, false, 'criterio 6: hamburguer expande de novo');

const tabletExpandido = alternarDrawer('tablet', tablet);
igual([tabletExpandido.aberto, tabletExpandido.mini], [true, false], 'criterio 7: hamburguer expande overlay');
igual(alternarDrawer('tablet', tabletExpandido).mini, true, 'criterio 7: segundo clique volta ao mini-rail');
igual(recolherDrawerAposNavegacao('tablet', tabletExpandido).mini, true, 'criterio 7: navegar/clicar fora volta ao mini-rail');
igual(recolherDrawerAposNavegacao('tablet', tablet).mini, true, 'criterio 7: mini-rail permanece mini');

const mobileAberto = alternarDrawer('mobile', mobile);
igual(mobileAberto.aberto, true, 'criterio 8: hamburguer abre no celular');
igual(alternarDrawer('mobile', mobileAberto).aberto, false, 'criterio 8: segundo clique fecha');
igual(recolherDrawerAposNavegacao('mobile', mobileAberto).aberto, false, 'criterio 8: navegar fecha');
igual(recolherDrawerAposNavegacao('desktop', desktop), desktop, 'desktop nao muda ao navegar');

// S3 - criterios 12 e 13: contexto derivado da store e dados do dock compartilhado
igual(
  obterApresentacaoContexto(null),
  { valor: '', label: 'Meus Dados', icone: 'person', compartilhado: false, iniciais: '', podeEditar: true },
  'criterio 12: Meus Dados',
);
igual(
  obterApresentacaoContexto({ proprietarioId: 'abc', proprietarioNome: 'Ana Souza', permissao: 'Editar' }),
  { valor: 'abc', label: 'Dados de Ana Souza', icone: 'share', compartilhado: true, iniciais: 'AS', podeEditar: true },
  'criterio 12: contexto compartilhado com edicao',
);
igual(
  obterInfoModoCompartilhado(null),
  { ativo: false, proprietarioNome: '', iniciais: '', podeEditar: true, permissaoLabel: '', permissaoCurta: '' },
  'AD-004: dock inativo em Meus Dados',
);
igual(
  obterInfoModoCompartilhado({ proprietarioId: 'u1', proprietarioNome: 'Maria Silva', permissao: 'Visualizar' }),
  {
    ativo: true,
    proprietarioNome: 'Maria Silva',
    iniciais: 'MS',
    podeEditar: false,
    permissaoLabel: 'Somente leitura',
    permissaoCurta: 'Leitura',
  },
  'AD-004: dock somente leitura',
);
igual(
  obterInfoModoCompartilhado({ proprietarioId: 'u2', permissao: 'Visualizar' }).proprietarioNome,
  'Conta compartilhada',
  'AD-004: fallback seguro quando proprietarioNome esta ausente',
);
igual(obterIniciaisNome('Carlos'), 'CA', 'iniciais de nome unico');
igual(obterIniciaisNome('Maria da Silva'), 'MS', 'iniciais de nome composto');
igual(obterIniciaisNome(''), '??', 'iniciais fallback vazio');

// Verificacoes de template
const layout = await read('src/layouts/MainLayout.vue');
const appStyles = await read('src/css/app.scss');
const dateDisplay = await read('src/components/DateDisplay.vue');
const mensal = await read('src/pages/GerenciamentoMensal/GerenciamentoMensalPageIndex.vue');
const dashboard = await read('src/pages/Dashbord/dashbord-Gerenciamento-Mensal.vue');
const metas = await read('src/pages/MetasFinanceiras/MetasFinanceirasPage.vue');
const compras = await read('src/pages/ComprasPlanejadas/ComprasPlanejadasPage.vue');
const custosFixos = await read('src/pages/CustosFixos/CustosFixosPage.vue');
const categoriaConfig = await read('src/components/Configuracoes/CategoriaConfig.vue');
const dock = await read('src/components/Compartilhamento/ModoCompartilhadoDock.vue');

// S1 - criterio 1 e AD-004 (dock unico no shell, sem banner duplicado por pagina)
esperar(!/q-breadcrumbs/.test(mensal), 'criterio 1: Mes a Mes nao deve ter q-breadcrumbs');
esperar(!/q-breadcrumbs/.test(dashboard), 'criterio 1: Dashboard nao deve ter q-breadcrumbs');
esperar(/cards-resumo\s*\{[^}]*display:\s*grid[^}]*padding:\s*0/.test(mensal) && /cards-resumo\s*>\s*\.cost-card\s*\{[^}]*width:\s*100%/.test(mensal), 'cards de valores de Mes a Mes devem usar grid uniforme sem padding proprio');
esperar(/\.mes-a-mes-container\s*\{[^}]*max-width:\s*1200px[^}]*margin:\s*0 auto/.test(mensal) && /max-width:\s*1008px/.test(mensal), 'Mes a Mes limita tabela a 1200px e cards de resumo a 1008px centralizados em telas largas');
esperar(/--page-padding:\s*24px/.test(appStyles) && /--page-padding-mobile:\s*12px/.test(appStyles) && /\.page-content-shell\s*\{/.test(appStyles), 'AD-005: tokens globais de espacamento das telas definidos em src/css/app.scss');
esperar(/class="page-content-shell"/.test(layout) && !/q-pa-xs/.test(layout), 'AD-005: MainLayout centraliza o padding das telas via .page-content-shell');
esperar(!/<q-page[^>]*\bpadding\b/.test(dashboard) && !/q-pa-lg/.test(metas) && !/q-pa-lg/.test(compras) && !/q-pa-lg/.test(custosFixos), 'AD-005: paginas autenticadas nao devem duplicar padding externo proprio');
esperar(!/BannerModoCompartilhado/.test(mensal), 'AD-004: Mes a Mes nao duplica BannerModoCompartilhado (coberto pelo dock no shell)');
esperar(!/BannerModoCompartilhado/.test(dashboard), 'AD-004: Dashboard nao duplica BannerModoCompartilhado (coberto pelo dock no shell)');
esperar(/<ModoCompartilhadoDock/.test(layout) && /conteudo-com-dock/.test(layout), 'AD-004: MainLayout centraliza o ModoCompartilhadoDock e reserva padding-bottom');
esperar(/obterInfoModoCompartilhado/.test(dock) && /desativarContexto/.test(dock) && /role="status"/.test(dock), 'AD-004: dock usa helper puro, permite voltar para Meus Dados e tem role status');
esperar(/BannerModoCompartilhado/.test(categoriaConfig), 'AD-004: modal CategoriaConfig (fora do router-view) mantem aviso proprio');
esperar(/:show-action="compartilhamentoStore\.podeEditar"/.test(metas), 'AD-004: Metas Financeiras respeita podeEditar no botao Nova Meta');
esperar(/filtroExibido/.test(metas) && /alturaMinimaTravada/.test(metas) && /carregandoInicial/.test(metas) && /recarregando/.test(metas), 'Metas Financeiras mantem cards montados com overlay e altura travada na troca de filtro');
const modalCriarMeta = await read('src/components/MetasFinanceiras/ModalCriarMeta.vue');
const modalCompraForm = await read('src/components/ComprasPlanejadas/CompraPlanejadaFormModal.vue');
const modalCriarCusto = await read('src/components/CustosFixos/ModalCriarCustoFixo.vue');
const modalEditarCusto = await read('src/components/CustosFixos/ModalEditarCustoFixo.vue');
esperar(/\.fm-modal\s*\{/.test(appStyles) && /\.fm-modal__footer\s*\{/.test(appStyles), 'design system .fm-modal definido em src/css/app.scss');
for (const [nome, conteudo] of [
  ['ModalCriarMeta', modalCriarMeta],
  ['CompraPlanejadaFormModal', modalCompraForm],
  ['ModalCriarCustoFixo', modalCriarCusto],
  ['ModalEditarCustoFixo', modalEditarCusto],
]) {
  esperar(/fm-modal/.test(conteudo) && /fm-modal__footer/.test(conteudo) && /hide-bottom-space/.test(conteudo), `${nome} deve seguir o design system .fm-modal`);
}
esperar(/:show-action="compartilhamentoStore\.podeEditar"/.test(compras), 'AD-004: Compras Planejadas respeita podeEditar no botao Nova Compra');
esperar(/emModoCompartilhado/.test(custosFixos) && /router\.replace\('\/'\)/.test(custosFixos), 'BR-008: Custos Fixos redireciona para / em modo compartilhado');
esperar(/NavegacaoLayoutHelper/.test(layout), 'Layout deve usar NavegacaoLayoutHelper.');
esperar(!/Dashbord</.test(layout), 'criterio 5: layout nao deve exibir o rotulo Dashbord');
esperar(/UserAvatar/.test(layout), 'criterio 9: layout mantem UserAvatar');
esperar(/tituloTela/.test(layout) && /screen\.gt\.xs/.test(layout) && /v-else/.test(layout), 'criterio 3: header exibe titulo da tela no mobile');

// S2 - criterios 6 a 10
esperar(/:mini="/.test(layout) && /mini-to-overlay/.test(layout), 'criterios 6-9: drawer com mini e mini-to-overlay');
esperar(/q-tooltip/.test(layout) && /drawerMini/.test(layout), 'criterio 9: tooltip no mini-rail');
esperar(/aria-label="Menu"/.test(layout), 'criterio 6: botao hamburguer com aria-label Menu');
esperar(/menu-ativo/.test(layout), 'criterio 9: destaque visual do item ativo no layout');
esperar(/&\.menu-ativo/.test(appStyles) && !/q-router-link--active/.test(appStyles), 'criterio 10: dark mode destaca somente o item ativo exclusivo');
esperar(/behavior="desktop"/.test(layout) && /:overlay="faixaViewport === 'mobile'"/.test(layout) && !/q-mini-drawer-hide/.test(layout), 'criterio 8: overlay mobile mantem header e hamburguer acessiveis (F4) e exibe rotulos');
esperar(/\.drawer-backdrop-overlay\s*\{[^}]*inset:\s*60px 0 0 0/.test(layout) && /faixaViewport\.value === 'mobile' && drawerEstado\.value\.aberto/.test(layout), 'criterio 8: backdrop mobile abaixo do header de 60px permite clicar fora e no hamburguer (F4)');
esperar(/@click="recolherDrawer"/.test(layout), 'criterios 7-8: clicar na rota ja ativa tambem recolhe/fecha o drawer (F3)');
esperar(/<q-space\s+v-if="\$q\.screen\.gt\.xs"\s*\/>/.test(layout), 'criterio 3: q-space nao rouba espaco do titulo mobile (F2)');
esperar(/\.marca-header\s*\{[^}]*flex-shrink:\s*0/.test(layout), 'criterio 15: marca FinanMap nao e cortada em 600px (F1)');
esperar(/white-space:\s*nowrap/.test(dateDisplay) && /month:\s*'short'/.test(dateDisplay), 'criterio 15: DateDisplay compacto em linha unica abaixo de 860px (F1)');
esperar(!/show-if-above/.test(layout), 'criterios 6-8: estado do drawer controlado pelo helper');
// S3 - criterios 11 a 14
const seletor = await read('src/components/Compartilhamento/ContextoSelector.vue');
esperar(/flex-wrap:\s*nowrap/.test(seletor), 'criterio 11: seletor com flex-wrap nowrap');
esperar(/:deep\(\.q-btn__content\)/.test(seletor), 'criterio 11: seletor controla q-btn__content');
esperar(/height:\s*(3[0-8]|[12]\d)px/.test(seletor), 'criterio 11: altura do seletor <= 38px');
esperar(!/bg-white/.test(seletor.split('<q-menu')[0]), 'criterio 11: sem bloco branco no botao do header');
esperar(/ellipsis/.test(seletor), 'criterio 11: rotulo com ellipsis');
esperar(/obterApresentacaoContexto/.test(seletor), 'criterio 13: seletor deriva contexto da store');
esperar(!/contextSelecionadoInternal|onMounted/.test(seletor), 'criterio 13: sem estado interno dessincronizavel');
esperar(/min-width:\s*0/.test(layout), 'criterio 14: toolbar com min-width 0');
esperar(/themeStore\.toggleTheme\(\)/.test(layout) && !/v-if="\$q\.screen\.xs"/.test(layout), 'criterio 14: tema permanece na toolbar em todas as larguras');
esperar(/DateDisplay/.test(layout) && /icon="share"/.test(seletor) && /convitesPendentes/.test(seletor), 'criterio 15: header mantem DateDisplay e compartilhar com badge');
if (failures.length > 0) {
  console.error('Falha na navegacao do header/menu:\n');
  failures.forEach((falha) => console.error(`- ${falha}`));
  process.exitCode = 1;
} else {
  console.log('Navegacao do header/menu validada.');
}
