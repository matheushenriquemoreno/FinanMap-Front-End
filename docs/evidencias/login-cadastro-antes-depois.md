# Comparação — Antes e Depois: Login, Cadastro, Confirmação e Carregamento

Documentação visual da remodelagem das telas de **Login** (`/login`), **Cadastro** (`/register`), **Confirmação de login** (`/verify`) e da **Tela de Carregamento** (`#app-initial-loader` e `AppLoadingScreen.vue`) do **FinanMap**, mantendo paridade estética com a Landing Page (`/apresentacao`).

## Resumo das mudanças

| Aspecto | Antes | Depois |
| --- | --- | --- |
| **Plano de fundo** | Gradiente azul estático sem relação visual com a landing page | Mesmo `LandingHeroCanvas` da Landing Page (globo topográfico 3D com partículas) em animação ambiente contínua, **sem reação ao mouse** (`:interactive="false"`) e sem fade inferior (`:fade-bottom="false"`) |
| **Troca de tema** | Ausente nas telas de autenticação; `themeStore.initTheme()` não era chamado em `/login` e `/register` | Botão `Modo claro` / `Modo escuro` no header (ícone circular em telas `<= 420px`) sincronizado com `theme-store` e `localStorage`, com inicialização automática no mount |
| **Cartão e hierarquia** | Caixa sólida simples com logo solta acima e link de baixo contraste no modo escuro | `AuthShell.vue` com cartão translúcido (`backdrop-filter: blur(22px)`), filete luminoso superior, chip da marca, aviso `Acesso sem senha · Código único por e-mail` uma única vez no rodapé do login e selo `Cadastro rápido` no cadastro |
| **Campos e botões** | Inputs `filled` sem rótulo ou ícone; botões em caixa alta com larguras inconsistentes (`90%` vs `280px`) | `<label for>` acessível, ícones contextuais, `type="email"`, `inputmode="email"`, `autocomplete`, borda única nítida (padrão, foco e erro) e botão full-width padronizado |
| **Acessibilidade e responsividade** | Sem `prefers-reduced-motion` nem guardas automatizadas para o shell | Respeita `prefers-reduced-motion`, `:focus-visible`, `text-wrap: balance` e `0px` de `overflow-x` em `360×800`, `390×844`, `600×800`, `800×900` e `1280×800` |
| **Tela de carregamento** | Fundo roxo, `favicon.ico` opaco, texto em gradiente e spinner simples | Mesmo fundo navy/obsidian da Landing Page com chip translúcido, logo transparente otimizada (`public/logo-loader.png`, `21,1 KB`), anel orbital SVG com ponto guia ciano, barra indeterminada, tema claro/escuro e `prefers-reduced-motion` |

---

## Login (`/login`) — Antes vs Depois

### Desktop — Tema escuro (`1280×800`)

| Antes | Depois |
| :---: | :---: |
| ![Login antes — desktop escuro](img/antes-login-desktop-dark.png) | ![Login depois — desktop escuro](img/depois-login-desktop-dark.jpg) |

### Desktop — Tema claro (`1280×800`)

| Antes | Depois |
| :---: | :---: |
| ![Login antes — desktop claro](img/antes-login-desktop-light.png) | ![Login depois — desktop claro](img/depois-login-desktop-light.jpg) |

### Mobile — Tema escuro (`390×844`)

| Antes | Depois |
| :---: | :---: |
| ![Login antes — mobile escuro](img/antes-login-mobile-dark.png) | ![Login depois — mobile escuro](img/depois-login-mobile-dark.jpg) |

### Mobile — Tema claro (`390×844` e `360×800`)

| `390×844` | `360×800` |
| :---: | :---: |
| ![Login depois — mobile claro 390×844](img/depois-login-mobile-light.jpg) | ![Login depois — mobile claro 360×800](img/depois-login-360-light.jpg) |

---

## Cadastro (`/register`) — Antes vs Depois

### Desktop — Tema escuro (`1280×800`)

| Antes | Depois |
| :---: | :---: |
| ![Cadastro antes — desktop escuro](img/antes-cadastro-desktop-dark.png) | ![Cadastro depois — desktop escuro](img/depois-cadastro-desktop-dark.jpg) |

