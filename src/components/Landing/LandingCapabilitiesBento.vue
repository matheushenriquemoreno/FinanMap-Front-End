<template>
  <section
    id="recursos"
    ref="secaoRef"
    class="fm-bento"
    :class="isDark ? 'fm-bento--dark' : 'fm-bento--light'"
    aria-labelledby="fm-bento-heading"
  >
    <div class="fm-bento__container">
      <header class="fm-bento__header">
        <h2 id="fm-bento-heading" class="fm-bento__title">
          Detalhes pensados para o uso diário.
        </h2>
        <p class="fm-bento__subtitle">
          Experimente abaixo como o FinanMap simplifica login, vencimentos, compartilhamento e
          despesas.
        </p>
      </header>

      <div class="fm-bento__grid" :class="{ 'is-visible': secaoRevelada }">
        <!-- Card 01: Acesso sem senha por código -->
        <article class="fm-card fm-card--span-2" style="--card-delay: 0ms">
          <div class="fm-card__stage fm-auth-stage">
            <div class="fm-auth-envelope">
              <div class="fm-auth-brand">
                <span class="fm-auth-monogram" aria-hidden="true">FM</span>
                <span class="fm-auth-brand-name">FinanMap</span>
                <span class="fm-auth-pill">Sem senha</span>
              </div>

              <div class="fm-auth-body">
                <Transition name="fm-stage-swap" mode="out-in">
                  <div v-if="estagioLogin === 'digitando'" key="digitando" class="fm-auth-step">
                    <span class="fm-auth-label">Seu e-mail de acesso</span>
                    <div class="fm-auth-input">
                      <q-icon name="mail_outline" size="16px" class="fm-auth-input-icon" />
                      <span class="fm-auth-typed">{{ emailDigitado }}</span>
                      <span class="fm-auth-caret" aria-hidden="true"></span>
                    </div>
                    <span class="fm-auth-hint">Enviaremos um código único de 6 dígitos.</span>
                  </div>

                  <div v-else-if="estagioLogin === 'codigo'" key="codigo" class="fm-auth-step">
                    <span class="fm-auth-label">Código enviado para marina@finanmap.app</span>
                    <div class="fm-auth-code" aria-label="Código de acesso 842 917">842 917</div>
                    <span class="fm-auth-hint">Válido por poucos minutos · Uso único</span>
                  </div>

                  <div v-else key="confirmado" class="fm-auth-step fm-auth-step--done">
                    <span class="fm-auth-verified">
                      <q-icon name="check_circle" size="18px" />
                      Acesso confirmado
                    </span>
                    <span class="fm-auth-hint">Sessão segura iniciada sem precisar de senha.</span>
                  </div>
                </Transition>
              </div>
            </div>

            <button
              type="button"
              class="fm-sim-btn"
              @click="reiniciarSimulacaoLogin"
            >
              <q-icon name="replay" size="15px" />
              <span>Simular envio</span>
            </button>
          </div>

          <footer class="fm-card__footer">
            <span class="fm-card__num">01</span>
            <h3 class="fm-card__title">Acesso sem senha por código</h3>
          </footer>
        </article>

        <!-- Card 02: Lembretes de Custos Fixos por e-mail -->
        <article
          class="fm-card fm-card--span-2"
          style="--card-delay: 70ms"
          @pointerenter="pausarCicloTiles = true"
          @pointerleave="pausarCicloTiles = false"
        >
          <div class="fm-card__stage fm-tiles-stage">
            <div class="fm-tiles-channel">
              <q-icon name="mail_outline" size="14px" />
              <span>Notificação por e-mail</span>
            </div>

            <div class="fm-tiles-viewport">
              <div class="fm-tiles-grid" role="group" aria-label="Calendário de vencimentos">
                <button
                  v-for="tile in tilesCalendario"
                  :key="tile.dia"
                  type="button"
                  class="fm-tile"
                  :class="[
                    tile.status ? `fm-tile--${tile.status}` : 'fm-tile--idle',
                    { 'is-active': tile.dia === diaFoco },
                  ]"
                  :aria-label="labelAriaTile(tile)"
                  :aria-pressed="tile.status ? tile.dia === diaFoco : undefined"
                  :disabled="!tile.status"
                  @pointerenter="aoInteragirTile(tile)"
                  @click="aoInteragirTile(tile)"
                >
                  <span class="fm-tile__day">{{ String(tile.dia).padStart(2, '0') }}</span>
                </button>
              </div>
            </div>

            <div class="fm-tile-legend">
              <span
                class="fm-tile-legend__dot"
                :class="`fm-tile-legend__dot--${tileAtivo.status}`"
                aria-hidden="true"
              ></span>
              <span class="fm-tile-legend__text">
                <strong>Dia {{ String(tileAtivo.dia).padStart(2, '0') }}</strong>
                · {{ tileAtivo.titulo }}
              </span>
              <span
                class="fm-tile-legend__badge"
                :class="`fm-tile-legend__badge--${tileAtivo.status}`"
              >
                <q-icon
                  :name="tileAtivo.status === 'pago' ? 'check_circle' : 'mail'"
                  size="12px"
                  aria-hidden="true"
                />
                <span>{{ tileAtivo.rotuloStatus }}</span>
              </span>
            </div>
          </div>

          <footer class="fm-card__footer">
            <span class="fm-card__num">02</span>
            <h3 class="fm-card__title">Lembretes de custos fixos por e-mail</h3>
          </footer>
        </article>

        <!-- Card 03: Modo Compartilhado com permissões -->
        <article class="fm-card fm-card--span-2" style="--card-delay: 140ms">
          <div class="fm-card__stage fm-shared-stage">
            <div class="fm-shared-list" role="radiogroup" aria-label="Selecionar contexto de dados">
              <button
                v-for="contexto in contextosCompartilhados"
                :key="contexto.id"
                type="button"
                class="fm-shared-row"
                :class="{ 'is-active': contextoAtivoId === contexto.id }"
                role="radio"
                :aria-checked="contextoAtivoId === contexto.id"
                @pointerenter="contextoAtivoId = contexto.id"
                @click="contextoAtivoId = contexto.id"
              >
                <q-icon :name="contexto.icone" size="16px" class="fm-shared-row__icon" />
                <span class="fm-shared-row__label">{{ contexto.label }}</span>
                <span
                  class="fm-shared-row__perm"
                  :class="`fm-shared-row__perm--${contexto.tipo}`"
                >
                  {{ contexto.permissaoCurta }}
                </span>
              </button>
            </div>

            <div class="fm-dock-preview-wrap">
              <Transition name="fm-dock-swap" mode="out-in">
                <div
                  v-if="contextoAtivo.tipo !== 'proprietario'"
                  :key="contextoAtivo.id"
                  class="fm-mini-dock"
                  role="status"
                >
                  <span class="fm-mini-dock__avatar" aria-hidden="true">
                    {{ contextoAtivo.iniciais }}
                    <span
                      class="fm-mini-dock__dot"
                      :class="
                        contextoAtivo.tipo === 'edicao'
                          ? 'fm-mini-dock__dot--edicao'
                          : 'fm-mini-dock__dot--leitura'
                      "
                    ></span>
                  </span>

                  <span class="fm-mini-dock__name">{{ contextoAtivo.nomeCurto }}</span>

                  <span
                    class="fm-mini-dock__badge"
                    :class="
                      contextoAtivo.tipo === 'edicao'
                        ? 'fm-mini-dock__badge--edicao'
                        : 'fm-mini-dock__badge--leitura'
                    "
                  >
                    {{ contextoAtivo.permissaoLabel }}
                  </span>

                  <button
                    type="button"
                    class="fm-mini-dock__back"
                    aria-label="Voltar para Meus Dados"
                    @click="contextoAtivoId = 'proprio'"
                  >
                    Voltar
                  </button>
                </div>

                <div v-else key="proprio" class="fm-mini-dock-idle" role="status">
                  <span class="fm-mini-dock-idle__dot" aria-hidden="true"></span>
                  <span>Você está vendo sua conta</span>
                </div>
              </Transition>
            </div>
          </div>

          <footer class="fm-card__footer">
            <span class="fm-card__num">03</span>
            <h3 class="fm-card__title">Modo compartilhado com permissões</h3>
          </footer>
        </article>

        <!-- Card 04 (largo): Despesas agrupadas e status pago (espelho da modal real) -->
        <article class="fm-card fm-card--span-3" style="--card-delay: 200ms">
          <div class="fm-card__stage fm-expenses-stage">
            <div class="fm-mini-modal">
              <div class="fm-mini-modal__head">
                <div class="fm-mini-modal__head-left">
                  <span class="fm-group-head__icon" aria-hidden="true">
                    <q-icon name="credit_card" size="16px" />
                  </span>
                  <div class="fm-mini-modal__titles">
                    <span class="fm-group-head__name">Cartão de Crédito</span>
                    <span class="fm-mini-modal__sub">Cartão · Abril</span>
                  </div>
                </div>
                <div class="fm-mini-modal__head-right">
                  <span class="fm-group-head__total">R$ 2.180,00</span>
                  <span class="fm-mini-modal__close" aria-hidden="true">
                    <q-icon name="close" size="14px" />
                  </span>
                </div>
              </div>

              <div class="fm-expenses-body">
                <div class="fm-progress-meta">
                  <span class="fm-progress-count">
                    <strong>{{ totalPagas }}</strong> de {{ despesasFilhas.length }} pagas
                  </span>
                  <div class="fm-progress-track" aria-hidden="true">
                    <div
                      class="fm-progress-fill"
                      :style="{ transform: `scaleX(${progressoPagas})` }"
                    ></div>
                  </div>
                  <span class="fm-progress-pct">{{ percentualPagas }}%</span>
                </div>

                <div class="fm-child-list" role="group" aria-label="Itens do Cartão de Crédito">
                  <button
                    v-for="item in despesasFilhas"
                    :key="item.id"
                    type="button"
                    class="fm-child-row"
                    :class="item.paga ? 'is-paid' : 'is-pending'"
                    :aria-pressed="item.paga"
                    @click="alternarStatusDespesa(item.id)"
                  >
                    <span class="fm-child-row__info">
                      <span class="fm-child-row__title-line">
                        <span class="fm-child-row__name">{{ item.descricao }}</span>
                        <span v-if="item.parcela" class="fm-parcela-badge">{{ item.parcela }}</span>
                      </span>
                      <span class="fm-child-row__cat">↓ {{ item.categoria }}</span>
                    </span>
                    <span class="fm-child-row__right">
                      <span class="fm-child-row__value">{{ item.valorFormatado }}</span>
                      <span
                        class="fm-status-badge"
                        :class="item.paga ? 'fm-status-badge--paid' : 'fm-status-badge--pending'"
                      >
                        <q-icon
                          :name="item.paga ? 'check_circle' : 'schedule'"
                          size="12px"
                        />
                        {{ item.paga ? 'Paga' : 'Pendente' }}
                      </span>
                    </span>
                  </button>
                </div>

                <p class="fm-expenses-note">
                  O status pago é informativo e mantém os totais do mês.
                </p>
              </div>
            </div>
          </div>

          <footer class="fm-card__footer">
            <span class="fm-card__num">04</span>
            <h3 class="fm-card__title">Despesas agrupadas e status pago</h3>
          </footer>
        </article>

        <!-- Card 05 (largo): Equilíbrio em movimento (Canvas 2D) -->
        <article
          ref="fanCardRef"
          class="fm-card fm-card--span-3 fm-card--fan"
          style="--card-delay: 260ms"
          @pointermove="onFanPointerMove"
          @pointerleave="onFanPointerLeave"
        >
          <div class="fm-card__stage fm-fan-stage">
            <canvas
              ref="fanCanvasRef"
              class="fm-fan-canvas"
              aria-hidden="true"
            ></canvas>

            <div class="fm-fan-legend" aria-hidden="true">
              <span class="fm-fan-chip">
                <i style="background: #21ba45"></i>Rendimentos
              </span>
              <span class="fm-fan-chip">
                <i style="background: #31ccec"></i>Investimentos
              </span>
              <span class="fm-fan-chip">
                <i style="background: #4c44e7"></i>Metas
              </span>
              <span class="fm-fan-chip">
                <i style="background: #26a69a"></i>Equilíbrio
              </span>
            </div>
          </div>

          <footer class="fm-card__footer">
            <span class="fm-card__num">05</span>
            <h3 class="fm-card__title">Equilíbrio em movimento</h3>
          </footer>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

