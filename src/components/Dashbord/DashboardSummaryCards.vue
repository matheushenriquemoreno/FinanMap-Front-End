<template>
  <div class="row q-col-gutter-md justify-center">
    <div class="col-12 col-sm-6 col-md-4">
      <Demostrativo
        :valor="dados.rendimento"
        :sub-titulo="`Rendimento ${periodoFormatado}`"
        :meses-grafico="meses"
        :dados-grafico="dadosGrafico.rendimento"
        nome-valor-grafico="Rendimento"
        cor-grafico="#21ba45"
        :loading="loading"
      />
    </div>
    <div class="col-12 col-sm-6 col-md-4">
      <Demostrativo
        :valor="dados.despesa"
        :sub-titulo="`Despesas ${periodoFormatado}`"
        :meses-grafico="meses"
        :dados-grafico="dadosGrafico.despesa"
        nome-valor-grafico="Despesa"
        cor-grafico="#c10015"
        :loading="loading"
      />
    </div>
    <div class="col-12 col-sm-6 col-md-4">
      <Demostrativo
        :valor="dados.investimento"
        :sub-titulo="`Investimentos ${periodoFormatado}`"
        :meses-grafico="meses"
        :dados-grafico="dadosGrafico.investimento"
        nome-valor-grafico="Investimento"
        cor-grafico="#31ccec"
        :loading="loading"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useDashboardStore } from 'src/stores/dashboardStore';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import Demostrativo from 'src/components/Dashbord/DemostrativoPage.vue';

const store = useDashboardStore();
const compartilhamentoStore = useCompartilhamentoStore();

const loading = computed(() => store.resumoLoading);

const dados = computed(() => ({
  rendimento: store.resumo?.rendimento.total ?? 0,
  despesa: store.resumo?.despesa.total ?? 0,
  investimento: store.resumo?.investimento.total ?? 0,
}));

const dadosGrafico = computed(() => ({
  rendimento: store.resumo?.rendimento.tendencia ?? [],
  despesa: store.resumo?.despesa.tendencia ?? [],
  investimento: store.resumo?.investimento.tendencia ?? [],
}));

const periodoExibido = computed(() => store.resumoPeriodoExibido);

const periodoFormatado = computed(() => {
  const mesIni = String(periodoExibido.value.mesInicial).padStart(2, '0');
  const mesFim = String(periodoExibido.value.mesFinal).padStart(2, '0');
  return `${mesIni}/${periodoExibido.value.anoInicial} a ${mesFim}/${periodoExibido.value.anoFinal}`;
});

function gerarLabels(quantidadePontos: number): string[] {
  const { mesInicial, anoInicial, mesFinal, anoFinal } = periodoExibido.value;
  if (mesInicial === mesFinal && anoInicial === anoFinal) {
    return Array.from({ length: quantidadePontos }, (_, i) => `Semana ${i + 1}`);
  }
  const monthNames = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];
  const labels: string[] = [];
  const incluirAno = anoInicial !== anoFinal;

  let ano = anoInicial;
  let mes = mesInicial;

  while (ano < anoFinal || (ano === anoFinal && mes <= mesFinal)) {
    const nomeMes = monthNames[mes - 1]!;
    labels.push(incluirAno ? `${nomeMes}/${ano}` : nomeMes);
    mes++;
    if (mes > 12) {
      mes = 1;
      ano++;
    }
  }

  return labels.length > 0 ? labels : Array.from({ length: quantidadePontos }, (_, i) => `${i + 1}`);
}

const meses = computed(() => gerarLabels(dadosGrafico.value.rendimento.length));

watch(
  () => [
    store.dataInicial,
    store.dataFinal,
    compartilhamentoStore.contextoAtivo?.proprietarioId ?? '',
  ],
  () => {
    void store.carregarResumo();
  },
  { immediate: true },
);
</script>
