import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ROTA_LANDING,
  ROTAS_PUBLICAS,
  ehRotaPublica,
  resolverDestinoComSessao,
  resolverDestinoSemSessao,
} from '../src/helpers/LandingRouteHelper.mjs';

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

// 1. Matriz de rotas conforme docs/landing-page-fluxo.md
igual(ROTA_LANDING, '/apresentacao', 'ROTA_LANDING deve ser /apresentacao');
igual(
  ROTAS_PUBLICAS,
  ['/apresentacao', '/login', '/register', '/verify'],
  'ROTAS_PUBLICAS deve conter /apresentacao, /login, /register e /verify',
);

// Visitante deslogado
igual(resolverDestinoSemSessao('/'), { name: 'LandingPage' }, 'deslogado em / vai para LandingPage');
igual(resolverDestinoSemSessao('/apresentacao'), null, 'deslogado em /apresentacao acessa LandingPage');
igual(resolverDestinoSemSessao('/apresentacao/'), null, 'deslogado em /apresentacao/ acessa LandingPage');
igual(resolverDestinoSemSessao('/login'), null, 'deslogado em /login acessa LoginPage');
igual(resolverDestinoSemSessao('/register'), null, 'deslogado em /register acessa CadastroPage');
igual(resolverDestinoSemSessao('/verify'), null, 'deslogado em /verify acessa ConfirmarCodigoLoginPage');

for (const rotaPrivada of [
  '/dashbord',
  '/metas',
  '/compras-planejadas',
  '/custos-fixos',
  '/Despesas',
  '/Investimentos',
]) {
  igual(
    resolverDestinoSemSessao(rotaPrivada),
    { name: 'LoginPage' },
    `deslogado em ${rotaPrivada} vai para LoginPage`,
  );
  esperar(!ehRotaPublica(rotaPrivada), `${rotaPrivada} nao deve ser rota publica`);
}

// Usuario com sessao valida
igual(resolverDestinoComSessao('/apresentacao'), '/', 'logado em /apresentacao vai para /');
igual(resolverDestinoComSessao('/APRESENTACAO/'), '/', 'logado em /APRESENTACAO/ vai para /');
for (const rota of ['/', '/dashbord', '/metas', '/compras-planejadas', '/custos-fixos', '/login', '/register', '/verify']) {
  igual(resolverDestinoComSessao(rota), null, `logado em ${rota} mantem comportamento atual`);
}

// 2. Configuracao de routes.ts e router/index.ts
const routesTs = await read('src/router/routes.ts');
const routerIndexTs = await read('src/router/index.ts');

esperar(
  /path:\s*['"]\/apresentacao['"][\s\S]*?name:\s*['"]LandingPage['"][\s\S]*?import\(['"]src\/pages\/Landing\/LandingPage\.vue['"]\)/.test(
    routesTs,
  ),
  'routes.ts deve registrar /apresentacao com name LandingPage e lazy import de LandingPage.vue',
);

const indiceLanding = routesTs.indexOf('/apresentacao');
const indiceMainLayout = routesTs.indexOf('layouts/MainLayout.vue');
esperar(
  indiceLanding !== -1 && indiceMainLayout !== -1 && indiceLanding < indiceMainLayout,
  'rota /apresentacao deve estar fora de MainLayout.vue',
);

esperar(
  /LandingRouteHelper\.mjs/.test(routerIndexTs) &&
    /resolverDestinoSemSessao/.test(routerIndexTs) &&
    /resolverDestinoComSessao/.test(routerIndexTs),
  'router/index.ts deve usar LandingRouteHelper.mjs',
);
esperar(
  /shouldClearTokenOnRefreshError/.test(routerIndexTs),
  'router/index.ts deve preservar shouldClearTokenOnRefreshError para erros de rede no refresh',
);

