<template>
  <div class="periodo-wrapper">
    <div class="periodo-pill" role="group" aria-label="Seletor de período">
      <q-btn
        flat
        round
        dense
        size="sm"
        icon="chevron_left"
        class="periodo-pill__nav"
        aria-label="Mês anterior"
        @click="voltarMesAnterior"
      />

      <q-btn
        flat
        no-caps
        dense
        class="periodo-pill__trigger"
        @click="showSelector = !showSelector"
        :loading="loading"
      >
        <div class="periodo-pill__content">
          <q-icon
            :color="mesAnoSelecionadoEhAtual ? 'primary' : undefined"
            name="calendar_month"
            size="18px"
            class="periodo-pill__icon"
          />
          <span class="periodo-pill__texto">{{ mesAtualNome }} {{ selectedYear }}</span>
        </div>
      </q-btn>

      <q-btn
        flat
        round
        dense
        size="sm"
        icon="chevron_right"
        class="periodo-pill__nav"
        aria-label="Próximo mês"
        @click="passarParaProximoMes"
      />
    </div>

    <!-- Dialog de seleção de meses e anos -->
    <q-dialog v-model="showSelector">
      <q-card class="period-selector-card">
        <q-card-section class="q-pb-sm">
          <div class="row items-center justify-between">
            <div class="text-h6 text-weight-medium period-selector-card__title">
              Selecionar Período
            </div>
            <q-btn
              flat
              round
              dense
              icon="event_available"
              color="primary"
              @click="selecionarDataAtual"
            >
              <q-tooltip>Voltar para data atual</q-tooltip>
            </q-btn>
          </div>
        </q-card-section>

        <q-card-section class="q-pt-none">
          <!-- Seletor de Ano -->
          <div class="q-mb-lg">
            <div class="text-subtitle2 q-mb-md period-selector-card__label">Ano</div>
            <div class="year-selector">
              <q-btn
                flat
                round
                dense
                icon="chevron_left"
                @click="voltarAnoAnterior"
                class="year-nav-btn"
              />

              <div class="years-container">
                <div
                  v-for="year in visibleYears"
                  :key="year"
                  :class="['year-item', { 'year-selected': selectedYear === year }]"
                  @click="selectedYear = year"
                >
                  {{ year }}
                </div>
              </div>

              <q-btn
                flat
                round
                dense
                icon="chevron_right"
                @click="passarParaProximoAno"
                class="year-nav-btn"
              />
            </div>
          </div>

          <!-- Seletor de Mês -->
          <div>
            <div class="text-subtitle2 q-mb-md period-selector-card__label">Mês</div>
            <div class="months-grid">
              <div
                v-for="month in months"
                :key="month.mes"
                :class="['month-item', { 'month-selected': selectedMonth === month.mes }]"
                @click="selectedMonth = month.mes"
              >
                {{ month.name.substring(0, 3) }}
              </div>
            </div>
          </div>
        </q-card-section>

        <q-card-actions class="q-px-md q-pb-md" align="right">
          <q-btn
            unelevated
            no-caps
            label="Aplicar"
            color="primary"
            class="apply-btn"
            @click="aplicarSelecao"
            v-close-popup
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';

const props = defineProps({
  mes: {
    type: Number,
    required: false,
  },
  ano: {
    type: Number,
    required: false,
  },
  loading: {
    type: Boolean,
    required: false,
    default: false,
  },
});

const currentDate = new Date();
const selectedMonth = ref(props.mes || currentDate.getMonth() + 1);
const selectedYear = ref(props.ano || currentDate.getFullYear());

const showSelector = ref(false);
const baseYear = ref(selectedYear.value);

const visibleYears = computed(() => {
  return Array.from({ length: 5 }, (_, i) => baseYear.value - 2 + i);
});

const months = [
  { name: 'Janeiro', mes: 1 },
  { name: 'Fevereiro', mes: 2 },
  { name: 'Março', mes: 3 },
  { name: 'Abril', mes: 4 },
  { name: 'Maio', mes: 5 },
  { name: 'Junho', mes: 6 },
  { name: 'Julho', mes: 7 },
  { name: 'Agosto', mes: 8 },
  { name: 'Setembro', mes: 9 },
  { name: 'Outubro', mes: 10 },
  { name: 'Novembro', mes: 11 },
  { name: 'Dezembro', mes: 12 },
];

