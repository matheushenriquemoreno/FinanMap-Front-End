# Navegação lateral, localização de telas e header responsivo

**Approved**: 2026-12-30 - user: "plano aprovado, e qual o caminho dele??"
**Settled mid-build:** remover logo duplicada no topo do mini-rail (mantendo UserAvatar), remover rolagem horizontal desnecessária no mini-rail, centralizar ícones/pill 48x48 no mini-rail, preservar espaço superior (`q-pt-lg`), padronizar largura e alinhar os cards de valores em CSS Grid com as margens laterais (`padding: 0 8px`) da tabela em Mês a Mês, corrigir tipagem do `vue3-apexcharts` em `src/boot/apexchart.ts`.
**Review:** sent at f74e119
**Fix pass:** done - a5655b7 corrigiu F1 (DateDisplay curto/nowrap abaixo de 860px e marca FinanMap sem corte em 600px), F2 (q-space apenas em gt.xs e paddings compactos no header mobile exibindo títulos legíveis em 390px/360px), F3 (@click="recolherDrawer" no q-item) e F4 (drawer em overlay desktop abaixo do header de 60px com backdrop compartilhado `.drawer-backdrop-overlay` no mobile).
**Break the plan:** not owed - sem escrita em sistema de terceiros e sem one-way door em Landing

## Problem

Hoje o layout autenticado do FinanMap apresenta três problemas combinados de navegação e responsividade:

1. **Inconsistência visual de localização entre telas:** `GerenciamentoMensalPageIndex.vue` (`Mês a Mês`) e `dashbord-Gerenciamento-Mensal.vue` (`Dashboard`) exibem barras `q-breadcrumbs` no topo (com cores e ícones diferentes entre si: seta verde com `Gerenciamento Mensal` vs. seta azul `primary` com `Dashboard`), enquanto `MetasFinanceirasPage.vue`, `ComprasPlanejadasPage.vue` e `CustosFixosPage.vue` não têm breadcrumb e usam `PageHeaderBanner`. Além disso, o menu lateral usa o texto `Dashbord` (typo) e `<q-item to="/">` sem correspondência exclusiva da rota ativa.
2. **Ausência de indicação visual da tela em tablets e telas intermediárias:** `MainLayout.vue` usa `<q-drawer :breakpoint="1100">` sem modo `mini`. Abaixo de `1100px` (tablets e janelas médias que não são celular), o menu desaparece completamente, e no desktop o botão hambúrguer apenas fecha todo o drawer em vez de recolhê-lo para uma barra compacta de ícones com o item ativo destacado.
3. **Seletor de contexto quebrado no mobile:** na captura do estado atual (`captures/estado-atual-mobile.png`), o botão `ContextoSelector.vue` ("Meus Dados") no header escuro quebra a seta `arrow_drop_down` para uma segunda linha dentro de um bloco branco que estoura a proporção da barra de `60px`. Além disso, o `ContextoSelector` sincroniza o valor selecionado apenas no `onMounted`, podendo dessincronizar após a restauração assíncrona de `proprietarioIdAtivo`.

O que fica diferente para o usuário quando isso entra no ar: todas as telas mantêm consistência visual sem breadcrumbs isolados; em desktop e tablet o menu lateral possui modo mini-rail com ícones e destaque claro da tela ativa (controlado pelo botão hambúrguer), enquanto no celular o header exibe o nome da tela atual e uma pílula compacta de seleção de contexto em linha única, sem quebra nem overflow horizontal, em tema claro e escuro.

## Must never

| Must never | Mechanism | Criterion |
| --- | --- | --- |
| O seletor de contexto nunca deve quebrar linha, estourar a altura do header (`60px`) nem impedir a troca ou esconder o feedback de qual contexto está ativo | `ContextoSelector.vue` usa layout `flex-wrap: nowrap` (inclusive em `:deep(.q-btn__content)`), altura fixa compacta, `ellipsis` em linha única e estado derivado reativamente de `compartilhamentoStore.contextoAtivo` via `NavegacaoLayoutHelper.mjs` | 11, 12, 13, 14 |
| Em modo compartilhado, o item "Custos Fixos" nunca deve aparecer no menu expandido nem no mini-rail (preservando `BR-008`) | `MainLayout.vue` renderiza os itens filtrados por `NavegacaoLayoutHelper.mjs#obterItensMenuVisiveis(emModoCompartilhado)`, que remove `custos-fixos` quando `emModoCompartilhado === true` | 4, 9 |
| Nenhuma regressão no modo claro/escuro (sem áreas brancas indevidas no dark mode, sem ícones sem contraste e sem `:global(body.body--dark)` parcial) | Uso de variáveis CSS de `src/css/app.scss`, `$q.dark.isActive` / `themeStore.isDark` e validação contínua por `scripts/check-dark-mode.mjs` + `scripts/check-navegacao-header.mjs` | 10, 15 |
| Nenhum deslocamento ou quebra horizontal (`overflow-x`) no mobile (`360px`–`599px`) ou tablet (`600px`–`1099px`) em nenhuma das 5 rotas principais | Composição flexível com `min-width: 0`, título mobile com `ellipsis`, ações compactas mantendo o botão de tema acessível na toolbar e pílula compacta do seletor de contexto, verificados em navegador nos viewports-alvo | 3, 11, 14 |