type EstagioLogin = 'digitando' | 'codigo' | 'confirmado';
type StatusTile = 'aviso' | 'hoje' | 'pago';
type TipoContexto = 'proprietario' | 'edicao' | 'leitura';

interface TileCalendario {
  dia: number;
  status: StatusTile | null;
  titulo: string;
  rotuloStatus: string;
}

interface ContextoCompartilhadoItem {
  id: string;
  icone: string;
  label: string;
  nomeCurto: string;
  iniciais: string;
  tipo: TipoContexto;
  permissaoLabel: string;
  permissaoCurta: string;
}

interface DespesaFilhaDemo {
  id: string;
  descricao: string;
  categoria: string;
  parcela?: string;
  valorFormatado: string;
  paga: boolean;
}

const props = defineProps<{
  isDark: boolean;
}>();

function clamp(valor: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, valor));
}

// ===== Estado global de visibilidade & movimento =====
const secaoRef = ref<HTMLElement | null>(null);
const secaoRevelada = ref<boolean>(false);
const secaoVisivel = ref<boolean>(false);
const prefersReducedMotion = ref<boolean>(false);

let secaoObserver: IntersectionObserver | null = null;
let revealObserver: IntersectionObserver | null = null;
let motionQuery: MediaQueryList | null = null;

// ===== Card 01: Acesso sem senha por código =====
const EMAIL_DEMO = 'marina@finanmap.app';
const estagioLogin = ref<EstagioLogin>('codigo');
const emailDigitado = ref<string>(EMAIL_DEMO);
let timerLogin: number | null = null;
let intervaloDigitacao: number | null = null;

