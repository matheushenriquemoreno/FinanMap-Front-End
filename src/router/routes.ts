import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/apresentacao',
    name: 'LandingPage',
    component: () => import('src/pages/Landing/LandingPage.vue'),
  },
  {
    path: '/login',
    name: "LoginPage",
    component: () => import('src/pages/Autenticacao/LoginPage.vue'),
  },
  {
    path: '/register',
    component: () => import('src/pages/Autenticacao/CadastroPage.vue'),
  },
  {
    path: '/verify',
    component: () => import('src/pages/Autenticacao/ConfirmarCodigoLoginPage.vue'),
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue'),
  },
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      {
        path: '', name: 'MesAMes', component: () => import('pages/GerenciamentoMensal/GerenciamentoMensalPageIndex.vue'),
        children: [
          {
            path: '',
            name: 'RecebimentosPage',
            component: () => import('pages/GerenciamentoMensal/RendimentoPage.vue')
          },
          {
            path: 'Despesas',
            name: 'DespesaPage',
            component: () => import('pages/GerenciamentoMensal/DespesaPage.vue')
          },
          {
            path: 'Investimentos',
            name: 'InvestimentoPage',
            component: () => import('pages/GerenciamentoMensal/InvestimentoPage.vue')
          },
        ]
      },
      {
        path: '/dashbord',
        component: () => import('src/pages/Dashbord/dashbord-Gerenciamento-Mensal.vue'),
      },
      {
        path: '/metas',
        name: 'MetasFinanceirasPage',
        component: () => import('src/pages/MetasFinanceiras/MetasFinanceirasPage.vue'),
      },
      {
        path: '/compras-planejadas',
        name: 'ComprasPlanejadasPage',
        component: () => import('src/pages/ComprasPlanejadas/ComprasPlanejadasPage.vue'),
      },
      {
        path: '/custos-fixos',
        name: 'CustosFixosPage',
        component: () => import('src/pages/CustosFixos/CustosFixosPage.vue'),
      },
    ],
  },
];

export default routes;
