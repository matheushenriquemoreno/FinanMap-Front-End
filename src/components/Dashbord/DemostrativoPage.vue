<template>
  <div
    class="box"
    :class="$q.dark.isActive ? 'box--dark' : 'box--light'"
  >
    <div v-if="loading" class="flex flex-center full-height">
      <q-spinner color="primary" size="2em" />
    </div>
    <div v-else class="box__content q-pa-xs">
      <apexchart
        :key="chartKey"
        :options="configuracoesGrafico"
        :series="valoresGrafico"
        height="100%"
      />
    </div>
  </div>
</template>

<script lang="ts">
let contadorSparklines = 0;

function gerarIdSparkline() {
  contadorSparklines += 1;
  return `demostrativo-sparkline-${contadorSparklines}`;
}
</script>

<script setup lang="ts">
import type { ApexOptions } from 'apexcharts';
import { computed, type PropType } from 'vue';
import { useQuasar } from 'quasar';
import { criarFormatadoresSegurosApexCharts } from 'src/helpers/SanitizeUtils';

const { tooltipXFormatter, tooltipYTitleFormatter } = criarFormatadoresSegurosApexCharts();

const $q = useQuasar();

// Cada card precisa de um chart.id exclusivo e não deve compartilhar group no ApexCharts 4
// (updateOptions em grupo sobrescreve opções/títulos entre os cards ao alternar tema).
const chartId = gerarIdSparkline();
const chartKey = computed(() => `${chartId}-${$q.dark.isActive ? 'dark' : 'light'}`);

// Definindo props
const props = defineProps({
  valor: {
    type: Number,
    required: true,
  },
  subTitulo: {
    type: String,
    required: true,
  },
  dadosGrafico: {
    type: Object as PropType<number[]>,
    required: true,
  },
  nomeValorGrafico: {
    type: String,
    required: true,
  },
  corGrafico: {
    type: String,
    default: '#1d169c', // Cor primaria do projeto
  },
  mesesGrafico: {
    type: Object as PropType<string[]>,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  }
});

const formatarValor = (valor: number) => {
  return valor.toLocaleString('pt-br', {
    style: 'currency',
    currency: 'BRL',
  });
};

const configuracoesGrafico = computed<ApexOptions>(() => ({
  chart: {
    id: chartId,
    type: 'area',
    height: 160,
    sparkline: { enabled: true },
    foreColor: $q.dark.isActive ? '#fff' : '#333',
    background: 'transparent',
    animations: {
      enabled: true,
      easing: 'easeinout',
      speed: 900,
      animateGradually: { enabled: true, delay: 100 },
      dynamicAnimation: { enabled: true, speed: 500 },
    },
  },
  stroke: {
    curve: 'smooth',
    width: 2.5,
  },
  fill: {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: $q.dark.isActive ? 0.45 : 0.35,
      opacityTo: 0.02,
      stops: [0, 90, 100],
    },
  },
  markers: {
    size: 0,
    hover: { size: 5 },
  },
  labels: props.mesesGrafico,
  yaxis: {
    show: false,
    labels: {
      show: false,
      formatter: (val) => formatarValor(val),
    },
    min: 0,
  },
  xaxis: {
    type: 'category',
    categories: props.mesesGrafico,
    labels: { show: false },
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  colors: [props.corGrafico],
  title: {
    text: formatarValor(props.valor),
    offsetX: 30,
    style: {
      fontSize: '22px',
      fontWeight: '800',
      color: $q.dark.isActive ? '#fff' : '#1a1a1a',
    },
  },
  subtitle: {
    text: props.subTitulo,
    offsetX: 30,
    style: {
      fontSize: '13px',
      color: $q.dark.isActive ? '#bbb' : '#777',
    },
  },
  tooltip: {
    theme: $q.dark.isActive ? 'dark' : 'light',
    x: {
      show: true,
      formatter: (val: number, opts?: { dataPointIndex?: number }) => {
        const idx = opts?.dataPointIndex;
        const label =
          typeof idx === 'number' && idx >= 0 && idx < props.mesesGrafico.length
            ? props.mesesGrafico[idx]
            : typeof val === 'number' &&
                Number.isInteger(val) &&
                val >= 1 &&
                val <= props.mesesGrafico.length
              ? props.mesesGrafico[val - 1]
              : val;
        return tooltipXFormatter(label ?? '');
      },
    },
    y: {
      title: { formatter: tooltipYTitleFormatter },
      formatter: (val) => formatarValor(val),
    },
  },
}));

const valoresGrafico = computed(() => [
  {
    name: props.nomeValorGrafico,
    data: props.dadosGrafico,
  },
]);
</script>

<style scoped>
.box {
  height: 190px;
  border-radius: 16px;
  overflow: hidden;
  cursor: default;
  transition: box-shadow 0.25s ease, transform 0.25s ease;
  position: relative;
}

.box:hover {
  transform: translateY(-2px);
}

.box--light {
  background: #fff;
  box-shadow:
    0 4px 20px rgba(0, 0, 0, 0.08),
    0 1px 3px rgba(0, 0, 0, 0.05);
}

.box--dark {
  background: #1e2021;
  box-shadow:
    0 4px 24px rgba(0, 0, 0, 0.4),
    0 1px 3px rgba(0, 0, 0, 0.3);
}

.box__content {
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}

.box__trend-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 3px;
}

.box__trend-badge--up {
  background: rgba(33, 186, 69, 0.15);
  color: #21ba45;
}

.box__trend-badge--down {
  background: rgba(193, 0, 21, 0.12);
  color: #c10015;
}

.full-height {
  height: 100%;
}
</style>