## External behavior

None - nenhum serviço de terceiro ou API externa é alterado; a mudança afeta exclusivamente o shell de navegação, o header, o seletor de contexto e as telas do front-end.

## Shape

Reaproveita o `<q-drawer>` nativo do Quasar 2 (com suporte nativo a `:mini`, `:mini-to-overlay` e `:mini-width`), o `compartilhamentoStore` e o `themeStore` existentes sem adicionar bibliotecas nem alterar contratos HTTP; todas as regras que decidem itens visíveis do menu, tela ativa por rota, título do header mobile, transições de estado do drawer por viewport e formatação do contexto ativo vivem em `src/helpers/NavegacaoLayoutHelper.mjs`, coberto por `scripts/check-navegacao-header.mjs` em `npm test`.

1. `routes.ts` (exists) + `compartilhamento-store.ts` (exists) → `NavegacaoLayoutHelper.mjs` (new) - resolve os itens visíveis do menu (filtrando `Custos Fixos` em modo compartilhado), identifica o item ativo único (mapeando `/`, `/Despesas` e `/Investimentos` para `Mês a Mês`) e fornece o título da tela ativa para o header mobile.
2. `MainLayout.vue` (exists) → `NavegacaoLayoutHelper.mjs` (new) - informa largura da viewport (`$q.screen.width`) e cliques no botão hambúrguer para calcular a faixa (`mobile < 600`, `tablet 600–1099`, `desktop >= 1100`), o estado inicial e as transições de `drawerAberto` / `drawerMini` / `miniToOverlay`.
3. `MainLayout.vue` (exists) - renderiza o menu lateral expandido (com avatar/boas-vindas e rótulos) ou recolhido no mini-rail de ícones (com logo compacta no topo, destaque visual no item ativo e tooltip ao passar o mouse), preservando `UserAvatar` (validado por `check-avatar-experience.mjs`).
4. `MainLayout.vue` (exists) → `ContextoSelector.vue` (exists) → `compartilhamento-store.ts` (exists) - lê `contextoAtivo` de forma reativa, exibe a pílula compacta em linha única integrada ao header escuro e dispara `ativarContexto` / `desativarContexto` ao escolher uma opção no menu.
5. `GerenciamentoMensalPageIndex.vue` (exists) e `dashbord-Gerenciamento-Mensal.vue` (exists) - removem os blocos `q-breadcrumbs`, deixando a orientação de tela sob responsabilidade de `MainLayout.vue` e dos cabeçalhos próprios das páginas.

