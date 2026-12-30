# AGENTS.md — FinanMap Front-End

Guia de orientação para agentes de IA que atuarem no repositório `FinanMap-Front-End`. Todo o material (código, comentários, commits, specs e UI) está em **português (pt-BR)**.

## Visão geral e stack

SPA web de gestão de finanças pessoais construída com **Vue 3 + Quasar 2 + TypeScript + Pinia + Axios + ApexCharts** (modo hash `#/`, `lang: 'pt-BR'`, build estático `dist/spa` servido por Nginx).

- **Produção:** https://finanmap.devmoreno.com.br/#/
- **API de produção:** https://api.devmoreno.com.br/api/
- **Build env:** `URL_API` / `FINANMAP_API_URL` (em `quasar.config.ts`, note a grafia histórica `lOGIN_URL` com `l` minúsculo — não renomeie sem atualizar todas as referências).

## Mapa rápido do código

- `src/pages/` — páginas por domínio: `Autenticacao`, `ComprasPlanejadas`, `CustosFixos`, **`Dashbord`** *(typo consolidado no código e na rota `/dashbord` — preserve o nome; apenas o rótulo de menu/título exibe `Dashboard`)*, `GerenciamentoMensal`, `MetasFinanceiras`, `ErrorNotFound`.
- `src/components/` — componentes reutilizáveis por domínio (`Compartilhamento`, `Configuracoes`, `ComprasPlanejadas`, `CustosFixos`, `Dashboard`, `Despesa`, `MetasFinanceiras`, `Transacao`, `CardValores.vue`, `DateDisplay.vue`, `MothYearSelector.vue`, `UserAvatar.vue`, etc.).
- `src/layouts/MainLayout.vue` — shell autenticado único (header responsivo, drawer/mini-rail, `.page-content-shell` e `ModoCompartilhadoDock.vue`).
- `src/services/` — clientes HTTP por domínio, além de `AuthService.ts`, `RefreshTokenManager.ts`, `TokenRenewalService.ts`, `SessionManager.ts` e `api/AxiosHelper.ts`.
- `src/stores/` — stores Pinia (`GerenciamentoMensal-store.ts`, `compartilhamento-store.ts`, `theme-store.ts`, `UserEmail-Store.ts`, `usuario-preferencias-store.ts`).
- `src/css/app.scss` — variáveis de tema claro/escuro, shell de páginas (`.page-content-shell`), design system de modais (`.fm-modal`) e estilos compartilhados de tabelas (`.tabela-transacao`).
- `scripts/` — verificações automatizadas executadas por `npm test`.
- `.specs/` — especificações, planos e decisões arquiteturais (`STATE.md` e subpastas por feature/bug). Consulte antes de implementar ou alterar fluxos existentes.
- `.agents/skills/finanmap-quasar-ui/SKILL.md` — padrões de UI e armadilhas conhecidas do Quasar 2 neste projeto (leia sempre antes de editar telas, layouts, headers, drawers, modais ou CSS/SCSS).

## Comandos principais

```powershell
npm run dev              # Sobe Quasar dev em http://localhost:9000
npm test                 # Executa todos os scripts de verificação em scripts/*.mjs
npm run lint             # ESLint flat config + Prettier
npx vue-tsc --noEmit     # Checagem estrita de tipos TypeScript
npm run build            # Gera build de produção em dist/spa
```

## Convenções e armadilhas obrigatórias

