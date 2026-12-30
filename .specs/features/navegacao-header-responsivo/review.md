verified_sha: f74e11960e483c76d04762a248a6777fd60292e9
fix_pass_sha: a5655b7ad13107a19d1675f10aa7eb3326dedb52

# Review — Navegação lateral, localização de telas e header responsivo

- **Branch avaliada:** `feature/navegacao-header-responsivo` (`FinanMap-Front-End`)
- **Base comparada:** `871d741e9dd9867bccf800ac39acd169c384919a` (8 commits: `9b6348b` → `f74e119`; working tree sem alterações rastreadas pendentes — apenas `AGENTS.md` e `docs/ai-context/` locais não rastreados)
- **Plano:** [`plan.md`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/plan.md)
- **App inspecionado:** `http://localhost:9000/` (sessão já autenticada; leitura pura, sem mutação de dados)
- **Estado final restaurado:** `/#/`, tema claro (`body--light`), `1280×800`, drawer expandido (`300px`)
- **Modo compartilhado:** **não mockado no navegador** (a conta logada só tem `"Meus Dados"` e o navegador sandbox não suporta interceptação de resposta HTTP); verificado por leitura de código e probe do helper (`probe-helper.mjs`).
- **Verificações locais executadas:** `npm test` (OK, 6/6 scripts) e `npm run lint` (OK, 0 erros/avisos).

## Veredito

**Reprovado — correções necessárias.**

A remoção dos breadcrumbs, o mini-rail (desktop/tablet), a correção do rótulo `Dashboard` preservando `/dashbord`, o destaque exclusivo da rota ativa, o tema claro/escuro do drawer e a pílula compacta de `"Meus Dados"` em linha única funcionam bem. Porém há **4 defeitos confirmados no app em execução** (F1–F4) que quebram critérios explícitos do plano e respostas citadas em `## Answers`.

## Findings

### F1 — Sobreposição e corte no header em `600px` (início da faixa tablet) (`differs` / Major)

- **Critérios/respostas afetados:** Critérios 14 e 15; `## Must never` (sem quebra/sobreposição na faixa tablet `600px`–`1099px`).
- **Evidência no app em execução (`600×800`, carga limpa + 1,5s):** [`boundary-600-light-mes-a-mes-mini.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/boundary-600-light-mes-a-mes-mini.png)
  - Em `600px`, `$q.screen.gt.xs` passa a ser `true` e exibe simultaneamente `FinanMap`, `ContextoSelector`, botão `share`, `DateDisplay`, tema, configurações e avatar.
  - A marca `FinanMap` (`.q-toolbar__title`, `x: 45.59..184.02`) é cortada em **`"FinanMa"`**.
  - O botão `share` (`.contexto-compartilhar`, `x: 339.95..369.95`, `30×30px`) e `DateDisplay` (`"HOJE / 30 de dezembro"`, `x: 348.97..446.81`, quebrado em 3 linhas) **se sobrepõem em `20,98px`** horizontais, desenhando `"30"` diretamente sobre o ícone de compartilhamento.
  - Causa: a largura mínima somada dos elementos em `MainLayout.vue` + `ContextoSelector.vue` + `DateDisplay.vue` excede `600px` (~`637px` mínimos).
- **Onde corrigir:** `src/layouts/MainLayout.vue`, `src/components/Compartilhamento/ContextoSelector.vue` e/ou `src/components/DateDisplay.vue` (ex.: exibir `DateDisplay` somente em `$q.screen.gt.sm` ou reduzir espaçamentos/largura de marca até caber folgadamente em `600px`).

### F2 — Título da tela ativa no header mobile truncado para uma única letra em `390px` e `360px` (`differs` / Major)

- **Critérios/respostas afetados:** Q1 ("exibir o nome da tela atual no header no mobile") e Critério 3 ("DEVE exibir o título da tela ativa em linha única com reticências (`ellipsis`) caso o espaço seja estreito").
- **Evidência no app em execução (`390×844` e `360×800`, cargas limpas):**
  - [`mobile-390-light-mes-a-mes-closed.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-light-mes-a-mes-closed.png): `.titulo-tela-mobile` tem `50.64px` (`x: 45.59..96.23`), exibindo **`"M..."`**, deixando `30.65px` vazios entre o título e a pílula (`x: 126.88`) por causa do `<q-space />` após `<q-toolbar-title>`.
  - [`mobile-390-light-dashbord.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-light-dashbord.png), [`mobile-390-light-metas.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-light-metas.png), [`mobile-390-light-compras-planejadas.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-light-compras-planejadas.png), [`mobile-390-light-custos-fixos.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-light-custos-fixos.png): todas as telas com barra vertical de rolagem (`bodyWidth: 375`) ficam com apenas `43.14px` para o título, exibindo **`"D..."`**, **`"M..."`**, **`"C..."`**, **`"C..."`**.
  - [`mobile-360-light-mes-a-mes.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-360-light-mes-a-mes.png) e [`mobile-360-light-compras-planejadas.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-360-light-compras-planejadas.png): `35.64px` (`"M..."`) em `/` e `28.14px` (`"C.."`) nas demais rotas.
  - Mesmo removendo `<q-space />`, o orçamento restante em `390px` (~`80px` sem scrollbar, ~`65px` com scrollbar) e `360px` (~`51px`/`36px`) não comporta `"Metas Financeiras"` nem `"Compras Planejadas"` com legibilidade.