function limparTimersLogin(): void {
  if (timerLogin !== null) {
    window.clearTimeout(timerLogin);
    timerLogin = null;
  }
  if (intervaloDigitacao !== null) {
    window.clearInterval(intervaloDigitacao);
    intervaloDigitacao = null;
  }
}

function iniciarCicloLogin(forcarAnimacao = false): void {
  limparTimersLogin();

  if (prefersReducedMotion.value && !forcarAnimacao) {
    estagioLogin.value = 'codigo';
    emailDigitado.value = EMAIL_DEMO;
    return;
  }

  estagioLogin.value = 'digitando';
  emailDigitado.value = EMAIL_DEMO.slice(0, 6);
  let pos = 6;

  intervaloDigitacao = window.setInterval(() => {
    pos += 1;
    emailDigitado.value = EMAIL_DEMO.slice(0, pos);
    if (pos >= EMAIL_DEMO.length) {
      if (intervaloDigitacao !== null) {
        window.clearInterval(intervaloDigitacao);
        intervaloDigitacao = null;
      }
      timerLogin = window.setTimeout(() => {
        estagioLogin.value = 'codigo';
        timerLogin = window.setTimeout(() => {
          estagioLogin.value = 'confirmado';
          if (secaoVisivel.value && !prefersReducedMotion.value && !document.hidden) {
            timerLogin = window.setTimeout(() => {
              iniciarCicloLogin();
            }, 2800);
          }
        }, 3200);
      }, 650);
    }
  }, 48);
}

function reiniciarSimulacaoLogin(): void {
  iniciarCicloLogin(true);
}

// ===== Card 02: Lembretes de Custos Fixos (grade 4x4) =====
const tilesCalendario: readonly TileCalendario[] = [
  { dia: 1, status: null, titulo: '', rotuloStatus: '' },
  { dia: 2, status: null, titulo: '', rotuloStatus: '' },
  { dia: 3, status: 'pago', titulo: 'Condomínio', rotuloStatus: 'Pago' },
  { dia: 4, status: null, titulo: '', rotuloStatus: '' },
  { dia: 5, status: 'pago', titulo: 'Energia elétrica', rotuloStatus: 'Pago' },
  { dia: 6, status: null, titulo: '', rotuloStatus: '' },
  { dia: 7, status: 'hoje', titulo: 'Aluguel', rotuloStatus: 'E-mail · Vence hoje' },
  { dia: 8, status: null, titulo: '', rotuloStatus: '' },
  { dia: 9, status: null, titulo: '', rotuloStatus: '' },
  { dia: 10, status: 'aviso', titulo: 'Internet fibra', rotuloStatus: 'E-mail · 3 dias antes' },
  { dia: 11, status: null, titulo: '', rotuloStatus: '' },
  { dia: 12, status: null, titulo: '', rotuloStatus: '' },
  { dia: 13, status: null, titulo: '', rotuloStatus: '' },
  { dia: 14, status: 'aviso', titulo: 'Plano de saúde', rotuloStatus: 'E-mail · 3 dias antes' },
  { dia: 15, status: null, titulo: '', rotuloStatus: '' },
  { dia: 16, status: null, titulo: '', rotuloStatus: '' },
];

const diasDestacados = tilesCalendario.filter((t) => t.status !== null);
const diaFoco = ref<number>(7);
const pausarCicloTiles = ref<boolean>(false);
let timerTiles: number | null = null;

const tileAtivo = computed<TileCalendario>(() => {
  return (
    diasDestacados.find((item) => item.dia === diaFoco.value) ??
    diasDestacados[0]!
  );
});

function aoInteragirTile(tile: TileCalendario): void {
  if (!tile.status) {
    return;
  }
  diaFoco.value = tile.dia;
}

function labelAriaTile(tile: TileCalendario): string {
  if (!tile.status) {
    return `Dia ${tile.dia} sem vencimento`;
  }
  if (tile.status === 'pago') {
    return `Dia ${tile.dia}: ${tile.titulo}, pago`;
  }
  return `Dia ${tile.dia}: ${tile.titulo}, lembrete por e-mail (${tile.rotuloStatus})`;
}

function pararTimerTiles(): void {
  if (timerTiles !== null) {
    window.clearInterval(timerTiles);
    timerTiles = null;
  }
}

function iniciarTimerTiles(): void {
  pararTimerTiles();
  if (prefersReducedMotion.value || document.hidden) {
    return;
  }
  timerTiles = window.setInterval(() => {
    if (!secaoVisivel.value || pausarCicloTiles.value || document.hidden) {
      return;
    }
    const indiceAtual = diasDestacados.findIndex((t) => t.dia === diaFoco.value);
    const proximo = diasDestacados[(indiceAtual + 1) % diasDestacados.length];
    if (proximo) {
      diaFoco.value = proximo.dia;
    }
  }, 2400);
}