// 3. Guardas da LandingPage e subcomponentes
const landingVue = await read('src/pages/Landing/LandingPage.vue');
esperar(!/MainLayout/.test(landingVue), 'LandingPage.vue nao deve usar MainLayout');
esperar(!/ModoCompartilhadoDock/.test(landingVue), 'LandingPage.vue nao deve montar ModoCompartilhadoDock');
esperar(/themeStore\.initTheme\(/.test(landingVue), 'LandingPage.vue deve chamar themeStore.initTheme()');
esperar(/themeStore\.toggleTheme\(/.test(landingVue), 'LandingPage.vue deve permitir alternar tema claro/escuro');
esperar(/to=["']\/login["']/.test(landingVue), 'LandingPage.vue deve ter link para /login');
esperar(/to=["']\/register["']/.test(landingVue), 'LandingPage.vue deve ter link para /register');
esperar(!/overflow-x:\s*hidden/.test(landingVue), 'LandingPage.vue deve usar overflow-x: clip para preservar position: sticky');
esperar(/prefers-reduced-motion/.test(landingVue), 'LandingPage.vue deve respeitar prefers-reduced-motion');
esperar(
  /fm-skip-link/.test(landingVue) && /conteudo-principal/.test(landingVue),
  'LandingPage.vue deve oferecer skip link acessivel para o conteudo principal',
);

const arquivosLanding = [
  'src/pages/Landing/LandingPage.vue',
  'src/components/Landing/LandingHeroCanvas.vue',
  'src/components/Landing/LandingDepthPortal.vue',
  'src/components/Landing/LandingWavesCanvas.vue',
  'src/components/Landing/LandingProductTour.vue',
  'src/components/Landing/LandingManifesto.vue',
  'src/components/Landing/LandingCapabilitiesBento.vue',
  'src/composables/landing/useLandingMotion.ts',
];

for (const arquivo of arquivosLanding) {
  const fullPath = join(root, arquivo);
  esperar(existsSync(fullPath), `arquivo obrigatorio ausente: ${arquivo}`);
  if (!existsSync(fullPath)) continue;

  const conteudo = await read(arquivo);
  esperar(!/href=["']#/.test(conteudo), `${arquivo} nao deve usar href="#..." (quebra modo hash do Vue Router)`);
  esperar(!/https?:\/\/(cdn\.|fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdnjs\.)/i.test(conteudo), `${arquivo} nao deve carregar CDN externa (CSP de nginx.conf)`);
}

// 4. Assets reais em alta definicao 2x (.png) claro e escuro
const assetsEsperados = [
  'mes-a-mes-light.png',
  'mes-a-mes-dark.png',
  'dashboard-light.png',
  'dashboard-dark.png',
  'metas-light.png',
  'metas-dark.png',
  'compras-light.png',
  'compras-dark.png',
  'custos-fixos-light.png',
  'custos-fixos-dark.png',
  'compartilhado-light.png',
  'compartilhado-dark.png',
  'tour-desktop-dark.webm',
  'tour-mobile-dark.webm',
  'tour-mobile-poster-dark.png',
];
for (const asset of assetsEsperados) {
  esperar(
    existsSync(join(root, 'src/assets/landing', asset)),
    `asset real da landing ausente: src/assets/landing/${asset}`,
  );
}

// 4.1. Regras de copy e interatividade dos refinamentos
const bentoVue = await read('src/components/Landing/LandingCapabilitiesBento.vue');
esperar(
  /Lembretes de custos fixos por e-mail/.test(bentoVue) && /Notificação por e-mail/.test(bentoVue),
  'LandingCapabilitiesBento.vue deve informar explicitamente que os lembretes de custos fixos sao por e-mail',
);
esperar(
  /fm-mini-modal/.test(bentoVue) && !/finanmap · despesas\/abril/.test(bentoVue),
  'LandingCapabilitiesBento.vue Card 04 deve espelhar a modal real de despesas agrupadas',
);

const tourVue = await read('src/components/Landing/LandingProductTour.vue');
esperar(
  /isAutoPlaying/.test(tourVue) &&
    /toggleAutoPlay/.test(tourVue) &&
    /aria-pressed="isAutoPlaying"/.test(tourVue) &&
    /displayProgressPercent/.test(tourVue) &&
    /is-autoplaying/.test(tourVue) &&
    /max-width:\s*1080px/.test(tourVue) &&
    /onTablistKeydown/.test(tourVue) &&
    /role="tabpanel"/.test(tourVue) &&
    /fm-tour__compact-scrubber/.test(tourVue),
  'LandingProductTour.vue deve oferecer autoplay com barra continua, modo compacto ate 1080px e acessibilidade de abas',
);
esperar(
  /Assistir vídeo/.test(tourVue) &&
    /Passar sozinho/.test(tourVue) &&
    /selectTourMode/.test(tourVue) &&
    /desktopVideoStart/.test(tourVue) &&
    /mobileVideoStart/.test(tourVue) &&
    /seekToVideoChapter/.test(tourVue) &&
    /openVideoFullscreen/.test(tourVue) &&
    /playsinline/.test(tourVue) &&
    /muted/.test(tourVue) &&
    /v-if="!isMobileViewport"/.test(tourVue) &&
    /isMobileViewport\.value\s*\|\|\s*tourMode\.value\s*===\s*'video'/.test(tourVue),
  'LandingProductTour.vue deve usar exclusivamente o modo de video no mobile e oferecer alternancia entre Assistir video e Passar sozinho no desktop, com capitulos sincronizados e tela cheia',
);

// 5. Links discretos de retorno e remodelagem visual nas telas de autenticacao
const loginVue = await read('src/pages/Autenticacao/LoginPage.vue');
const cadastroVue = await read('src/pages/Autenticacao/CadastroPage.vue');
const verifyVue = await read('src/pages/Autenticacao/ConfirmarCodigoLoginPage.vue');
const authShellPath = join(root, 'src/components/Autenticacao/AuthShell.vue');
esperar(existsSync(authShellPath), 'AuthShell.vue deve existir para compartilhar o layout de autenticacao');
esperar(/AuthShell/.test(loginVue), 'LoginPage.vue deve usar AuthShell');
esperar(/AuthShell/.test(cadastroVue), 'CadastroPage.vue deve usar AuthShell');
esperar(/AuthShell/.test(verifyVue), 'ConfirmarCodigoLoginPage.vue deve usar AuthShell');
esperar(/to=["']\/apresentacao["']/.test(loginVue), 'LoginPage.vue deve oferecer retorno discreto para /apresentacao');
esperar(/to=["']\/apresentacao["']/.test(cadastroVue), 'CadastroPage.vue deve oferecer retorno discreto para /apresentacao');
esperar(/to=["']\/apresentacao["']/.test(verifyVue), 'ConfirmarCodigoLoginPage.vue deve oferecer retorno discreto para /apresentacao');
if (existsSync(authShellPath)) {
  const authShellVue = await read('src/components/Autenticacao/AuthShell.vue');
  esperar(/LandingHeroCanvas/.test(authShellVue), 'AuthShell.vue deve reutilizar LandingHeroCanvas');
  esperar(/:interactive=["']false["']/.test(authShellVue), 'AuthShell.vue deve desativar reacao ao mouse no LandingHeroCanvas');
  esperar(/themeStore\.initTheme\(/.test(authShellVue), 'AuthShell.vue deve inicializar o tema via themeStore.initTheme()');
  esperar(/themeStore\.toggleTheme\(/.test(authShellVue), 'AuthShell.vue deve permitir alternar tema claro/escuro');
  esperar(/prefers-reduced-motion/.test(authShellVue), 'AuthShell.vue deve respeitar prefers-reduced-motion');
  esperar(!/href=["']#/.test(authShellVue), 'AuthShell.vue nao deve usar href="#..." (quebra modo hash do Vue Router)');
  esperar(!/https?:\/\/(cdn\.|fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdnjs\.)/i.test(authShellVue), 'AuthShell.vue nao deve carregar CDN externa (CSP de nginx.conf)');
}

if (failures.length > 0) {
  console.error('Falha na validacao da landing page:\n');
  failures.forEach((falha) => console.error(`- ${falha}`));
  process.exitCode = 1;
} else {
  console.log('Landing page, matriz de rotas, guardas CSP/hash e assets reais validados.');
}