```mermaid
flowchart TD
    R["routes.ts (exists)"] -->|"1. rota atual"| H["NavegacaoLayoutHelper.mjs (new)"]
    ST["compartilhamento-store.ts (exists)"] -->|"1. emModoCompartilhado"| H
    ML["MainLayout.vue (exists)"] -->|"2. largura e clique hambúrguer"| H
    H -->|"3. itens, ativo, título mobile e estado mini"| ML
    ML -->|"4. renderiza seletor no header"| CS["ContextoSelector.vue (exists)"]
    CS -->|"4. ativar/desativar contexto"| ST
    ML -->|"5. hospeda sem breadcrumbs"| P1["GerenciamentoMensalPageIndex.vue (exists)"]
    ML -->|"5. hospeda sem breadcrumbs"| P2["dashbord-Gerenciamento-Mensal.vue (exists)"]
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | none - nenhum conceito de domínio muda; `BR-008` (ocultar Custos Fixos em modo compartilhado) permanece idêntico |
| stored data | none - nenhum dado persistido ou chave de `localStorage` muda (`proprietarioIdAtivo` e `theme` continuam com o mesmo formato) |
| readers | `GerenciamentoMensalPageIndex.vue` e `dashbord-Gerenciamento-Mensal.vue` deixam de exibir `q-breadcrumbs`; `MainLayout.vue` passa a exibir o título da tela ativa no header em `< 600px` e o destaque ativo do menu lateral |
| shared code | `MainLayout.vue` (layout raiz) - callers (`Select-String`): `src/router/routes.ts:23`, `scripts/check-avatar-experience.mjs:32`; `ContextoSelector.vue` - callers: `src/layouts/MainLayout.vue:16`; `.menu-title` / `.bg-dark-drawer` / `.q-breadcrumbs__el` em `src/css/app.scss:234,259,268` - callers: `src/layouts/MainLayout.vue` |

Data: none - nenhuma entidade persistida ou chamada de API é criada ou alterada; apenas leitura reativa de estado em memória (`route`, `compartilhamentoStore`, `themeStore`, `usuarioStore`).

```mermaid
stateDiagram-v2
    [*] --> DesktopExpandido : viewport >= 1100px
    [*] --> TabletMiniRail : 600px <= viewport < 1100px
    [*] --> MobileFechado : viewport < 600px

    DesktopExpandido --> DesktopMiniRail : clique no hambúrguer
    DesktopMiniRail --> DesktopExpandido : clique no hambúrguer

    TabletMiniRail --> TabletOverlayExpandido : clique no hambúrguer
    TabletOverlayExpandido --> TabletMiniRail : clique no hambúrguer / selecionar rota / clicar fora

    MobileFechado --> MobileOverlayAberto : clique no hambúrguer
    MobileOverlayAberto --> MobileFechado : clique no hambúrguer / selecionar rota / clicar fora

    DesktopExpandido --> TabletMiniRail : resize para 600..1099px
    DesktopMiniRail --> TabletMiniRail : resize para 600..1099px
    TabletMiniRail --> DesktopExpandido : resize para >= 1100px
    TabletOverlayExpandido --> DesktopExpandido : resize para >= 1100px
    DesktopExpandido --> MobileFechado : resize para < 600px
    DesktopMiniRail --> MobileFechado : resize para < 600px
    TabletMiniRail --> MobileFechado : resize para < 600px
    TabletOverlayExpandido --> MobileFechado : resize para < 600px
    MobileFechado --> TabletMiniRail : resize para 600..1099px
    MobileOverlayAberto --> TabletMiniRail : resize para 600..1099px
    MobileFechado --> DesktopExpandido : resize para >= 1100px
    MobileOverlayAberto --> DesktopExpandido : resize para >= 1100px
