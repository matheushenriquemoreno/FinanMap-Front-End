import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import obterDashboardService from 'src/services/DashboardService';
import type { ResumoFinanceiroModel } from 'src/models/Dashboard';
import { contarMesesPeriodo } from 'src/helpers/DashboardResumoHelper.mjs';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';

export type ModoResumoDashboard = 'total' | 'media';

export interface PeriodoResumoDashboard {
  mesInicial: number;
  anoInicial: number;
  mesFinal: number;
  anoFinal: number;
}

function obterPeriodoAtual(): PeriodoResumoDashboard {
  const agora = new Date();
  return {
    mesInicial: agora.getMonth() + 1,
    anoInicial: agora.getFullYear(),
    mesFinal: agora.getMonth() + 1,
    anoFinal: agora.getFullYear(),
  };
}

export const useDashboardStore = defineStore('dashboard', () => {
  const inicial = obterPeriodoAtual();
  const mesInicial = ref<number>(inicial.mesInicial);
  const anoInicial = ref<number>(inicial.anoInicial);
  const mesFinal = ref<number>(inicial.mesFinal);
  const anoFinal = ref<number>(inicial.anoFinal);
  const isLoading = ref(false);

  // Estado compartilhado de visualização (Total | Média mensal) entre cards de resumo
  const modoResumo = ref<ModoResumoDashboard>('total');

  // Estado compartilhado e deduplicação de requisições para GET dashboard/resumo
  const service = obterDashboardService();
  const resumo = ref<ResumoFinanceiroModel | null>(null);
  const resumoLoading = ref(false);
  const resumoErro = ref(false);
  const resumoCarregouInicialmente = ref(false);
  const resumoPeriodoExibido = ref<PeriodoResumoDashboard>({ ...inicial });

  let chaveResumoCarregada = '';
  let chaveResumoEmVoo = '';
  let promessaResumoEmVoo: Promise<ResumoFinanceiroModel | null> | null = null;
  let sequenciaResumo = 0;

  const dataInicial = computed(() => `${anoInicial.value}-${String(mesInicial.value).padStart(2, '0')}`);
  const dataFinal = computed(() => `${anoFinal.value}-${String(mesFinal.value).padStart(2, '0')}`);
  const quantidadeMeses = computed(() =>
    contarMesesPeriodo(mesInicial.value, anoInicial.value, mesFinal.value, anoFinal.value),
  );

  function obterChaveResumoAtual(): string {
    const compartilhamentoStore = useCompartilhamentoStore();
    const proprietarioId = compartilhamentoStore.contextoAtivo?.proprietarioId ?? '';
    return `${proprietarioId}|${dataInicial.value}|${dataFinal.value}`;
  }

  function setFiltros(
    novoMesInicial: number,
    novoAnoInicial: number,
    novoMesFinal: number,
    novoAnoFinal: number,
  ) {
    mesInicial.value = novoMesInicial;
    anoInicial.value = novoAnoInicial;
    mesFinal.value = novoMesFinal;
    anoFinal.value = novoAnoFinal;

    if (contarMesesPeriodo(novoMesInicial, novoAnoInicial, novoMesFinal, novoAnoFinal) <= 1) {
      modoResumo.value = 'total';
    }
  }

  function setModoResumo(novoModo: ModoResumoDashboard) {
    if (quantidadeMeses.value <= 1) {
      modoResumo.value = 'total';
      return;
    }
    modoResumo.value = novoModo === 'media' ? 'media' : 'total';
  }

  /**
   * Busca GET dashboard/resumo de forma centralizada e deduplicada por contexto + período.
   * Chamadas concorrentes para a mesma chave compartilham a mesma Promise em andamento.
   */
  function carregarResumo(forcar = false): Promise<ResumoFinanceiroModel | null> {
    const chave = obterChaveResumoAtual();

    if (!forcar && promessaResumoEmVoo && chaveResumoEmVoo === chave) {
      return promessaResumoEmVoo;
    }

    if (!forcar && resumo.value !== null && chaveResumoCarregada === chave) {
      return Promise.resolve(resumo.value);
    }

    const requisicaoAtual = ++sequenciaResumo;
    const periodoSolicitado: PeriodoResumoDashboard = {
      mesInicial: mesInicial.value,
      anoInicial: anoInicial.value,
      mesFinal: mesFinal.value,
      anoFinal: anoFinal.value,
    };

    resumoLoading.value = true;
    resumoErro.value = false;
    chaveResumoEmVoo = chave;

    const promessa = service
      .obterResumo(dataInicial.value, dataFinal.value)
      .then((dados) => {
        if (requisicaoAtual !== sequenciaResumo) {
          return resumo.value;
        }
        resumo.value = dados;
        resumoPeriodoExibido.value = periodoSolicitado;
        chaveResumoCarregada = chave;
        return dados;
      })
      .catch(() => {
        // Erro já tratado pelo handleErrorAxios no service
        if (requisicaoAtual === sequenciaResumo) {
          resumoErro.value = true;
          chaveResumoCarregada = '';
        }
        return null;
      })
      .finally(() => {
        if (requisicaoAtual === sequenciaResumo) {
          resumoLoading.value = false;
          resumoCarregouInicialmente.value = true;
          chaveResumoEmVoo = '';
          promessaResumoEmVoo = null;
        }
      });

    promessaResumoEmVoo = promessa;
    return promessa;
  }

  function reset() {
    const atual = obterPeriodoAtual();
    mesInicial.value = atual.mesInicial;
    anoInicial.value = atual.anoInicial;
    mesFinal.value = atual.mesFinal;
    anoFinal.value = atual.anoFinal;
    isLoading.value = false;
    modoResumo.value = 'total';

    sequenciaResumo += 1;
    resumo.value = null;
    resumoLoading.value = false;
    resumoErro.value = false;
    resumoCarregouInicialmente.value = false;
    resumoPeriodoExibido.value = { ...atual };
    chaveResumoCarregada = '';
    chaveResumoEmVoo = '';
    promessaResumoEmVoo = null;
  }

  return {
    mesInicial,
    anoInicial,
    mesFinal,
    anoFinal,
    dataInicial,
    dataFinal,
    quantidadeMeses,
    isLoading,
    modoResumo,
    resumo,
    resumoLoading,
    resumoErro,
    resumoCarregouInicialmente,
    resumoPeriodoExibido,
    setFiltros,
    setModoResumo,
    carregarResumo,
    reset,
  };
});