1. **Ambiente local (`quasar dev` e CORS):** a API de produção (`https://api.devmoreno.com.br/api/`) libera **apenas `http://localhost:9000`** no CORS — nunca suba o dev server em outra porta esperando autenticar na API real. Rodar `quasar build` enquanto `quasar dev` está ativo pode encerrar o watcher (`ENOENT` em `dist/spa`); prefira `npm test`, `npm run lint` e `npx vue-tsc --noEmit` para validar sem derrubar o servidor.
2. **Autenticação sem senha e sessão:** login por código de e-mail (`AuthService.ts`). `token`, `refreshToken`, `userName` e `proprietarioIdAtivo` ficam em `localStorage` (`src/router/index.ts`, `src/services/api/AxiosHelper.ts`) — não migre para cookie sem redesign. Ao encerrar/iniciar sessão, limpe stores via `SessionManager.resetStores()`.
3. **Modo compartilhado centralizado no shell (`AD-004`):** toda tela autenticada que exiba dados de outro proprietário (`compartilhamentoStore.emModoCompartilhado === true`) deve informar nome do proprietário, permissão (`Edição` ou `Somente leitura`) e retorno rápido para `Meus Dados`. O indicador é centralizado em `MainLayout.vue` via `ModoCompartilhadoDock.vue` (com `padding-bottom` reservado por `.conteudo-com-dock`) — **nunca duplique `<BannerModoCompartilhado />` em páginas filhas**; mantenha aviso local apenas em modais/fluxos fora do `<router-view>` (ex.: `CategoriaConfig.vue`). Toda ação de escrita deve respeitar `compartilhamentoStore.podeEditar`. Telas exclusivas do proprietário (ex.: `Custos Fixos`, `BR-008`) devem ocultar o item no menu e redirecionar para `/` em modo compartilhado.
4. **Espaçamento de telas (`AD-005`):** use os tokens globais de `src/css/app.scss` (`--page-padding: 24px`, `--page-padding-mobile: 12px`, `--page-max-width: 1400px`) aplicados uma única vez por `.page-content-shell` em `MainLayout.vue`. Páginas filhas não devem definir `<q-page padding>`, `q-pa-lg` nem `max-width` próprio — **exceção explícita para Mês a Mês** (`GerenciamentoMensalPageIndex.vue`), que limita a página a `max-width: 1200px` centralizados (`.mes-a-mes-container`) e os cards de resumo a `max-width: 1008px` em 4 colunas / `500px` em 2 colunas.
5. **Paridade visual entre tabelas de transações:** as tabelas de **Rendimentos** (`RendimentoPage.vue`), **Despesas** (`DespesaPage.vue` / `DespesaTableRow.vue`) e **Investimentos** (`InvestimentoPage.vue`) devem manter sempre o mesmo layout base (largura, alinhamento, tipografia, pesos de fonte — Categoria/Descrição `500`, Valor `600` com `tabular-nums` —, espaçamento, busca e botões de ação). Sempre que alterar o layout ou estilo de uma dessas tabelas, revise e ajuste as outras duas — preferindo centralizar classes compartilhadas em `.tabela-transacao` (`src/css/app.scss`) e mantendo isolados apenas recursos específicos do domínio (ex.: status paga/pendente e agrupamento em Despesas).
6. **Modais de cadastro/edição (`.fm-modal`):** use o padrão `.fm-modal` de `src/css/app.scss` (`--fm-modal-width`, cabeçalho com título + subtítulo + separador, `.fm-modal__body` rolável com `gap: 14px`, inputs `outlined rounded dense hide-bottom-space`, rodapé fixo `.fm-modal__footer` empilhado em `<= 520px`). Sem emojis em botões de ação; priorize paleta grafite/índigo discreta e ícones Material/SVG.
7. **Cards e gráficos assíncronos sem layout shift:** ao recarregar dados em cards com abas/filtros (ex.: Dashboard, Metas), nunca desmonte o conteúdo existente com `v-if="loading"` para exibir um spinner menor — após a carga inicial, mantenha o conteúdo montado sob overlay de loading, trave `min-height` no `offsetHeight` atual durante o fetch, separe o filtro selecionado do filtro exibido e descarte respostas obsoletas por contador de requisição. Em cards lado a lado (`col-lg-6`), combine media queries com CSS Container Queries (`container-type: inline-size`).
8. **Nomes históricos e import morto:** preserve nomes consolidados com typo (`Dashbord`, `lOGIN_URL`, `MothYearSelector.vue`). `ModalCreateUpdateDespesa.vue` tem um import não utilizado de `CampoSelectComSusgestao.vue` (arquivo inexistente; o build não falha) — não assuma que todo import encontrado existe.
9. **Cobertura nos scripts de verificação:** novas rotas, modais `.fm-modal` ou regras de layout/compartilhamento devem ser cobertas em `scripts/check-navegacao-header.mjs` (ou script dedicado no `npm test`).
10. **Não há CI automatizado neste repositório:** valide sempre localmente com `npm test`, `npm run lint` e `npx vue-tsc --noEmit` antes de commitar ou abrir PR.
