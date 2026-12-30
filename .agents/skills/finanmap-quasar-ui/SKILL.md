---
name: finanmap-quasar-ui
description: Padrões de UI, layout responsivo e armadilhas conhecidas do Quasar 2 no FinanMap-Front-End (drawer/mini-rail, header mobile, modais .fm-modal, formulários, filtros e scripts de verificação). Use sempre que criar ou ajustar telas, layouts, headers, drawers, modais, inputs ou estilos CSS/SCSS em FinanMap-Front-End/src/.
---

# FinanMap — UI e Armadilhas do Quasar 2

Consulte este guia ao criar ou alterar componentes Vue + Quasar em `FinanMap-Front-End/`.

## Layout e Design System

- **Shell de página (`AD-005`):** use apenas `<q-page>` limpo dentro de `MainLayout.vue`. O espaçamento externo vem de `.page-content-shell` (`--page-padding: 24px`, `--page-padding-mobile: 12px`, `--page-max-width: 1400px` em `src/css/app.scss`). Não adicione `<q-page padding>`, `q-pa-lg` nem `max-width` próprio na página (exceção: `GerenciamentoMensalPageIndex.vue` mantém `.mes-a-mes-container` com `max-width: 1200px` centralizado e `.cards-resumo` com `max-width: 1008px` em 4 colunas / `500px` em 2 colunas).
- **Tabelas de transações (paridade obrigatória):** `RendimentoPage.vue`, `DespesaPage.vue` (`DespesaTableRow.vue`) e `InvestimentoPage.vue` devem compartilhar o mesmo layout e tipografia base (`.tabela-transacao` em `src/css/app.scss`: categoria e descrição `font-weight: 500`, valor `font-weight: 600` com `tabular-nums`). Ao mexer no visual de uma delas, verifique e atualize as demais, preservando apenas elementos exclusivos do tipo (como badge de paga/pendente e agrupamento em Despesas).
- **Modo compartilhado (`AD-004`):** `ModoCompartilhadoDock.vue` já cobre todas as rotas autenticadas via `MainLayout.vue`. Não coloque `<BannerModoCompartilhado />` em páginas novas — use apenas em modais fora do `<router-view>` (ex.: `CategoriaConfig.vue`). Respeite `compartilhamentoStore.podeEditar` em ações de escrita e mantenha telas do proprietário (`BR-008`) com redirect para `/`.
- **Modais de cadastro/edição (`.fm-modal`):** use as classes de `src/css/app.scss` (`--fm-modal-width`, `.fm-modal__header`, `.fm-modal__title`, `.fm-modal__subtitle`, `.fm-modal__separator`, `.fm-modal__form`, `.fm-modal__body`, `.fm-modal__label`, `.fm-modal__footer`). Todos os inputs devem ser `outlined rounded dense` com `hide-bottom-space` quando tiverem `:rules`. Sem emojis nos botões de ação.
- **Cards/listas com filtro:** siga a regra de ausência de layout shift de `AGENTS.md` (skeleton só na carga inicial com `min-height` compatível, cards montados sob `<q-inner-loading>` translúcido, `alturaMinimaTravada` via `offsetHeight`, `filtroExibido` separado de `filtroStatus` e contador de geração para descartar respostas obsoletas).

## Armadilhas do Quasar 2 confirmadas no FinanMap

1. **`q-mini-drawer-hide` esconde rótulos no celular:** em `q-drawer--mobile`, o Quasar também oculta `.q-mini-drawer-hide`. Controle a visibilidade de rótulos com estado próprio (`v-if="!drawerMini"`).
2. **`q-drawer` com `behavior="desktop"` + `:overlay="true"` não cria `.q-drawer__backdrop`:** o backdrop nativo só é renderizado quando `belowBreakpoint === true`. Para manter o header/hambúrguer clicável no mobile (overlay abaixo de `60px`), renderize backdrop próprio (`.drawer-backdrop-overlay` em `inset: 60px 0 0 0`).
3. **`q-scroll-area` exibe barra horizontal no mini-rail:** sempre passe `:horizontal-thumb-style="{ display: 'none' }"` e `:horizontal-bar-style="{ display: 'none' }"` com `overflow-x: hidden` no conteúdo.
4. **`q-gutter-*` aplica margem negativa (`-16px` / `-24px`):** ao remover breadcrumbs ou alinhar cards com tabelas/inputs, `q-gutter-lg`/`q-gutter-md` faz os blocos subirem para dentro do header ou desalinharem lateralmente. Prefira CSS Grid ou Flexbox com `gap`.
5. **`q-field__bottom` reserva `20px` mesmo sem erro quando há `:rules`:** some esse espaço ao usar `hide-bottom-space` (mensagens de erro continuam aparecendo ao validar). Em wrappers próprios (`MoneyInputBR.vue`, `CampoSelectServer.vue`), verifique se a prop `hideBottomSpace` é declarada e repassada ao componente Quasar interno.
6. **`q-card__actions--horiz > .q-btn-item + .q-btn-item` adiciona `margin-left: 8px`:** ao empilhar botões no mobile (`flex-direction: column-reverse`), zere com `margin-left: 0 !important`.
7. **`q-btn-toggle` com 3+ opções longas quebra em múltiplas linhas no mobile:** não force `grid-template-columns: repeat(3, 1fr)` quando houver rótulo largo (ex.: `Arquivadas`). Use `display: flex; flex-wrap: nowrap;`, `flex: 1 1 auto`, `font-size: 11px !important` (para vencer `size="13px"` inline) e oculte ícones decorativos abaixo de `480px`.
8. **Toolbar mobile estreita (`360px`–`390px`) e limite de tablet (`600px`):** `.q-toolbar` e `.q-toolbar__title` têm `padding: 0 12px` padrão e `<q-space />` rouba largura do título (truncando para `"M..."`). Em `< 600px`, omita `<q-space />`, reduza paddings horizontais e teste também em `600px` exatos (onde `$q.screen.gt.xs` ativa marca + seletor + `share` + `DateDisplay` juntos — mantenha `flex-shrink: 0` na marca e `DateDisplay` curto com `white-space: nowrap`).
9. **`q-page` dentro de `.page-content-shell`:** `QPage` injeta `min-height: calc(100vh - 60px)` inline, que somado ao `padding` do shell gera scrollbar mínima em páginas vazias. Mantenha `.page-content-shell > .q-page { min-height: auto !important; }` em `src/css/app.scss`.
10. **`q-select` sem `use-input` ignora `placeholder`:** use `label` ou o slot `#selected` se precisar exibir texto indicativo quando vazio.
11. **`q-btn` / `q-dialog__inner--minimized`:** `q-dialog__inner--minimized > div` limita `max-width: 560px` por padrão no desktop; leve isso em conta ao definir `--fm-modal-width`.

## Verificação após alterações de UI

1. Rode `npm test`, `npm run lint` e `npx vue-tsc --noEmit` (na raiz do `FinanMap-Front-End`).
2. Ao adicionar nova rota ou modal de cadastro, adicione a guarda correspondente em `scripts/check-navegacao-header.mjs` (`AD-004`, `AD-005`, `.fm-modal`).
3. Confira visualmente no navegador (`http://localhost:9000/`, **única** origem liberada no CORS) ao menos em `360×800`, `390×844`, `600×800`, `800×900` e `1280×800`, nos temas claro e escuro, sem `overflow-x`.
