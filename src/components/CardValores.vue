<template>
  <article class="cost-card">
    <header class="cost-card__header">
      <span class="cost-card__label">{{ label }}</span>
      <q-icon class="cost-card__icon" :name="icon" :color="iconColor" size="18px" />
    </header>
    <div class="cost-card__body">
      <span class="cost-card__amount" :class="classeValor">
        <ValorPadraoBR :valor="valor" />
      </span>
      <span v-if="subtitulo" class="cost-card__subtitle">{{ subtitulo }}</span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ValorPadraoBR from './ValorPadraoBR.vue';

const props = withDefaults(
  defineProps<{
    valor: number;
    label: string;
    icon: string;
    iconColor: string;
    subtitulo?: string;
    destaqueValor?: boolean;
  }>(),
  {
    subtitulo: '',
    destaqueValor: false,
  },
);

const classeValor = computed(() => {
  if (!props.destaqueValor) return '';
  if (props.valor < 0) return 'cost-card__amount--negativo';
  if (props.valor > 0) return 'cost-card__amount--positivo';
  return '';
});
</script>

<style scoped>
.cost-card {
  display: flex;
  flex-direction: column;
  background-color: var(--fm-surface-muted);
  border: 1px solid var(--fm-border-subtle);
  border-radius: 16px;
  padding: 5px;
  min-width: 0;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background-color 0.2s ease;
}

.cost-card:hover {
  transform: translateY(-2px);
}

.cost-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 12px 8px;
}

.cost-card__label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary);
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cost-card__icon {
  flex-shrink: 0;
  opacity: 0.9;
}

.cost-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 4px;
  background-color: var(--fm-surface-elevated);
  border: 1px solid var(--fm-border-inner);
  border-radius: 12px;
  padding: 14px 16px;
  box-shadow: var(--fm-shadow-xs);
  min-height: 82px;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.cost-card__amount {
  font-size: clamp(1.2rem, 1.8vw, 1.5rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  word-break: break-word;
}

.cost-card__amount--positivo {
  color: var(--fm-positive);
}

.cost-card__amount--negativo {
  color: var(--fm-negative);
}

.cost-card__subtitle {
  font-size: 0.78rem;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
}

@media (max-width: 599px) {
  .cost-card {
    padding: 4px;
    border-radius: 14px;
  }

  .cost-card__header {
    padding: 5px 8px 6px;
  }

  .cost-card__label {
    font-size: 0.75rem;
  }

  .cost-card__body {
    padding: 10px 12px;
    border-radius: 10px;
    min-height: 68px;
  }

  .cost-card__amount {
    font-size: 1.05rem;
  }

  .cost-card__subtitle {
    font-size: 0.72rem;
  }
}
</style>
