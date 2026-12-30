import type { Plugin } from 'vue';
import VueApexCharts from 'vue3-apexcharts';
import { boot } from 'quasar/wrappers';

export default boot(({ app }) => {
  // O pacote tipa o default como componente e plugin ao mesmo tempo; o runtime é um plugin.
  app.use(VueApexCharts as unknown as Plugin);
});
