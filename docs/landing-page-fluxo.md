# Fluxo da Landing Page (Visitantes Deslogados)

Documento de referência para implementar uma landing page de apresentação do **FinanMap** dentro do próprio repositório `FinanMap-Front-End`, visível **somente para usuários deslogados**.

## Objetivo e Escopo

- **Propósito:** apresentar o FinanMap para quem receber o link (`https://finanmap.devmoreno.com.br/`) e redirecionar para o fluxo de autenticação (`/login` e `/register`).
- **Fora de escopo:** SEO avançado, página comercial/vendas ou criação de um repositório separado.
- **Motivo de manter no `FinanMap-Front-End`:** reaproveita infraestrutura, build, tema claro/escuro, ativos (`src/assets/logo-sem-fundo-menor.png`) e navegação instantânea via Vue Router com lazy loading.

---

## Fluxo de Navegação e Regras de Acesso

```mermaid
flowchart TD
    A["Usuário acessa URL"] --> B{"Sessão válida?"}

    B -- "Não" --> C{"Qual rota?"}
    C -- "/" --> D["Redireciona para /apresentacao (LandingPage)"]
    C -- "/apresentacao" --> D
    C -- "/login, /register, /verify" --> E["Exibe página de autenticação"]
    C -- "Outra rota privada" --> F["Redireciona para /login (LoginPage)"]

    D -- "Botão Entrar" --> E
    D -- "Botão Criar conta" --> G["/register (CadastroPage)"]
    E -- "Código validado" --> H["Redireciona para / (Mês a Mês)"]

    B -- "Sim" --> I{"Qual rota?"}
    I -- "/apresentacao" --> H
    I -- "/ ou rota privada" --> J["Exibe app dentro do MainLayout"]
    I -- "/login, /register, /verify" --> K["Fluxo atual de autenticação"]
```

### Matriz de redirecionamento

| Rota acessada | Deslogado (`!token` ou refresh inválido) | Logado (sessão válida) |
| --- | --- | --- |
| `/` | Redireciona para `/apresentacao` (`LandingPage`) | Abre `Mês a Mês` (`MesAMes` / `RecebimentosPage`) |
| `/apresentacao` | Exibe `LandingPage` | Redireciona para `/` (`MesAMes`) |
| `/login`, `/register`, `/verify` | Exibe normalmente | Mantém comportamento atual |
| `/dashbord`, `/metas`, `/compras-planejadas`, `/custos-fixos` | Redireciona para `/login` (`LoginPage`) | Exibe normalmente |

---

## Arquivos Impactados

| Arquivo | Ação | Descrição |
| --- | --- | --- |
| `src/pages/Landing/LandingPage.vue` | Criar | Página pública fora do `MainLayout.vue` (sem drawer e sem `ModoCompartilhadoDock.vue`). |
| `src/router/routes.ts` | Editar | Registrar rota pública `{ path: '/apresentacao', name: 'LandingPage', component: () => import('src/pages/Landing/LandingPage.vue') }` fora do `MainLayout`. |
| `src/router/index.ts` | Editar | Incluir `'/apresentacao'` em `publicPages`; redirecionar `'/'` sem sessão para `LandingPage`; redirecionar `'/apresentacao'` com sessão válida para `'/'`; manter demais rotas privadas redirecionando para `LoginPage`. |
| `scripts/check-landing-page.mjs` (ou `check-navegacao-header.mjs`) | Criar / Editar | Validar regras de redirecionamento e guardas da nova rota e adicioná-lo ao `npm test` se criado em arquivo separado. |

### Arquivos preservados (sem alteração necessária)

Como `'/'` continua representando `MesAMes` para usuários autenticados, os fluxos existentes seguem intactos:

- `src/pages/Autenticacao/ConfirmarCodigoLoginPage.vue` (`router.push('/')`)
- `src/pages/CustosFixos/CustosFixosPage.vue` (`router.push('/')` em modo compartilhado)
- `src/pages/GerenciamentoMensal/GerenciamentoMensalPageIndex.vue` (`to="/"`)
- `src/pages/ErrorNotFound.vue` (`to="/"`)
- `scripts/check-navegacao-header.mjs` (rotas ativas e títulos do `MainLayout`)

---

## Estrutura Sugerida da Landing Page

1. **Cabeçalho simples:** logo (`src/assets/logo-sem-fundo-menor.png`), opcional botão de alternar tema claro/escuro (`theme-store`) e ações **Entrar** (`/login`) e **Criar conta** (`/register`).
2. **Hero:** título direto apresentando o FinanMap, breve descrição de apoio, CTA principal para `/login` e prévia visual (cards ilustrativos ou prints do sistema).
3. **Principais módulos:**
   - **Mês a Mês:** gestão de Rendimentos, Despesas e Investimentos.
   - **Dashboard:** visão consolidada com indicadores, categorias, saldo e evolução (linhas/barras).
   - **Metas Financeiras:** acompanhamento de objetivos.
   - **Compras Planejadas:** planejamento antes de efetivar gastos.
   - **Custos Fixos:** controle de despesas recorrentes (exclusivo do proprietário).
   - **Modo Compartilhado:** acesso de convidados com permissão de **Edição** ou **Somente leitura**.
4. **Acesso sem senha:** explicação curta do fluxo por código enviado por e-mail.
5. **Rodapé enxuto:** logo + links rápidos para **Entrar** e **Criar conta**.

---

## Requisitos Técnicos e de Qualidade

- **Tema claro/escuro:** utilizar exclusivamente as variáveis CSS já definidas em `src/css/app.scss` (`--bg-card`, `--text-primary`, `--text-secondary`, `--border-color`, etc.).
- **Responsividade:** validar sem `overflow-x` em `360×800`, `390×844`, `600×800`, `800×900` e `1280×800`.
- **Acessibilidade e movimento:** respeitar `prefers-reduced-motion`, usar hierarquia semântica de títulos e bom contraste nos dois temas.
- **Segurança:** não utilizar `v-html` nem `html: true` (coberto por `scripts/check-security-guards.mjs`).
- **Erro de rede no refresh:** manter a regra atual de `refreshTokenManager.shouldClearTokenOnRefreshError(error)` para não deslogar usuários em instabilidades temporárias da API.

---

## Checklist de Implementação

- [x] Criar branch a partir de `main` (`feature/landing-page`).
- [x] Definir detalhes em aberto (ver seção abaixo).
- [x] Criar `src/pages/Landing/LandingPage.vue` com lazy loading e subcomponentes de motion design.
- [x] Registrar rota `/apresentacao` em `src/router/routes.ts`.
- [x] Atualizar `beforeEach` em `src/router/index.ts` usando `src/helpers/LandingRouteHelper.mjs`.
- [x] Cobrir os redirecionamentos em `scripts/check-landing-page.mjs` (`npm test`).
- [x] Validar `npm test`, `npm run lint` e `npx vue-tsc --noEmit`.
- [x] Conferir visualmente no navegador local (claro e escuro, desktop e mobile) e preparar Deploy Preview da Netlify.

---

## Decisões Fechadas

1. **Botão de alternar tema claro/escuro no cabeçalho:** incluído, sincronizado com `theme-store` (também alterna os prints reais do tour interativo).
2. **Prévia visual:** **prints reais** das 6 visões do FinanMap (Mês a Mês, Dashboard, Metas Financeiras, Compras Planejadas, Custos Fixos e Modo Compartilhado com o dock ativo), capturados nos temas claro e escuro com dados fictícios e otimizados em `.webp`.
3. **Destino após logout:** mantido em `/login` (com retorno discreto `"Conhecer o FinanMap"` para `/apresentacao`).