### Desktop — Tema claro (`1280×800`)

| Antes | Depois |
| :---: | :---: |
| ![Cadastro antes — desktop claro](img/antes-cadastro-desktop-light.png) | ![Cadastro depois — desktop claro](img/depois-cadastro-desktop-light.jpg) |

### Mobile — Tema escuro (`390×844`)

| Antes | Depois |
| :---: | :---: |
| ![Cadastro antes — mobile escuro](img/antes-cadastro-mobile-dark.png) | ![Cadastro depois — mobile escuro](img/depois-cadastro-mobile-dark.jpg) |

### Mobile — Tema claro (`390×844`)

![Cadastro depois — mobile claro 390×844](img/depois-cadastro-mobile-light.jpg)

---

## Confirmação de Login (`/verify`) — Antes vs Depois

### Desktop — Tema escuro (`1280×800`)

| Antes | Depois |
| :---: | :---: |
| ![Verificação antes — desktop escuro](img/antes-verify-desktop-dark.png) | ![Verificação depois — desktop escuro](img/depois-verify-desktop-dark.jpg) |

### Desktop — Tema claro (`1280×800`)

| Antes | Depois |
| :---: | :---: |
| ![Verificação antes — desktop claro](img/antes-verify-desktop-light.png) | ![Verificação depois — desktop claro](img/depois-verify-desktop-light.jpg) |

### Mobile — Tema escuro (`390×844` e `360×800`)

| Antes (`390×844`) | Depois (`390×844`) | Depois (`360×800`) |
| :---: | :---: | :---: |
| ![Verificação antes — mobile escuro](img/antes-verify-mobile-dark.png) | ![Verificação depois — mobile escuro](img/depois-verify-mobile-dark.jpg) | ![Verificação depois — mobile estreito escuro](img/depois-verify-360-dark.jpg) |

### Estados — Código preenchido e validação

| Código digitado (escuro) | Validação (claro) |
| :---: | :---: |
| ![Verificação — código preenchido](img/depois-verify-codigo-dark.jpg) | ![Verificação — erro de validação](img/depois-verify-validacao-light.jpg) |

---

## Estados de foco e validação

| Foco — Login (escuro) | Validação — Login (claro) | Validação — Cadastro (escuro) |
| :---: | :---: | :---: |
| ![Login — estado de foco](img/depois-login-foco-dark.jpg) | ![Login — erro de validação](img/depois-login-validacao-light.jpg) | ![Cadastro — erro de validação](img/depois-cadastro-validacao.jpg) |

---

## Tela de Carregamento (`index.html` e `AppLoadingScreen.vue`) — Antes vs Depois

### Desktop (`1280×800`) e Mobile (`390×844`)

| Antes | Depois (Desktop) | Depois (Mobile) |
| :---: | :---: | :---: |
| ![Carregamento antes](img/antes-loader.jpg) | ![Carregamento depois — desktop](img/depois-loader-desktop.jpg) | ![Carregamento depois — mobile](img/depois-loader-mobile.jpg) |

---

## Verificações realizadas

- **`npm test`** (12/12 scripts aprovados, incluindo `check-dark-mode.mjs`, `check-security-guards.mjs` e `check-landing-page.mjs` validando `AuthShell.vue`, `:interactive="false"` e `ConfirmarCodigoLoginPage.vue`).
- **`npm run lint`**: 0 erros e 0 avisos.
- **`npx vue-tsc --noEmit`**: 0 erros de tipagem.
- **Responsividade (`overflow-x`)**: zero overflow em `360×800`, `390×844`, `600×800`, `800×900` e `1280×800` (incluindo `/verify`).
- **Fundo sem reação ao mouse**: confirmado em `/login` com eventos `pointermove` simulados que o globo mantém apenas a animação ambiente padrão, preservando a interatividade completa em `/apresentacao`.
- **Escopo preservado**: lógica de autenticação, verificação de código, redirecionamento sem e-mail em `/verify` e fluxos de sessão existentes mantidos intactos.
