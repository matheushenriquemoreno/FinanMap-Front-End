<template>
  <div class="date-display column items-end justify-center no-wrap">
    <div class="date-display__label text-uppercase text-grey-5">HOJE</div>
    <div class="date-display__value text-white">{{ formattedDate }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';

const $q = useQuasar();

const formattedDate = computed(() => {
  const date = new Date();
  const day = date.getDate();
  if ($q.screen.width < 860) {
    const shortMonth = date.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');
    return `${day} ${shortMonth}`;
  }
  const month = date.toLocaleString('pt-BR', { month: 'long' });
  return `${day} de ${month}`;
});
</script>

<style scoped>
.date-display {
  flex-shrink: 0;
  margin-right: 16px;
}

.date-display__label {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 1px;
  line-height: 1.2;
  white-space: nowrap;
}

.date-display__value {
  font-size: 1rem;
  line-height: 1.2;
  white-space: nowrap;
}

@media (max-width: 859px) {
  .date-display {
    margin-right: 8px;
  }

  .date-display__label {
    font-size: 0.625rem;
    letter-spacing: 0.6px;
  }

  .date-display__value {
    font-size: 0.8125rem;
  }
}
</style>