- **Onde corrigir:** `src/layouts/MainLayout.vue` (remover `<q-space />` competindo com `q-toolbar-title` no mobile e revisar o orçamento horizontal da toolbar mobile — ex.: compactar largura do avatar/botões ou exibir rótulo compacto/faixa legível para o título da tela em `< 600px`, mantendo o botão de tema acessível na toolbar conforme Q5).

### F3 — Clicar no item de menu da rota já ativa não recolhe o overlay (tablet e celular) (`differs` / Major)

- **Critérios/respostas afetados:** Critério 7 ("seleciona um item de navegação ENTÃO o menu DEVE retornar ao mini-rail") e Critério 8 ("seleciona um item de navegação ENTÃO o menu DEVE fechar").
- **Causa no código:** [`MainLayout.vue`](file:///D:/FinamMap/FinanMap-Front-End/src/layouts/MainLayout.vue#L99-L108) e [`MainLayout.vue:205`](file:///D:/FinamMap/FinanMap-Front-End/src/layouts/MainLayout.vue#L205) chamam `recolherDrawer` somente em `watch(() => route.path, recolherDrawer)`, sem `@click="recolherDrawer"` no `<q-item>`.
- **Probe / reprodução no app em execução:**
  - **Tablet `800×900`:** navegar para `/#/metas`, clicar no hambúrguer (overlay `300px`, `backdropCount: 1`), clicar em `Metas Financeiras` (`to="/metas"`). Resultado: drawer **permaneceu aberto** (`width: 300px`, `backdropCount: 1`, `collapsed: false`).
  - **Mobile `390×844`:** estando em `/#/metas`, clicar no hambúrguer (overlay `260px`), clicar em `Metas Financeiras` (`to="/metas"`). Resultado: drawer **permaneceu aberto** (`visible: true`, `260×844px`).
  - (Ao clicar em uma rota *diferente*, ambos recolhem/fecham corretamente.)
- **Onde corrigir:** `src/layouts/MainLayout.vue` — adicionar `@click="recolherDrawer"` no `<q-item>` do menu (além ou em conjunto com o `watch`).

### F4 — No celular, o overlay do drawer cobre e bloqueia o botão hambúrguer (`differs` / Minor-Major)

- **Critério afetado:** Critério 8 ("QUANDO o usuário clica novamente no hambúrguer, clica fora ou seleciona um item de navegação ENTÃO o menu DEVE fechar").
- **Reprodução no app em execução (`390×844`):** [`mobile-390-light-mes-a-mes-overlay.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-light-mes-a-mes-overlay.png) e [`mobile-390-dark-mes-a-mes-overlay.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-dark-mes-a-mes-overlay.png).
  - Como `behavior="mobile"` faz o `q-drawer` abrir como `q-drawer--mobile q-drawer--on-top` em `x: 0..260, y: 0..844`, ele cobre completamente o botão `aria-label="Menu"` (`x: 12..45.59, y: 13.20..46.80`).
  - Tentar clicar novamente no hambúrguer falha com `ELEMENT_OCCLUDED: div.text-white.text-center` (cabeçalho interno do drawer). Fechar funciona pelo backdrop ou navegando para outra rota.
- **Onde corrigir:** `src/layouts/MainLayout.vue` — ou adicionar um botão fechar dentro do cabeçalho do drawer no mobile (e ajustar o critério se essa for a intenção), ou manter o drawer abaixo do header de `60px` no mobile (como já ocorre no tablet).

## Inventário das capturas

Ambas as capturas em `captures/` são `non-binding` segundo `plan.md` (`Sources` / `Differences from the source`). Diferenças aprovadas pela spec estão assinaladas como tal e não entram como falha.

### Captura 1: `captures/referencia-mini-rail.png` (inspiração `non-binding`)

Comparada com [`desktop-1280-light-mes-a-mes-mini.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/desktop-1280-light-mes-a-mes-mini.png), [`desktop-1280-dark-mes-a-mes-mini.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/desktop-1280-dark-mes-a-mes-mini.png) e [`tablet-800-light-mes-a-mes-mini.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/tablet-800-light-mes-a-mes-mini.png).

| Elemento desenhado na captura | Na captura | No app em execução | Status | Observação |
| --- | --- | --- | --- | --- |
| Topo do mini-rail (ícone/marca) | Logo colorida vertical em faixa clara | `UserAvatar` (`36–40px`) em faixa escura `64px` (`bg-dark`/`bg-dark-drawer`) | `differs` | Aprovado pelo Critério 9 (preservar `UserAvatar`); diverge da redação de `Shape #3` ("logo compacta no topo") — listado em Notes |
| Largura e superfície do rail | Barra estreita vertical clara (~`72px`) | `72px`, `bg-grey-1` (claro) / `bg-dark` (escuro), ícones `48×48` centralizados em `x: 11.5` | `same` | Adaptado ao tema claro/escuro do FinanMap (Q4) |
| Destaque do item ativo | Quadrado arredondado azul-violeta sólido com ícone branco | Quadrado arredondado `48×48` (`border-radius: 14px`) em `color-mix(var(--q-primary) 16%, transparent)`, ícone indigo (claro) / branco (escuro) | `differs` | Aprovado (Q4: adaptado às cores e temas do FinanMap) |
| Itens/ícones do menu | 8 ícones vazados de template de vendas | 5 ícones Material preenchidos do FinanMap (`edit_calendar`, `equalizer`, `emoji_events`, `shopping_cart`, `receipt_long`) | `differs` | Aprovado (Q4: itens do FinanMap) |
| Borda direita do rail | Divisória fina vertical cinza claro | `1px solid #ddd` (claro); `none` (escuro, contraste `#1d1d1d` vs `#121313`) | `same` (claro) / `differs` (escuro) | Contraste mantido no dark mode |
| Tooltip no hover do mini-rail | Não mostrado (estático) | Tooltip `"Dashboard"` (`68.38×27px`) exibido ao lado direito do ícone | `same` / extra aprovado | Confirmado em `desktop-1280-light-mini-tooltip.png` |
| Cabeçalho adjacente e enquadramento | `"Welcome, Raka Pratama"` e cards de vendas | Header global `60px` escuro + cards de resumo/dashboard do FinanMap; 4 cards em 1 linha (`1280px`) ou 2×2 (`800px`) | `differs` | Aprovado (template `non-binding`; layout nativo do FinanMap) |

### Captura 2: `captures/estado-atual-mobile.png` (defeito prévio `non-binding`)

Comparada com [`mobile-390-light-mes-a-mes-closed.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-light-mes-a-mes-closed.png) e [`mobile-390-dark-mes-a-mes-closed.png`](file:///D:/FinamMap/.specs/features/navegacao-header-responsivo/review-prints/mobile-390-dark-mes-a-mes-closed.png).

| Elemento desenhado na captura | Na captura (antes) | No app em execução (depois) | Status | Observação |
| --- | --- | --- | --- | --- |
| Barra do header (altura/cor) | Header escuro `60px` | Header escuro `60px` (`390×60px`) | `same` | Sem `overflow-x` (`bodyWidth: 390`) |
| Botão hambúrguer | Ícone branco à esquerda | Ícone branco à esquerda (`x: 12..45.59, 33.59×33.59px`) | `same` | Alinhado na mesma linha |
| Título da tela no header mobile | Ausente | Presente (`.titulo-tela-mobile`), mas truncado em **`"M..."`** (`50.64px`) | `differs` | **Não aprovado — Finding F2** (em `/dashbord`, `/metas`, `/compras-planejadas`, `/custos-fixos` também vira 1 letra) |
| Seletor de contexto `"Meus Dados"` | Bloco branco alto estourando a barra, `arrow_drop_down` em 2ª linha, divisor vertical | Pílula escura translúcida em linha única (`137.94×36px`, `border-radius: 18px`), ícone `person` (`y: 21..39`), rótulo `"Meus Dados"` (`y: 17.98..42`), seta (`y: 19..41`), sem divisor | `differs` | **Melhoria aprovada** (Q3 / Critério 11) |
| Ações à direita (tema, config, avatar) | Lua, engrenagem e avatar em linha única | Lua (`268.81..302.41`), engrenagem (`302.41..336`), avatar (`336..378`) em linha única | `same` | Botão de tema acessível em 1 toque (Q5) |
| Breadcrumb (`home → Gerenciamento Mensal`) | Presente com seta verde | Removido (`0` `.q-breadcrumbs` em `/` e `/dashbord`) | `differs` | **Remoção aprovada** (Q1 / Critério 1) |
| Espaço superior e largura dos cards (2×2) | Cards 2×2 logo abaixo do breadcrumb | `24px` abaixo do header (`q-pt-lg`), 4 cards uniformes `179×72px` (`390px`) / `164×72px` (`360px`) | `same` | Espaçamento preservado e larguras padronizadas |
| Seletor de mês (`< Dezembro 2026 >`) | Centralizado | Centralizado | `same` | — |
| Abas (`Rendimentos`, `Despesas`, `Investimentos`) | `Investimentos` cortada à direita com seta `>` | Mesmo comportamento em `390px` | `same` | Pré-existente |
| Tabela e paginação | Card com scroll horizontal interno | Card com scroll horizontal interno, sem overflow da página | `same` | — |

## Verificação das respostas (`plan.md ## Answers`)

| Resposta | Cláusula | Status | Evidência |
| --- | --- | --- | --- |
| Q1 | Remover breadcrumbs de Mês a Mês e Dashboard | OK | `0` `.q-breadcrumbs` em `/` e `/dashbord`; `BannerModoCompartilhado` preservado no código |
| Q1 | Localização pelo item ativo no mini-rail (tablet/desktop) | OK | 1 `.menu-ativo` / `aria-current="page"` em `/`, `/Despesas`, `/Investimentos`, `/dashbord`, `/metas`, `/compras-planejadas`, `/custos-fixos` |
| Q1 | Exibir o nome da tela atual no header no mobile | **Falha (F2)** | Truncado para 1 letra (`"M..."`, `"D..."`, `"C..."`) em `390px` e `360px` |
| Q2 | Desktop `>= 1100px`: inicia expandido; hambúrguer alterna expandido ↔ mini-rail | OK | `300px` ↔ `72px` confirmado em `1280×800` e no limite `1099`/`1100` |
| Q2 | Tablet `600–1099px`: inicia no mini-rail; hambúrguer expande em overlay; volta ao mini-rail ao clicar fora / hambúrguer / item | **Parcial (F3)** | Inicia `72px`, expande `300px` com backdrop abaixo do header, recolhe no backdrop, hambúrguer e troca de rota; **não recolhe** ao clicar na mesma rota ativa |
| Q2 | Celular `< 600px`: drawer oculto abrindo em overlay; fecha ao clicar fora / hambúrguer / item | **Parcial (F3, F4)** | Inicia fechado, abre `260px` com rótulos visíveis, fecha no backdrop e troca de rota; **não fecha** na mesma rota ativa (F3) e o overlay cobre o hambúrguer (F4) |
| Q3 | Pílula compacta em linha única integrada ao header escuro (sem quebrar seta, ellipsis, claro/escuro); desktop coerente | OK | `36px` de altura (`<= 38px`), ícone/texto/seta na mesma linha em `360px`, `390px`, `600px`, `800px` e `1280px` (claro e escuro) |
| Q4 | Proteções `## Must never` + imagem 1 como inspiração `non-binding` | **Parcial (F1)** | `ContextoSelector` OK; `BR-008` confirmado em código/helper; dark mode sem regressão; `overflow-x` OK (`scrollWidth <= clientWidth`), porém há sobreposição no header em `600px` (F1) |
| Q5.1 | Botão de tema visível diretamente na toolbar mobile | OK | Visível e acessível em `360px` e `390px` |
| Q5.2 | Rótulo `Dashboard` preservando rota `/dashbord` | OK | Exibido `Dashboard` com `href="#/dashbord"` em expandido, overlay e tooltip |
| Q5.3 | Commitar itens anteriores na branch antiga e criar nova branch a partir da `main` | OK (nota) | `merge-base main HEAD` = `871d741` (`main` local está `behind 15` de `origin/main`) |

## Screenshots capturados

| Estado | Largura×Altura | Tema | Caminho absoluto |
| --- | --- | --- | --- |
| Mês a Mês — drawer expandido | `1280×800` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\desktop-1280-light-mes-a-mes-expanded.png` |
| Mês a Mês — mini-rail | `1280×800` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\desktop-1280-light-mes-a-mes-mini.png` |
| Mini-rail — tooltip `Dashboard` | `1280×800` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\desktop-1280-light-mini-tooltip.png` |
| Dashboard — mini-rail | `1280×800` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\desktop-1280-light-dashbord-mini.png` |
| Mês a Mês — drawer expandido | `1280×800` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\desktop-1280-dark-mes-a-mes-expanded.png` |
| Mês a Mês — mini-rail | `1280×800` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\desktop-1280-dark-mes-a-mes-mini.png` |
| Dashboard — mini-rail | `1280×800` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\desktop-1280-dark-dashbord-mini.png` |
| Mês a Mês — mini-rail (padrão tablet) | `800×900` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\tablet-800-light-mes-a-mes-mini.png` |
| Mês a Mês — overlay expandido + backdrop | `800×900` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\tablet-800-light-mes-a-mes-overlay.png` |
| Metas Financeiras — mini-rail após navegação | `800×900` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\tablet-800-light-metas-mini.png` |
| Mês a Mês — mini-rail | `800×900` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\tablet-800-dark-mes-a-mes-mini.png` |
| Mês a Mês — overlay expandido + backdrop | `800×900` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\tablet-800-dark-mes-a-mes-overlay.png` |
| Mês a Mês — limite `600px` (sobreposição share/`DateDisplay`) | `600×800` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\boundary-600-light-mes-a-mes-mini.png` |
| Mês a Mês — drawer fechado | `390×844` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-light-mes-a-mes-closed.png` |
| Mês a Mês — overlay mobile aberto | `390×844` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-light-mes-a-mes-overlay.png` |
| Dashboard — drawer fechado | `390×844` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-light-dashbord.png` |
| Metas Financeiras — drawer fechado | `390×844` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-light-metas.png` |
| Compras Planejadas — drawer fechado | `390×844` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-light-compras-planejadas.png` |
| Custos Fixos — drawer fechado | `390×844` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-light-custos-fixos.png` |
| Mês a Mês — drawer fechado | `390×844` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-dark-mes-a-mes-closed.png` |
| Mês a Mês — overlay mobile aberto | `390×844` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-dark-mes-a-mes-overlay.png` |
| Dashboard — drawer fechado | `390×844` | Escuro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-390-dark-dashbord.png` |
| Mês a Mês — mobile estreito | `360×800` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-360-light-mes-a-mes.png` |
| Compras Planejadas — mobile estreito | `360×800` | Claro | `D:\FinamMap\.specs\features\navegacao-header-responsivo\review-prints\mobile-360-light-compras-planejadas.png` |

## Probe auxiliar executado (scratch fora do repositório)

- Script: `C:\Users\Usuario1\.gemini\antigravity\brain\c81dc49f-3cf1-4f7f-b54c-3bce4ec83f25\scratch\probe-helper.mjs`
- Resultado relevante: `obterItensMenuVisiveis(true)` omite `custos-fixos` (`BR-008`); normalização de `/Despesas/`, `/Investimentos?x=1`, `/DASHBORD` e fallback `FinanMap` OK; `obterApresentacaoContexto({ proprietarioId: 'u1' })` retorna `"Dados de undefined"` quando `proprietarioNome` está ausente.

## Notes

- Modo compartilhado (`BR-008` ocultando `Custos Fixos`, `BannerModoCompartilhado`, troca `"Meus Dados"` ↔ `"Dados de <Nome>"` e restauração assíncrona) não foi exercitado ao vivo no navegador (sem convite aceito na conta e sem interceptação de API no sandbox); validado por código (`MainLayout.vue`, `ContextoSelector.vue`, `compartilhamento-store.ts`) e pelo probe do helper.
- Em `MainLayout.vue`, `<style lang="sass" scoped>` legado (`.menu-list .q-item { border-radius: 0 32px 32px 0 }`) sobrescreve `border-radius: 14px` de `.menu-title` mantendo `margin: 4px 8px`, gerando pill de borda esquerda reta afastada `8px` da borda no drawer expandido (`1280px`, overlay `800px` e `390px`).
- `Shape #3` cita "logo compacta no topo" no mini-rail, mas a implementação exibe `UserAvatar` (`36px`) no topo escuro para atender ao Critério 9 ("sem perder `UserAvatar` no layout").
- `obterApresentacaoContexto({ proprietarioId: 'u1' })` retorna `"Dados de undefined"` quando `proprietarioNome` está ausente (mesmo comportamento anterior de `ContextoSelector.vue`, sem regressão funcional).
- Em `390×844`, `.contexto-label` usa `max-width: 82px` — cabe `"Meus Dados"` inteiro (`77.94px`), mas nomes compartilhados longos truncarão cedo (previsto por `ellipsis` no Critério 11).
- O commit `998883c` alterou `src/boot/apexchart.ts` fora da lista de arquivos do plano apenas para corrigir erro de tipagem do `vue-tsc`.
- Em `390×844` modo escuro (`mobile-390-dark-mes-a-mes-closed.png`), a seta `<` de rolagem do `q-tabs` aparece sobre o `R` de `"Rendimentos"` (pré-existente, fora do escopo).
- A branch `feature/navegacao-header-responsivo` foi criada a partir da `main` local (`871d741`), que está `behind 15` em relação a `origin/main`.
- Os checks em `MainLayout.vue` / `NavegacaoLayoutHelper.mjs` no repositório são heurísticos e não detectam os defeitos visuais/comportamentais F1–F4.
- `npm test` (6/6), `npm run lint` (0 erros/avisos) e console do navegador (0 erros observados) passaram; resize dinâmico `1280 → 800 → 1280` e `800 → 360` com pausa de `1,5s` atualizaram corretamente `$q.screen` e o estado do drawer.
- O ambiente sandbox do navegador bloqueia `page.evaluate`/`getComputedStyle`/`scrollWidth`; ausência de `overflow-x` foi confirmada comparando larguras de `html`/`body`/`.q-layout`/`.q-header` contra o viewport e inspecionando visualmente as 24 capturas.