```

## Surface

None - nothing consumed outside; nenhuma rota HTTP, rota de URL ou assinatura de endpoint é adicionada ou alterada (a rota `/dashbord` é preservada exatamente como existe hoje).

## Landing

None - todas as mudanças são de UI, CSS e helper puro no front-end, sem schema persistido, sem contrato externo e sem nova dependência, sendo totalmente reversíveis por refactor.

## Criteria

### S1: Localização consistente das telas e remoção dos breadcrumbs (P1)

Remove a inconsistência visual dos breadcrumbs isolados e garante indicação clara e única da tela ativa em todas as rotas.

**Acceptance Criteria**

1. O sistema DEVE remover o componente `q-breadcrumbs` de `GerenciamentoMensalPageIndex.vue` e de `dashbord-Gerenciamento-Mensal.vue`, mantendo `BannerModoCompartilhado` e o conteúdo principal intactos em ambas as telas.
2. QUANDO o usuário navega para `/`, `/Despesas`, `/Investimentos`, `/dashbord`, `/metas`, `/compras-planejadas` ou `/custos-fixos` ENTÃO o sistema DEVE marcar como ativo exatamente um item correspondente no menu lateral (`Mês a Mês` para `/`, `/Despesas` e `/Investimentos`; `Dashboard` para `/dashbord`; `Metas Financeiras` para `/metas`; `Compras Planejadas` para `/compras-planejadas`; `Custos Fixos` para `/custos-fixos`).
3. ENQUANTO a largura da viewport for menor que `600px` ENTÃO o header em `MainLayout.vue` DEVE exibir o título da tela ativa em linha única com reticências (`ellipsis`) caso o espaço seja estreito (`Mês a Mês`, `Dashboard`, `Metas Financeiras`, `Compras Planejadas` ou `Custos Fixos`, com fallback `FinanMap` em rota desconhecida), e em largura `>= 600px` DEVE manter a marca `FinanMap` com logo.
4. ENQUANTO `compartilhamentoStore.emModoCompartilhado` for `true` ENTÃO o menu lateral (tanto expandido quanto mini-rail) DEVE ocultar o item `Custos Fixos` e exibir apenas os 4 itens permitidos (`Mês a Mês`, `Dashboard`, `Metas Financeiras`, `Compras Planejadas`).
5. O menu lateral DEVE exibir o rótulo `Dashboard` (em vez de `Dashbord`) mantendo a navegação para a rota `/dashbord`.

### S2: Menu lateral responsivo com modo mini-rail e botão hambúrguer (P1)

Entrega a navegação lateral adaptativa com mini-rail de ícones em desktop/tablet e overlay em celular, garantindo visibilidade da tela ativa em telas intermediárias.

**Acceptance Criteria**

6. QUANDO a aplicação abre em viewport desktop (`>= 1100px`) ENTÃO o menu lateral DEVE iniciar expandido (`mini = false`, `aberto = true`), e QUANDO o usuário clica no botão hambúrguer (`aria-label="Menu"`) ENTÃO o sistema DEVE alternar entre expandido e recolhido no mini-rail de ícones (`mini = true`, `aberto = true`) sem ocultar o menu completamente.
7. QUANDO a aplicação abre em viewport tablet/intermediária (`600px` a `1099px`) ENTÃO o menu lateral DEVE iniciar visível e recolhido no mini-rail de ícones (`mini = true`, `aberto = true`, `mini-to-overlay = true`), e QUANDO o usuário clica no botão hambúrguer ENTÃO o menu DEVE expandir em overlay sobre o conteúdo; QUANDO o usuário clica novamente no hambúrguer, clica fora do menu ou seleciona um item de navegação ENTÃO o menu DEVE retornar ao mini-rail.
8. QUANDO a aplicação abre em viewport celular (`< 600px`) ENTÃO o menu lateral DEVE iniciar fechado (`aberto = false`, `mini = false`), e QUANDO o usuário clica no botão hambúrguer ENTÃO o menu DEVE abrir completo em overlay; QUANDO o usuário clica novamente no hambúrguer, clica fora ou seleciona um item de navegação ENTÃO o menu DEVE fechar.
9. ENQUANTO o menu lateral estiver no modo mini-rail (`mini = true`) ENTÃO o sistema DEVE exibir os ícones centralizados com destaque visual colorido no item ativo (inspirado no padrão de pill/quadrado arredondado da referência), ocultar o bloco expandido de boas-vindas sem perder `UserAvatar` no layout, exibir tooltip com o nome da tela ao passar o mouse sobre cada ícone e continuar ocultando `Custos Fixos` em modo compartilhado.
10. QUANDO a janela é redimensionada cruzando os limites `600px` ou `1100px` ENTÃO o menu lateral DEVE adotar o estado padrão da nova faixa (`mobile` fechado, `tablet` mini-rail, `desktop` expandido), e em ambos os temas (claro e escuro) todos os ícones, item ativo, borda lateral e superfície do drawer DEVEM manter contraste legível e conformidade com `scripts/check-dark-mode.mjs`.

### S3: Seletor de contexto ("Meus Dados") compacto e responsivo no header (P1)

Corrige o botão de troca de contexto no mobile e harmoniza o header em todas as larguras e temas.

**Acceptance Criteria**

11. O botão de seleção de contexto em `ContextoSelector.vue` DEVE ser renderizado como uma pílula compacta em linha única integrada ao header escuro (sem bloco branco estourando o topo), mantendo ícone do contexto, rótulo com truncamento (`ellipsis`) e seta de dropdown alinhados na mesma linha (`flex-wrap: nowrap`), com altura `<= 38px` dentro da toolbar de `60px`, tanto no modo claro quanto no modo escuro.
12. QUANDO o usuário clica no seletor de contexto e seleciona `"Meus Dados"` ou `"Dados de <Proprietário>"` ENTÃO o sistema DEVE atualizar o contexto via `compartilhamentoStore` (`desativarContexto` / `ativarContexto`), refletir imediatamente o novo rótulo e ícone (`person` para próprios dados, `share` com destaque visual sutil para modo compartilhado) no botão e manter o item correspondente marcado no dropdown.
13. SE `compartilhamentoStore.restaurarContextoDoLocalStorage()` concluir após o `onMounted` de `ContextoSelector.vue` ENTÃO o botão e o dropdown DEVEM refletir automaticamente o contexto restaurado sem recarregar a página.
14. ENQUANTO a viewport estiver entre `360px` e `599px` ENTÃO a toolbar do header DEVE acomodar botão hambúrguer, título da tela ativa, seletor de contexto compacto, botão de alternância de tema (mantido acessível na toolbar em um único toque), botão de configurações e avatar sem quebra de linha, sem sobreposição e sem `overflow-x` horizontal (`scrollWidth <= clientWidth`).
15. ENQUANTO a viewport for `>= 600px` ENTÃO o header DEVE continuar exibindo o seletor de contexto (em pílula refinada coerente com o mobile), o botão de compartilhamento (`share`) com badge de convites pendentes, `DateDisplay`, o botão de tema, o botão de configurações e o menu do avatar sem regressão de funcionalidade.

## Out of scope

| Excluded | Why |
| --- | --- |
| Adicionar `PageHeaderBanner` em Mês a Mês e Dashboard ou criar breadcrumb em todas as páginas | O usuário escolheu remover os breadcrumbs e usar mini-rail + título no header mobile |
| Alterar a URL da rota `/dashbord` para `/dashboard` | Mudança de URL pode quebrar links/favoritos salvos; apenas o rótulo visível no menu será ajustado para `Dashboard` |
| Redesenhar o conteúdo interno das páginas (`CardValores`, gráficos do Dashboard, tabelas, modais de compartilhamento) | O pacote foca em navegação, localização da tela e header/seletor de contexto |
| Mover ou incluir o botão `share` (modal de compartilhamento) na toolbar mobile | Já existe acesso via Configurações → Compartilhamento no mobile e a toolbar de `360px` prioriza título da tela + seletor de contexto |
| Remover o `BannerModoCompartilhado` ou alterar `handleLogout` (`proprietarioIdAtivo`) | Fora do escopo deste pacote de UI/navegação |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Botão de tema na toolbar no mobile (`< 600px`) | Manter o botão de alternância de tema visível diretamente na toolbar em todas as larguras (inclusive `xs`), ajustando espaçamento e largura compacta para caber sem `overflow-x` | O usuário decidiu manter a troca rápida de tema na toolbar para evitar fricção | y |
| Rótulo `Dashbord` no menu lateral | Corrigir o texto exibido no menu para `Dashboard`, mantendo a rota `/dashbord` intacta | Confirmado pelo usuário; mantém consistência com o título do header mobile sem quebrar a rota existente | y |

**Open questions:** none - all resolved or logged above.

## Answers

- Q1 Inconsistência de localização entre telas (breadcrumbs): "(Recommended) Remover os breadcrumbs de Mês a Mês e Dashboard; manter a localização pelo item ativo no mini-rail (tablet/desktop) e exibir o nome da tela atual no header no mobile" - criteria 1, 2, 3, 5; Out of scope
- Q2 Comportamento do menu lateral (mini-rail + hambúrguer) por largura de tela: "(Recommended) Desktop (>=1100px): inicia expandido e o hambúrguer alterna expandido <-> mini-rail; Tablet (600-1099px): inicia no mini-rail e o hambúrguer expande em overlay; Celular (<600px): drawer oculto abrindo em overlay" - criteria 6, 7, 8, 9, 10
- Q3 Estilo do seletor de contexto ('Meus Dados') no mobile e harmonia com o header: "(Recommended) Pílula compacta em linha única integrada ao header escuro (sem quebrar o ícone de seta, com reticências se o nome for longo) nos modos claro e escuro; desktop mantém o visual refinado coerente" - criteria 11, 12, 13, 14, 15
- Q4 Lista de 'o que nunca deve acontecer' e papel da imagem 1 de referência: "(Recommended) Confirmar lista de proteções e usar a imagem 1 apenas como inspiração visual para o mini-rail (adaptada às cores, tema claro/escuro e itens do FinanMap)" - Must never; Sources; criteria 4, 9, 10, 11, 14
- Q5 Premissas (botão de tema mobile, rótulo Dashboard e branch de trabalho): "1 - a frição gerada não vale a pena, se o usuário que trocar rapido dessa forma fica ruim. 2 de acordo. 3.commitar os itens na branch atual, e criar uma nova de trabalho apartir da main." - criteria 5, 14; Assumptions; preparo de branch a partir de `main`

## Differences from the source

None - não há captura ou design vinculante; a imagem 1 foi confirmada pelo usuário como inspiração visual (`non-binding`) e a imagem 2 documenta o defeito atual no mobile.

## Sources

- ![referencia-mini-rail](captures/referencia-mini-rail.png) - non-binding - user: "usar a imagem 1 apenas como inspiração visual para o mini-rail (adaptada às cores, tema claro/escuro e itens do FinanMap)" - inspira a barra lateral compacta de ícones com destaque arredondado colorido no item ativo.
- ![estado-atual-mobile](captures/estado-atual-mobile.png) - non-binding - user: "o butão de alteração de contexto 'meus dados' ele não está responsivel e bonito no mobile" - evidencia o estado atual com breadcrumb em Gerenciamento Mensal e botão "Meus Dados" quebrando linha no header mobile.