// ===== Card 03: Modo Compartilhado com permissões =====
const contextosCompartilhados: readonly ContextoCompartilhadoItem[] = [
  {
    id: 'proprio',
    icone: 'person',
    label: 'Meus Dados',
    nomeCurto: 'Meus Dados',
    iniciais: 'MD',
    tipo: 'proprietario',
    permissaoLabel: 'Proprietário',
    permissaoCurta: 'Proprietário',
  },
  {
    id: 'ana',
    icone: 'edit_note',
    label: 'Dados de Ana Souza',
    nomeCurto: 'Ana Souza',
    iniciais: 'AS',
    tipo: 'edicao',
    permissaoLabel: 'Edição',
    permissaoCurta: 'Edição',
  },
  {
    id: 'lucas',
    icone: 'visibility',
    label: 'Dados de Lucas',
    nomeCurto: 'Lucas',
    iniciais: 'LC',
    tipo: 'leitura',
    permissaoLabel: 'Somente leitura',
    permissaoCurta: 'Leitura',
  },
];

const contextoAtivoId = ref<string>('ana');
const contextoAtivo = computed<ContextoCompartilhadoItem>(() => {
  return (
    contextosCompartilhados.find((item) => item.id === contextoAtivoId.value) ??
    contextosCompartilhados[0]!
  );
});

// ===== Card 04: Despesas agrupadas e status pago =====
const despesasFilhas = ref<DespesaFilhaDemo[]>([
  {
    id: 'mercado',
    descricao: 'Supermercado do Mês',
    categoria: 'Alimentação',
    valorFormatado: 'R$ 890,00',
    paga: true,
  },
  {
    id: 'notebook',
    descricao: 'Notebook Trabalho',
    categoria: 'Educação',
    parcela: '3/6',
    valorFormatado: 'R$ 740,00',
    paga: false,
  },
  {
    id: 'restaurantes',
    descricao: 'Restaurantes e Cafés',
    categoria: 'Lazer',
    valorFormatado: 'R$ 550,00',
    paga: false,
  },
]);

const totalPagas = computed<number>(() => despesasFilhas.value.filter((item) => item.paga).length);
const progressoPagas = computed<number>(() =>
  clamp(totalPagas.value / Math.max(1, despesasFilhas.value.length), 0, 1),
);
const percentualPagas = computed<number>(() => Math.round(progressoPagas.value * 100));

function alternarStatusDespesa(id: string): void {
  const alvo = despesasFilhas.value.find((item) => item.id === id);
  if (alvo) {
    alvo.paga = !alvo.paga;
  }
}

// ===== Card 05: Leque cinético Canvas 2D =====
const fanCardRef = ref<HTMLElement | null>(null);
const fanCanvasRef = ref<HTMLCanvasElement | null>(null);

const TOTAL_LAMINAS = 15;
const PALETA_FAN: readonly [number, number, number][] = [
  [33, 186, 69],  // Rendimentos #21ba45
  [38, 166, 154], // Equilíbrio #26a69a
  [49, 204, 236], // Investimentos #31ccec
  [76, 68, 231],  // Metas #4c44e7
];

let fanCtx: CanvasRenderingContext2D | null = null;
let fanWidth = 0;
let fanHeight = 0;
let fanPointerTarget = 0;
let fanPointerSmooth = 0;
let fanRafId: number | null = null;
let fanStartTime = 0;
let fanResizeObserver: ResizeObserver | null = null;

function interpolarCor(tNorm: number): [number, number, number] {
  const maxIdx = PALETA_FAN.length - 1;
  const pos = clamp(tNorm, 0, 1) * maxIdx;
  const i0 = Math.floor(pos);
  const i1 = Math.min(maxIdx, i0 + 1);
  const frac = pos - i0;
  const c0 = PALETA_FAN[i0]!;
  const c1 = PALETA_FAN[i1]!;
  return [
    Math.round(c0[0] + (c1[0] - c0[0]) * frac),
    Math.round(c0[1] + (c1[1] - c0[1]) * frac),
    Math.round(c0[2] + (c1[2] - c0[2]) * frac),
  ];
}

