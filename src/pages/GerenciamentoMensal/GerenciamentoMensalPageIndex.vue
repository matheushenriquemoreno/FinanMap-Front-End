<template>
  <section class="mes-a-mes-page">
    <header class="mes-a-mes-header">
      <div class="mes-a-mes-header__info">
        <h1 class="mes-a-mes-header__titulo">Mês a Mês</h1>
        <p class="mes-a-mes-header__subtitulo">
          Acompanhe o resumo mensal e gerencie seus lançamentos financeiros.
        </p>
      </div>

      <MothYearSelector
        @update:period="handlePeriodChange"
        :mes="useGerenciamentoMensal.mesAtual.mes"
        :ano="useGerenciamentoMensal.mesAtual.ano"
        :loading="useGerenciamentoMensal.loading"
      />
    </header>

    <div class="cards-resumo">
      <CardValores
        :valor="acumulado.valorRendimento"
        :icon="IconesGerenciamentoMensal.ICONE_RENDIMENTO"
        icon-color="positive"
        label="Recebimentos"
        :subtitulo="subtituloRecebimentos"
      />
      <CardValores
        :valor="acumulado.valorDespesas"
        :icon="IconesGerenciamentoMensal.ICONE_DESPESA"
        icon-color="negative"
        label="Despesas"
        :subtitulo="subtituloDespesas"
      />
      <CardValores
        :valor="acumulado.valorInvestimentos"
        :icon="IconesGerenciamentoMensal.ICONE_INVESTIMENTO"
        icon-color="primary"
        label="Investimentos"
        :subtitulo="subtituloInvestimentos"
      />
      <CardValores
        :valor="acumulado.valorFinal"
        :icon="IconesGerenciamentoMensal.ICONE_RESTANTE"
        :icon-color="acumulado.valorFinal < 0 ? 'negative' : 'positive'"
        label="Restante"
        :subtitulo="subtituloRestante"
        :destaque-valor="true"
      />
    </div>

    <div class="mes-a-mes-tabs-bar">
      <q-tabs
        dense
        align="left"
        :breakpoint="0"
        no-caps
        inline-label
        indicator-color="transparent"
        class="mes-a-mes-tabs"
      >
        <q-route-tab
          name="Recebimentos"
          :icon="IconesGerenciamentoMensal.ICONE_RENDIMENTO"
          label="Rendimentos"
          to="/"
          exact
        />
        <q-route-tab
          name="Despesas"
          :icon="IconesGerenciamentoMensal.ICONE_DESPESA"
          label="Despesas"
          to="/Despesas"
        />
        <q-route-tab
          name="Investimentos"
          :icon="IconesGerenciamentoMensal.ICONE_INVESTIMENTO"
          label="Investimentos"
          to="/Investimentos"
        />
      </q-tabs>
    </div>

    <router-view></router-view>
  </section>
</template>

<script setup lang="ts">
import { useGerenciamentoMensalStore } from 'src/stores/GerenciamentoMensal-store';
import { computed } from 'vue';
import MothYearSelector from 'src/components/MothYearSelector.vue';
import CardValores from 'src/components/CardValores.vue';
import IconesGerenciamentoMensal from 'src/helpers/IconesGerenciamentoMensal';

const useGerenciamentoMensal = useGerenciamentoMensalStore();

const handlePeriodChange = ({ mes, ano }: { mes: number; ano: number }) => {
  useGerenciamentoMensal.setMesAno(ano, mes);
};

const acumulado = computed(() => {
  return useGerenciamentoMensal.getAcumuladoMensal();
});

const subtituloRecebimentos = computed(() => 'Entradas do mês');

const subtituloDespesas = computed(() => 'Saídas do mês');

const subtituloInvestimentos = computed(() => 'Aportes do mês');

const subtituloRestante = computed(() => {
  if (acumulado.value.valorFinal < 0) return 'Saldo negativo';
  if (acumulado.value.valorFinal === 0) return 'Saldo zerado';
  return 'Saldo disponível';
});
</script>

<style scoped>
.mes-a-mes-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.mes-a-mes-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.mes-a-mes-header__info {
  min-width: 0;
}

.mes-a-mes-header__titulo {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--text-primary);
}

.mes-a-mes-header__subtitulo {
  margin: 4px 0 0;
  font-size: 0.875rem;
  color: var(--text-secondary);
  line-height: 1.4;
}

/* Grid alinhada exatamente com .page-content-shell e a tabela (sem padding proprio) */
.cards-resumo {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
  margin: 0;
  padding: 0;
}

.cards-resumo > .cost-card {
  width: 100%;
  min-width: 0;
}

.mes-a-mes-tabs-bar {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.mes-a-mes-tabs {
  display: inline-flex;
  padding: 4px;
  border-radius: 12px;
  background-color: var(--fm-surface-muted);
  border: 1px solid var(--fm-border-subtle);
}

.mes-a-mes-tabs :deep(.q-tabs__content) {
  gap: 4px;
}

.mes-a-mes-tabs :deep(.q-tab) {
  min-height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 0.85rem;
  font-weight: 500;
  transition:
    background-color 0.16s ease,
    color 0.16s ease,
    box-shadow 0.16s ease;
}

.mes-a-mes-tabs :deep(.q-tab:hover:not(.q-tab--active)) {
  color: var(--text-primary);
}

.mes-a-mes-tabs :deep(.q-tab--active) {
  background-color: var(--fm-surface-elevated);
  color: var(--text-primary);
  font-weight: 600;
  box-shadow: var(--fm-shadow-xs);
}

.mes-a-mes-tabs :deep(.q-tab__icon) {
  font-size: 17px;
}

@media (min-width: 600px) {
  .cards-resumo {
    gap: 16px;
  }
}

@media (min-width: 1100px) {
  .cards-resumo {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 599px) {
  .mes-a-mes-page {
    gap: 14px;
  }

  .mes-a-mes-header {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .mes-a-mes-header__titulo {
    display: none;
  }

  .mes-a-mes-header__subtitulo {
    margin-top: 0;
    font-size: 0.8125rem;
  }

  .mes-a-mes-tabs-bar,
  .mes-a-mes-tabs {
    width: 100%;
  }

  .mes-a-mes-tabs :deep(.q-tabs__content) {
    width: 100%;
  }

  .mes-a-mes-tabs :deep(.q-tab) {
    flex: 1 1 0%;
    padding: 0 8px;
    font-size: 0.8rem;
  }
}

@media (max-width: 420px) {
  .mes-a-mes-tabs :deep(.q-tab__icon) {
    display: none;
  }
}
</style>