const mesAtualNome = computed(() => {
  return months.find((x) => x.mes === selectedMonth.value)?.name;
});

const emit = defineEmits(['update:period']);

watch([selectedMonth, selectedYear], ([month, year]) => {
  if (showSelector.value === false) emit('update:period', { mes: month, ano: year });
});

watch([showSelector], ([value]) => {
  if (value === false && (selectedMonth.value != props.mes || selectedYear.value != props.ano)) {
    selectedMonth.value = props.mes!;
    selectedYear.value = props.ano!;
  }
  if (value === true) {
    baseYear.value = selectedYear.value;
  }
});

const voltarMesAnterior = () => {
  if (selectedMonth.value === 1) {
    selectedMonth.value = 12;
    selectedYear.value--;
  } else {
    selectedMonth.value--;
  }
};

const passarParaProximoMes = () => {
  if (selectedMonth.value === 12) {
    selectedMonth.value = 1;
    selectedYear.value++;
  } else {
    selectedMonth.value++;
  }
};

const voltarAnoAnterior = () => {
  baseYear.value--;
};

const passarParaProximoAno = () => {
  baseYear.value++;
};

const selecionarDataAtual = () => {
  selectedMonth.value = currentDate.getMonth() + 1;
  selectedYear.value = currentDate.getFullYear();
  baseYear.value = currentDate.getFullYear();
  aplicarSelecao();
};

const mesAnoSelecionadoEhAtual = computed(() => {
  return (
    selectedMonth.value === currentDate.getMonth() + 1 &&
    selectedYear.value === currentDate.getFullYear()
  );
});

const aplicarSelecao = () => {
  emit('update:period', { mes: selectedMonth.value, ano: selectedYear.value });
  showSelector.value = false;
};
</script>

<style scoped>
.periodo-wrapper {
  display: inline-flex;
  align-items: center;
}

.periodo-pill {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 12px;
  background-color: var(--fm-surface-elevated);
  border: 1px solid var(--fm-border-subtle);
  box-shadow: var(--fm-shadow-xs);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.periodo-pill__nav {
  color: var(--text-secondary);
}

.periodo-pill__nav:hover {
  color: var(--text-primary);
  background-color: var(--fm-surface-muted);
}

.periodo-pill__trigger {
  min-width: 170px;
  border-radius: 8px;
  padding: 4px 12px;
  color: var(--text-primary);
}

.periodo-pill__content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.periodo-pill__icon {
  color: var(--text-secondary);
}

.periodo-pill__texto {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ===== CARD STYLES (DIALOG) ===== */
.period-selector-card {
  min-width: 350px;
  max-width: 540px;
  border-radius: 18px;
  background-color: var(--bg-card);
  border: 1px solid var(--fm-border-subtle);
}

.period-selector-card__title {
  color: var(--text-primary);
}

.period-selector-card__label {
  color: var(--text-secondary);
}

/* ===== YEAR SELECTOR ===== */
.year-selector {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.year-nav-btn {
  color: var(--text-secondary);
}

.years-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex: 1;
}

.year-item {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 54px;
  height: 44px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.year-item:hover {
  background-color: var(--fm-primary-soft);
  color: var(--q-primary);
}

.year-selected {
  background-color: var(--q-primary) !important;
  color: #ffffff !important;
  font-weight: 600;
}

/* ===== MONTH SELECTOR ===== */
.months-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}

.month-item {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  border-radius: 10px;
  border: 1px solid var(--fm-border-subtle);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
  color: var(--text-primary);
  background-color: var(--fm-surface-elevated);
}

.month-item:hover {
  border-color: var(--q-primary);
  background-color: var(--fm-primary-soft);
  color: var(--q-primary);
}

.month-selected {
  background-color: var(--q-primary) !important;
  border-color: var(--q-primary) !important;
  color: #ffffff !important;
  font-weight: 600;
}

.apply-btn {
  border-radius: 10px;
  padding: 6px 24px;
  font-weight: 600;
}

@media (max-width: 599px) {
  .periodo-wrapper,
  .periodo-pill {
    width: 100%;
    justify-content: space-between;
  }

  .periodo-pill__trigger {
    flex: 1;
    min-width: 0;
  }

  .period-selector-card {
    min-width: 300px;
  }

  .months-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }

  .year-item {
    min-width: 44px;
    height: 40px;
    font-size: 14px;
  }
}
</style>
