<template>
  <div class="mes-a-mes-container">
    <div class="espaco-itens cards-resumo">
      <CardValores
        :valor="acumulado.valorRendimento"
        :icon="IconesGerenciamentoMensal.ICONE_RENDIMENTO"
        icon-color="green"
        label="Recebimentos"
      />
      <CardValores
        :valor="acumulado.valorDespesas"
        :icon="IconesGerenciamentoMensal.ICONE_DESPESA"
        icon-color="red"
        label="Despesas"
      />
      <CardValores
        :valor="acumulado.valorInvestimentos"
        :icon="IconesGerenciamentoMensal.ICONE_INVESTIMENTO"
        icon-color="green"
        label="Investimentos"
      />
      <CardValores
        :valor="acumulado.valorFinal"
        :icon="IconesGerenciamentoMensal.ICONE_RESTANTE"
        :icon-color="acumulado.valorFinal < 0 ? 'red' : 'green'"
        label="Restante"
      />
    </div>
    <div class="espaco-itens">
      <MothYearSelector
        @update:period="handlePeriodChange"
        :mes="useGerenciamentoMensal.mesAtual.mes"
        :ano="useGerenciamentoMensal.mesAtual.ano"
      />
    </div>
    <div>
      <q-tabs
        :v-model="''"
        dense
        align="center"
        class="text-dark"
        :breakpoint="0"
        no-caps
        inline-label
        narrow-indicator
        indicator-color="deep-purple-12"
      >
        <q-route-tab
          name="Recebimentos"
          :icon="IconesGerenciamentoMensal.ICONE_RENDIMENTO"
          label="Rendimentos"
          to="/"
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
  </div>
</template>

<script setup lang="ts">
import { useGerenciamentoMensalStore } from 'src/stores/GerenciamentoMensal-store';
import { computed, ref } from 'vue';
import MothYearSelector from 'src/components/MothYearSelector.vue';
import CardValores from 'src/components/CardValores.vue';
import IconesGerenciamentoMensal from 'src/helpers/IconesGerenciamentoMensal';

const dataAtual = ref(getDataAtualFormatada());

setInterval(() => {
  dataAtual.value = getDataAtualFormatada();
}, 1000);

const handlePeriodChange = ({ mes, ano }: any) => {
  useGerenciamentoMensal.setMesAno(ano, mes);
};

const useGerenciamentoMensal = useGerenciamentoMensalStore();

const acumulado = computed(() => {
  return useGerenciamentoMensal.getAcumuladoMensal();
});

function getDataAtualFormatada() {
  return new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR');
}
</script>

<style scoped>
.mes-a-mes-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.espaco-itens {
  margin-bottom: 5px;
}

/* Grid centralizada com cards compactos (~240px) acima da tabela de 1200px */
.cards-resumo {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
  max-width: 500px;
  margin: 0 auto 8px;
  padding: 0;
}

.cards-resumo > .cost-card {
  width: 100%;
  min-width: 0;
}

@media (min-width: 600px) {
  .cards-resumo {
    gap: 16px;
  }
}

@media (min-width: 960px) {
  .cards-resumo {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    max-width: 1008px;
  }
}
</style>
