<template>
  <transition name="dock-compartilhado">
    <aside
      v-if="info.ativo"
      class="modo-compartilhado-dock"
      :class="{ 'modo-compartilhado-dock--mobile': $q.screen.xs }"
      :style="estiloPosicao"
      role="status"
      aria-live="polite"
      data-testid="modo-compartilhado-dock"
    >
      <div class="dock-identidade">
        <span class="dock-avatar" aria-hidden="true">
          {{ info.iniciais }}
          <span
            class="dock-status-dot"
            :class="info.podeEditar ? 'dock-status-dot--edicao' : 'dock-status-dot--leitura'"
          ></span>
        </span>

        <span class="dock-texto ellipsis">
          <span v-if="$q.screen.gt.xs" class="dock-prefixo">Vendo </span>
          <strong class="dock-nome">{{ info.proprietarioNome }}</strong>
        </span>

        <span v-if="$q.screen.gt.xs" class="dock-divisor" aria-hidden="true"></span>

        <span
          class="dock-permissao"
          :class="info.podeEditar ? 'dock-permissao--edicao' : 'dock-permissao--leitura'"
        >
          {{ $q.screen.xs ? info.permissaoCurta : info.permissaoLabel }}
        </span>
      </div>

      <button
        type="button"
        class="dock-btn-voltar"
        aria-label="Voltar para Meus Dados"
        @click="voltarParaMeusDados"
      >
        Voltar
      </button>
    </aside>
  </transition>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { obterInfoModoCompartilhado } from 'src/helpers/NavegacaoLayoutHelper.mjs';

const props = withDefaults(
  defineProps<{
    drawerOffset?: number;
  }>(),
  {
    drawerOffset: 0,
  },
);

const $q = useQuasar();
const compartilhamentoStore = useCompartilhamentoStore();

const info = computed(() => obterInfoModoCompartilhado(compartilhamentoStore.contextoAtivo));

const estiloPosicao = computed(() => {
  if ($q.screen.xs) return undefined;
  return {
    '--dock-drawer-offset': `${props.drawerOffset}px`,
  };
});

function voltarParaMeusDados() {
  compartilhamentoStore.desativarContexto();
}
</script>

<style scoped>
.modo-compartilhado-dock {
  --dock-drawer-offset: 0px;
  position: fixed;
  bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(calc(-50% + var(--dock-drawer-offset) / 2));
  z-index: 1900;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  max-width: calc(100vw - var(--dock-drawer-offset) - 24px);
  padding: 6px 6px 6px 8px;
  border-radius: 9999px;
  background: rgba(24, 24, 27, 0.92);
  color: #f9fafb;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    0 12px 32px rgba(15, 23, 42, 0.28),
    0 2px 6px rgba(15, 23, 42, 0.14);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  font-size: 0.75rem;
  line-height: 1.2;
  transition: transform 0.22s ease;
}

.modo-compartilhado-dock--mobile {
  left: 12px;
  right: 12px;
  bottom: calc(12px + env(safe-area-inset-bottom, 0px));
  max-width: none;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 6px 6px 10px;
  transform: none;
}

.dock-identidade {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dock-avatar {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  font-size: 0.6875rem;
  font-weight: 700;
  flex-shrink: 0;
}

.dock-status-dot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  box-shadow: 0 0 0 2px #18181b;
}

.dock-status-dot--leitura {
  background: #f59e0b;
}

.dock-status-dot--edicao {
  background: #818cf8;
}

.dock-texto {
  min-width: 0;
  max-width: 220px;
  white-space: nowrap;
}

.dock-prefixo {
  color: #a1a1aa;
}

.dock-nome {
  font-weight: 600;
}

.dock-divisor {
  width: 1px;
  height: 14px;
  background: rgba(255, 255, 255, 0.14);
  flex-shrink: 0;
}

.dock-permissao {
  padding: 3px 8px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.1);
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
}

.dock-permissao--leitura {
  color: #fcd34d;
}

.dock-permissao--edicao {
  color: #c7d2fe;
}

.dock-btn-voltar {
  border: 0;
  border-radius: 9999px;
  padding: 6px 12px;
  background: #ffffff;
  color: #18181b;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.16s ease;
}

.dock-btn-voltar:hover {
  opacity: 0.9;
}

.dock-compartilhado-enter-active,
.dock-compartilhado-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.dock-compartilhado-enter-from,
.dock-compartilhado-leave-to {
  opacity: 0;
  transform: translateX(calc(-50% + var(--dock-drawer-offset) / 2)) translateY(14px);
}

.modo-compartilhado-dock--mobile.dock-compartilhado-enter-from,
.modo-compartilhado-dock--mobile.dock-compartilhado-leave-to {
  transform: translateY(14px);
}

body.body--dark .modo-compartilhado-dock {
  background: rgba(30, 32, 38, 0.94);
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow:
    0 14px 36px rgba(0, 0, 0, 0.55),
    0 0 0 1px rgba(255, 255, 255, 0.06);
}

body.body--dark .dock-btn-voltar {
  background: #f3f4f6;
  color: #111827;
}
</style>