function desenharLeque(tempoSegundos: number): void {
  if (!fanCtx || fanWidth <= 0 || fanHeight <= 0) {
    return;
  }

  const ctx = fanCtx;
  ctx.clearRect(0, 0, fanWidth, fanHeight);

  const px = fanWidth * 0.5;
  const py = fanHeight * 1.04;
  const comprimentoBase = Math.min(fanHeight * 0.88, fanWidth * 0.58);
  const abertura = prefersReducedMotion.value
    ? 0.9
    : 0.78 + 0.19 * Math.sin(tempoSegundos * 0.58);

  const ordem = Array.from({ length: TOTAL_LAMINAS }, (_, i) => i).sort(
    (a, b) =>
      Math.abs(b - (TOTAL_LAMINAS - 1) / 2) - Math.abs(a - (TOTAL_LAMINAS - 1) / 2),
  );

  for (const indice of ordem) {
    const tNorm = indice / (TOTAL_LAMINAS - 1);
    const k = tNorm - 0.5;
    const onda = prefersReducedMotion.value
      ? 0
      : Math.sin(tempoSegundos * 0.92 + indice * 0.44) * 0.045;
    const angulo = -Math.PI / 2 + k * 2.38 * abertura + onda + fanPointerSmooth * 0.28;
    const len = comprimentoBase * (0.8 + 0.2 * Math.cos(k * 2.9));
    const wid = len * 0.165;

    const [r, g, b] = interpolarCor(tNorm);
    const brilho = prefersReducedMotion.value
      ? 0.7
      : 0.52 + 0.48 * Math.sin(tempoSegundos * 0.85 + indice * 0.55);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angulo);

    const grad = ctx.createLinearGradient(0, -wid, 0, wid);
    if (props.isDark) {
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.04)`);
      grad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${(0.24 + brilho * 0.34).toFixed(3)})`);
      grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, ${(0.12 + brilho * 0.14).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(18, 19, 19, 0.05)');
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.26 + brilho * 0.22).toFixed(3)})`;
    } else {
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.05)`);
      grad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${(0.22 + brilho * 0.32).toFixed(3)})`);
      grad.addColorStop(0.64, `rgba(${r}, ${g}, ${b}, ${(0.09 + brilho * 0.11).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.24 + brilho * 0.2).toFixed(3)})`;
    }

    ctx.fillStyle = grad;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.35, -wid * 1.1, len * 0.8, -wid * 0.88, len, -wid * 0.04);
    ctx.bezierCurveTo(len * 0.82, wid * 0.56, len * 0.4, wid * 0.72, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function ajustarCanvasLeque(): void {
  const canvas = fanCanvasRef.value;
  if (!canvas) {
    return;
  }
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fanWidth = rect.width;
  fanHeight = rect.height;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  fanCtx = canvas.getContext('2d');
  if (fanCtx) {
    fanCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  desenharLeque(0);
}

function pararFanLoop(): void {
  if (fanRafId !== null) {
    window.cancelAnimationFrame(fanRafId);
    fanRafId = null;
  }
}

function tickFan(agora: number): void {
  if (!secaoVisivel.value || prefersReducedMotion.value || document.hidden) {
    fanRafId = null;
    return;
  }
  const tempo = (agora - fanStartTime) / 1000;
  fanPointerSmooth += (fanPointerTarget - fanPointerSmooth) * 0.08;
  desenharLeque(tempo);
  fanRafId = window.requestAnimationFrame(tickFan);
}

function iniciarFanLoop(): void {
  if (fanRafId !== null || prefersReducedMotion.value || !secaoVisivel.value) {
    return;
  }
  if (!fanStartTime) {
    fanStartTime = performance.now();
  }
  fanRafId = window.requestAnimationFrame(tickFan);
}

function onFanPointerMove(event: PointerEvent): void {
  const card = fanCardRef.value;
  if (!card) {
    return;
  }
  const rect = card.getBoundingClientRect();
  if (rect.width <= 0) {
    return;
  }
  fanPointerTarget = clamp((event.clientX - rect.left) / rect.width, 0, 1) - 0.5;
  if (prefersReducedMotion.value) {
    fanPointerSmooth = fanPointerTarget * 0.5;
    desenharLeque(0);
  }
}

function onFanPointerLeave(): void {
  fanPointerTarget = 0;
  if (prefersReducedMotion.value) {
    fanPointerSmooth = 0;
    desenharLeque(0);
  }
}

function onVisibilityChange(): void {
  if (document.hidden) {
    pararFanLoop();
    limparTimersLogin();
    pararTimerTiles();
  } else if (secaoVisivel.value && !prefersReducedMotion.value) {
    iniciarFanLoop();
    iniciarCicloLogin();
    iniciarTimerTiles();
  }
}

function onMotionChange(event: MediaQueryListEvent): void {
  prefersReducedMotion.value = event.matches;
  if (event.matches) {
    pararFanLoop();
    limparTimersLogin();
    pararTimerTiles();
    secaoRevelada.value = true;
    estagioLogin.value = 'codigo';
    emailDigitado.value = EMAIL_DEMO;
    desenharLeque(0);
  } else if (secaoVisivel.value && !document.hidden) {
    iniciarCicloLogin();
    iniciarTimerTiles();
    iniciarFanLoop();
  }
}

watch(
  () => props.isDark,
  () => {
    desenharLeque(0);
  },
);

onMounted(() => {
  if (typeof window === 'undefined') {
    return;
  }

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  prefersReducedMotion.value = motionQuery.matches;
  motionQuery.addEventListener('change', onMotionChange);
  document.addEventListener('visibilitychange', onVisibilityChange);

  ajustarCanvasLeque();
  if (fanCanvasRef.value) {
    fanResizeObserver = new ResizeObserver(() => ajustarCanvasLeque());
    fanResizeObserver.observe(fanCanvasRef.value);
  }

  if (prefersReducedMotion.value) {
    secaoRevelada.value = true;
    estagioLogin.value = 'codigo';
    emailDigitado.value = EMAIL_DEMO;
    desenharLeque(0);
  }

  if (secaoRef.value) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        const entrada = entries[0];
        if (entrada && entrada.isIntersecting) {
          secaoRevelada.value = true;
          revealObserver?.disconnect();
          revealObserver = null;
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
    );
    revealObserver.observe(secaoRef.value);

    secaoObserver = new IntersectionObserver(
      (entries) => {
        const entrada = entries[0];
        const visivel = Boolean(entrada?.isIntersecting);
        secaoVisivel.value = visivel;

        if (visivel) {
          if (!prefersReducedMotion.value && !document.hidden) {
            iniciarCicloLogin();
            iniciarTimerTiles();
            iniciarFanLoop();
          } else {
            desenharLeque(0);
          }
        } else {
          limparTimersLogin();
          pararTimerTiles();
          pararFanLoop();
        }
      },
      { threshold: 0.08 },
    );
    secaoObserver.observe(secaoRef.value);
  }
});

onUnmounted(() => {
  limparTimersLogin();
  pararFanLoop();
  pararTimerTiles();
  fanCtx = null;
  secaoObserver?.disconnect();
  secaoObserver = null;
  revealObserver?.disconnect();
  revealObserver = null;
  fanResizeObserver?.disconnect();
  fanResizeObserver = null;
  motionQuery?.removeEventListener('change', onMotionChange);
  document.removeEventListener('visibilitychange', onVisibilityChange);
});
</script>

<style scoped lang="scss">
.fm-bento {
  --fm-b-bg: var(--bg-primary, #f7f7f7);
  --fm-b-card: var(--bg-card, #ffffff);
  --fm-b-surface: #f4f6fa;
  --fm-b-ink: #14161a;
  --fm-b-muted: #565d68;
  --fm-b-dim: #5f6672;
  --fm-b-border: rgba(15, 23, 42, 0.085);
  --fm-b-border-hover: rgba(29, 22, 156, 0.28);
  --fm-b-accent: #1d169c;
  --fm-b-accent-soft: rgba(29, 22, 156, 0.09);
  --fm-b-row-hover: rgba(15, 23, 42, 0.04);
  --fm-b-tile-bg: linear-gradient(160deg, #ffffff 0%, #eaedf4 100%);
  --fm-b-tile-shadow: 0 8px 14px -8px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  --fm-b-card-shadow: 0 1px 2px rgba(15, 23, 42, 0.03), 0 10px 26px -18px rgba(15, 23, 42, 0.12);
  --fm-b-win-bg: #ffffff;
  --fm-b-win-bar: #f8fafc;
  --fm-b-progress-track: rgba(15, 23, 42, 0.08);
  --fm-b-fan-chip-bg: rgba(255, 255, 255, 0.78);

  position: relative;
  width: 100%;
  background-color: var(--fm-b-bg);
  color: var(--fm-b-ink);
  padding: clamp(56px, 8vw, 112px) clamp(16px, 4vw, 48px) clamp(76px, 9vw, 128px);
  overflow-x: clip;
  scroll-margin-top: 72px;
  transition:
    background-color 0.3s ease,
    color 0.3s ease;
}

.fm-bento--dark {
  --fm-b-bg: var(--bg-primary, #121313);
  --fm-b-card: var(--bg-card, #1e2021);
  --fm-b-surface: #151718;
  --fm-b-ink: #f3f4f6;
  --fm-b-muted: #a6adb8;
  --fm-b-dim: #949ca9;
  --fm-b-border: rgba(255, 255, 255, 0.08);
  --fm-b-border-hover: rgba(124, 140, 255, 0.38);
  --fm-b-accent: #7c8cff;
  --fm-b-accent-soft: rgba(124, 140, 255, 0.14);
  --fm-b-row-hover: rgba(255, 255, 255, 0.05);
  --fm-b-tile-bg: linear-gradient(160deg, #272a2e 0%, #16181a 100%);
  --fm-b-tile-shadow: 0 10px 18px -8px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.07);
  --fm-b-card-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
  --fm-b-win-bg: #161819;
  --fm-b-win-bar: #1b1d1f;
  --fm-b-progress-track: rgba(255, 255, 255, 0.1);
  --fm-b-fan-chip-bg: rgba(24, 26, 28, 0.72);
}

.fm-bento__container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.fm-bento__header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: clamp(40px, 5vw, 64px);
}

.fm-bento__title {
  margin: 0;
  max-width: 18ch;
  font-size: clamp(1.85rem, 3.6vw, 3.1rem);
  font-weight: 500;
  line-height: 1.08;
  letter-spacing: -0.036em;
  color: var(--fm-b-ink);
  text-wrap: balance;
}

.fm-bento__subtitle {
  margin: 16px 0 0;
  max-width: 58ch;
  font-size: clamp(0.95rem, 1.1vw, 1.05rem);
  line-height: 1.58;
  color: var(--fm-b-muted);
  text-wrap: pretty;
}

.fm-bento__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px;
}

.fm-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border-radius: 18px;
  border: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-card);
  box-shadow: var(--fm-b-card-shadow);
  opacity: 0;
  transform: translateY(22px);
  transition:
    opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1) var(--card-delay, 0ms),
    transform 0.65s cubic-bezier(0.22, 1, 0.36, 1) var(--card-delay, 0ms),
    border-color 0.25s ease;
}

.fm-bento__grid.is-visible .fm-card {
  opacity: 1;
  transform: translateY(0);
}

.fm-bento__grid.is-visible .fm-card:hover {
  border-color: var(--fm-b-border-hover);
  transition-delay: 0ms;
}

.fm-card--span-2 {
  grid-column: span 2;
  min-height: 368px;
}

.fm-card--span-3 {
  grid-column: span 3;
  min-height: 396px;
}

.fm-card__stage {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

.fm-card__footer {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 22px 22px;
  border-top: 1px solid var(--fm-b-border);
}

.fm-card__num {
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: var(--fm-b-dim);
}

.fm-card__title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.02em;
  color: var(--fm-b-ink);
}

/* ===== Card 01: Login sem senha ===== */
.fm-auth-stage {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  padding: 20px 22px 16px;
}

.fm-auth-envelope {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 16px;
  border-radius: 14px;
  background-color: var(--fm-b-surface);
  border: 1px solid var(--fm-b-border);
  min-height: 178px;
}

.fm-auth-brand {
  display: flex;
  align-items: center;
  gap: 9px;
}

.fm-auth-monogram {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background-color: #1d169c;
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  flex-shrink: 0;
}

.fm-auth-brand-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--fm-b-ink);
  letter-spacing: -0.015em;
}

.fm-auth-pill {
  margin-left: auto;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--fm-b-accent);
  background-color: var(--fm-b-accent-soft);
}

.fm-auth-body {
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1 1 auto;
}

.fm-auth-step {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fm-auth-step--done {
  align-items: flex-start;
}

.fm-auth-label {
  font-size: 0.75rem;
  color: var(--fm-b-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-auth-input {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-card);
  color: var(--fm-b-ink);
  font-size: 0.84rem;
  font-weight: 500;
  overflow: hidden;
}

.fm-auth-input-icon {
  color: var(--fm-b-dim);
  flex-shrink: 0;
}

.fm-auth-typed {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-auth-caret {
  width: 1.5px;
  height: 15px;
  background-color: var(--fm-b-accent);
  flex-shrink: 0;
  animation: fm-blink 1s steps(1) infinite;
}

.fm-auth-code {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid rgba(29, 22, 156, 0.24);
  background-color: var(--fm-b-card);
  color: var(--fm-b-accent);
  font-size: 1.38rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  font-variant-numeric: tabular-nums;
}

.fm-bento--dark .fm-auth-code {
  border-color: rgba(124, 140, 255, 0.35);
}

.fm-auth-verified {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: 999px;
  background-color: rgba(33, 186, 69, 0.14);
  border: 1px solid rgba(33, 186, 69, 0.34);
  color: #15803d;
  font-size: 0.875rem;
  font-weight: 600;
}

.fm-bento--dark .fm-auth-verified {
  background-color: rgba(34, 197, 94, 0.16);
  border-color: rgba(74, 222, 128, 0.4);
  color: #86efac;
}

.fm-auth-hint {
  font-size: 0.72rem;
  line-height: 1.4;
  color: var(--fm-b-dim);
}

.fm-sim-btn {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-surface);
  color: var(--fm-b-ink);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    transform 0.2s ease;
}

.fm-sim-btn:hover {
  border-color: var(--fm-b-border-hover);
  background-color: var(--fm-b-accent-soft);
}

.fm-sim-btn:focus-visible {
  outline: 2px solid var(--fm-b-accent);
  outline-offset: 2px;
}

.fm-sim-btn:active {
  transform: scale(0.97);
}

/* ===== Card 02: Lembretes isométricos ===== */
.fm-tiles-stage {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  padding: 14px 18px 16px;
  min-height: 264px;
}

.fm-tiles-channel {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-surface);
  color: var(--fm-b-accent);
  font-size: 0.7rem;
  font-weight: 600;
  line-height: 1.2;
}

.fm-tiles-viewport {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1 1 auto;
  min-height: 176px;
  overflow: hidden;
}

.fm-tiles-grid {
  display: grid;
  grid-template-columns: repeat(4, 44px);
  gap: 9px;
  transform: perspective(900px) rotateX(40deg) rotateZ(-24deg);
  transform-style: preserve-3d;
}

.fm-tile {
  position: relative;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid var(--fm-b-border);
  background: var(--fm-b-tile-bg);
  box-shadow: var(--fm-b-tile-shadow);
  color: var(--fm-b-dim);
  font-size: 0.68rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  cursor: default;
  transition:
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.3s ease,
    opacity 0.3s ease;
}

.fm-tile--idle {
  opacity: 0.56;
}

.fm-tile--aviso,
.fm-tile--hoje,
.fm-tile--pago {
  cursor: pointer;
  opacity: 1;
  color: #ffffff;
}

.fm-tile--aviso {
  background: #0f766e;
  border-color: #115e59;
}

.fm-tile--hoje {
  background: #c10015;
  border-color: #9e0011;
}

.fm-tile--pago {
  background: #15803d;
  border-color: #166534;
}

.fm-tile.is-active {
  transform: translateZ(14px) scale(1.1);
  box-shadow:
    0 14px 20px -8px rgba(15, 23, 42, 0.35),
    0 0 0 2px rgba(255, 255, 255, 0.85);
}

.fm-tile:focus-visible {
  outline: 2px solid var(--fm-b-accent);
  outline-offset: 2px;
}

.fm-tile-legend {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 9px 12px;
  border-radius: 12px;
  border: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-surface);
  font-size: 0.78rem;
  line-height: 1.25;
}

.fm-tile-legend__dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.fm-tile-legend__dot--aviso {
  background-color: #26a69a;
}

.fm-tile-legend__dot--hoje {
  background-color: #c10015;
}

.fm-tile-legend__dot--pago {
  background-color: #21ba45;
}

.fm-tile-legend__text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--fm-b-ink);
}

.fm-tile-legend__badge {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
}

.fm-tile-legend__badge--aviso {
  background-color: rgba(38, 166, 154, 0.14);
  color: #167a70;
}

.fm-tile-legend__badge--hoje {
  background-color: rgba(193, 0, 21, 0.12);
  color: #a80012;
}

.fm-tile-legend__badge--pago {
  background-color: rgba(33, 186, 69, 0.14);
  color: #15803d;
}

.fm-bento--dark .fm-tile-legend__badge--aviso {
  color: #5eead4;
}

.fm-bento--dark .fm-tile-legend__badge--hoje {
  color: #fca5a5;
}

.fm-bento--dark .fm-tile-legend__badge--pago {
  color: #86efac;
}

/* ===== Card 03: Modo Compartilhado com permissões ===== */
.fm-shared-stage {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px 0 16px;
  min-height: 264px;
}

.fm-shared-list {
  display: flex;
  flex-direction: column;
}

.fm-shared-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  padding: 0 22px;
  border: 0;
  border-top: 1px solid var(--fm-b-border);
  background: transparent;
  color: var(--fm-b-muted);
  font-size: 0.82rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: color 0.25s ease;
}

.fm-shared-row:last-child {
  border-bottom: 1px solid var(--fm-b-border);
}

.fm-shared-row::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--fm-b-accent-soft) 0%, transparent 90%);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.fm-shared-row:hover,
.fm-shared-row.is-active {
  color: var(--fm-b-ink);
}

.fm-shared-row.is-active::before {
  opacity: 1;
}

.fm-shared-row:focus-visible {
  outline: 2px solid var(--fm-b-accent);
  outline-offset: -2px;
}

.fm-shared-row__icon,
.fm-shared-row__label,
.fm-shared-row__perm {
  position: relative;
  z-index: 1;
}

.fm-shared-row__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fm-shared-row__perm {
  margin-left: auto;
  font-size: 0.69rem;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
}

.fm-shared-row__perm--proprietario {
  color: var(--fm-b-dim);
}

.fm-shared-row__perm--edicao {
  color: #4f46e5;
}

.fm-shared-row__perm--leitura {
  color: #b45309;
}

.fm-bento--dark .fm-shared-row__perm--edicao {
  color: #a5b4fc;
}

.fm-bento--dark .fm-shared-row__perm--leitura {
  color: #fcd34d;
}

.fm-dock-preview-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 16px 0;
  min-height: 54px;
}

.fm-mini-dock {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  padding: 5px 5px 5px 7px;
  border-radius: 9999px;
  background-color: #18181b;
  color: #f9fafb;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 10px 24px -10px rgba(15, 23, 42, 0.42);
  font-size: 0.72rem;
  line-height: 1.1;
}

.fm-mini-dock__avatar {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  font-size: 0.65rem;
  font-weight: 700;
  flex-shrink: 0;
}

.fm-mini-dock__dot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  box-shadow: 0 0 0 2px #18181b;
}

.fm-mini-dock__dot--edicao {
  background-color: #818cf8;
}

.fm-mini-dock__dot--leitura {
  background-color: #f59e0b;
}

.fm-mini-dock__name {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-mini-dock__badge {
  padding: 3px 7px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.1);
  font-size: 0.66rem;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
}

.fm-mini-dock__badge--edicao {
  color: #c7d2fe;
}

.fm-mini-dock__badge--leitura {
  color: #fcd34d;
}

.fm-mini-dock__back {
  border: 0;
  border-radius: 9999px;
  padding: 5px 10px;
  background: #ffffff;
  color: #18181b;
  font-size: 0.69rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.18s ease;
}

.fm-mini-dock__back:hover {
  opacity: 0.88;
}

.fm-mini-dock__back:focus-visible {
  outline: 2px solid #818cf8;
  outline-offset: 2px;
}

.fm-mini-dock-idle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px;
  border-radius: 9999px;
  border: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-surface);
  color: var(--fm-b-muted);
  font-size: 0.74rem;
  font-weight: 500;
}

.fm-mini-dock-idle__dot {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background-color: #21ba45;
  flex-shrink: 0;
}

/* ===== Card 04: Despesas agrupadas e status pago (espelho da modal real) ===== */
.fm-expenses-stage {
  display: flex;
  padding: 20px 22px 0;
}

.fm-mini-modal {
  display: flex;
  flex-direction: column;
  width: 100%;
  border-radius: 16px 16px 0 0;
  border: 1px solid var(--fm-b-border);
  border-bottom: 0;
  background-color: var(--fm-b-win-bg);
  overflow: hidden;
}

.fm-mini-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-win-bar);
}

.fm-mini-modal__head-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.fm-mini-modal__titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.fm-mini-modal__sub {
  font-size: 0.7rem;
  color: var(--fm-b-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-mini-modal__head-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.fm-mini-modal__close {
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  color: var(--fm-b-dim);
}

.fm-expenses-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px 16px;
}

.fm-group-head__icon {
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background-color: var(--fm-b-accent-soft);
  color: var(--fm-b-accent);
  flex-shrink: 0;
}

.fm-group-head__name {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--fm-b-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-group-head__total {
  font-size: 0.94rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--fm-b-ink);
  white-space: nowrap;
  flex-shrink: 0;
}

.fm-progress-meta {
  display: flex;
  align-items: center;
  gap: 10px;
}

.fm-progress-count {
  font-size: 0.74rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--fm-b-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.fm-progress-count strong {
  color: var(--fm-b-ink);
  font-weight: 700;
}

.fm-progress-track {
  flex: 1 1 auto;
  height: 6px;
  border-radius: 999px;
  background-color: var(--fm-b-progress-track);
  overflow: hidden;
}

.fm-progress-fill {
  width: 100%;
  height: 100%;
  border-radius: 999px;
  background-color: var(--despesa-paga-accent, #16a34a);
  transform-origin: left center;
  transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-progress-pct {
  font-size: 0.72rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--despesa-paga-valor, #15803d);
  min-width: 30px;
  text-align: right;
  flex-shrink: 0;
}

.fm-child-list {
  display: flex;
  flex-direction: column;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--fm-b-border);
}

.fm-child-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  padding: 8px 12px;
  border: 0;
  border-bottom: 1px solid var(--fm-b-border);
  text-align: left;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.fm-child-row:last-child {
  border-bottom: 0;
}

.fm-child-row.is-pending {
  background-color: var(--despesa-filha-bg, #f1f5f9);
}

.fm-child-row.is-pending:hover {
  background-color: var(--despesa-filha-bg-hover, #e2e8f0);
}

.fm-child-row.is-paid {
  background-color: var(--despesa-filha-paga-bg, rgba(22, 163, 74, 0.065));
  box-shadow: inset 3px 0 0 var(--despesa-paga-accent, #16a34a);
}

.fm-child-row.is-paid:hover {
  background-color: var(--despesa-filha-paga-bg-hover, rgba(22, 163, 74, 0.115));
}

.fm-child-row:focus-visible {
  outline: 2px solid var(--fm-b-accent);
  outline-offset: -2px;
}

.fm-child-row__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.fm-child-row__title-line {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.fm-child-row__name {
  display: block;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--fm-b-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-parcela-badge {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: 4px;
  background-color: #3f51b5;
  color: #ffffff;
  font-size: 0.62rem;
  font-weight: 700;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
}

.fm-child-row__cat {
  font-size: 0.68rem;
  color: var(--fm-b-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-child-row__right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.fm-child-row__value {
  font-size: 0.82rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--fm-b-ink);
  white-space: nowrap;
}

.fm-child-row.is-paid .fm-child-row__value {
  color: var(--despesa-paga-valor, #15803d);
}

.fm-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 0.69rem;
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
  border: 1px solid transparent;
}

.fm-status-badge--paid {
  background-color: var(--despesa-paga-badge-bg, #dcfce7);
  color: var(--despesa-paga-badge-text, #166534);
  border-color: var(--despesa-paga-badge-border, #86efac);
}

.fm-status-badge--pending {
  background-color: var(--despesa-pendente-badge-bg, #fef3c7);
  color: var(--despesa-pendente-badge-text, #92400e);
  border-color: var(--despesa-pendente-badge-border, #fcd34d);
}

.fm-expenses-note {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.4;
  color: var(--fm-b-dim);
}

/* ===== Card 05: Leque cinético ===== */
.fm-fan-stage {
  min-height: 296px;
}

.fm-fan-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.fm-fan-legend {
  position: absolute;
  top: 16px;
  left: 16px;
  right: 16px;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  pointer-events: none;
}

.fm-fan-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--fm-b-border);
  background-color: var(--fm-b-fan-chip-bg);
  color: var(--fm-b-muted);
  font-size: 0.69rem;
  font-weight: 500;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.fm-fan-chip i {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
}

/* ===== Transições ===== */
.fm-stage-swap-enter-active,
.fm-stage-swap-leave-active {
  transition:
    opacity 0.14s ease,
    transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-dock-swap-enter-active,
.fm-dock-swap-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.fm-stage-swap-enter-from,
.fm-dock-swap-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.fm-stage-swap-leave-to,
.fm-dock-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@keyframes fm-blink {
  50% {
    opacity: 0;
  }
}

/* ===== Responsivo ===== */
@media (max-width: 1080px) {
  .fm-bento__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .fm-card--span-2,
  .fm-card--span-3 {
    grid-column: span 1;
    min-height: 360px;
  }

  .fm-card--fan {
    grid-column: span 2;
    min-height: 340px;
  }
}

@media (max-width: 639px) {
  .fm-bento__header {
    align-items: flex-start;
    text-align: left;
  }

  .fm-bento__grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .fm-card--span-2,
  .fm-card--span-3,
  .fm-card--fan {
    grid-column: span 1;
    min-height: auto;
  }

  .fm-tiles-grid {
    grid-template-columns: repeat(4, 38px);
    gap: 7px;
  }

  .fm-tile {
    width: 38px;
    height: 38px;
  }

  .fm-expenses-stage {
    padding: 16px 14px 0;
  }

  .fm-child-row {
    flex-wrap: wrap;
    padding: 9px 10px;
  }

  .fm-child-row__right {
    gap: 6px;
  }

  .fm-tile-legend {
    flex-wrap: wrap;
    gap: 6px;
  }

  .fm-fan-stage {
    min-height: 256px;
  }

  .fm-sim-btn {
    min-height: 42px;
    padding: 8px 14px;
  }

  .fm-mini-modal__head {
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px;
  }

  .fm-mini-dock {
    width: 100%;
    flex-wrap: wrap;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 16px;
    justify-content: space-between;
  }

  .fm-mini-dock__back {
    min-height: 34px;
  }
}

@media (max-width: 359px) {
  .fm-tiles-grid {
    grid-template-columns: repeat(4, 36px);
    gap: 6px;
  }

  .fm-tile {
    width: 36px;
    height: 36px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fm-card {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }

  .fm-auth-caret {
    animation: none;
  }

  .fm-stage-swap-enter-active,
  .fm-stage-swap-leave-active,
  .fm-dock-swap-enter-active,
  .fm-dock-swap-leave-active,
  .fm-progress-fill,
  .fm-tile {
    transition: none !important;
  }
}
</style>
