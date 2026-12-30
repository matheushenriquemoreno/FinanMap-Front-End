<template>
  <div class="contexto-selector-wrapper row no-wrap items-center">
    <!-- Seletor de Contexto -->
    <q-btn
      flat
      no-caps
      :loading="loading"
      :disable="loading"
      class="contexto-selector"
      :class="{ 'contexto-selector--compartilhado': apresentacao.compartilhado }"
      aria-label="Selecionar contexto"
    >
      <span v-if="apresentacao.compartilhado" class="contexto-iniciais" aria-hidden="true">
        {{ apresentacao.iniciais }}
        <span
          class="contexto-status-dot"
          :class="apresentacao.podeEditar ? 'contexto-status-dot--edicao' : 'contexto-status-dot--leitura'"
        ></span>
      </span>
      <q-icon
        v-else
        :name="apresentacao.icone"
        :size="$q.screen.xs ? '16px' : '18px'"
        class="contexto-icone"
      />
      <span class="contexto-label text-weight-medium ellipsis">{{ apresentacao.label }}</span>
      <q-icon name="arrow_drop_down" :size="$q.screen.xs ? '18px' : '22px'" class="contexto-seta" />

<q-menu
        fit
        anchor="bottom right"
        self="top right"
        :class="$q.dark.isActive ? 'bg-dark text-white' : 'bg-white text-dark'"
      >
        <q-list style="min-width: 220px">
          <q-item-label header class="text-grey-7">Selecionar Contexto</q-item-label>

          <q-item
            v-for="opcao in opcoesContexto"
            :key="opcao.value"
            clickable
            v-close-popup
            @click="trocarContexto(opcao.value)"
            :active="apresentacao.valor === opcao.value"
            :active-class="$q.dark.isActive ? 'bg-grey-9 text-blue-4' : 'bg-blue-1 text-primary'"
          >
            <q-item-section avatar>
              <q-icon :name="opcao.icon" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ opcao.label }}</q-item-label>
              <q-item-label caption v-if="opcao.value !== ''">Compartilhado</q-item-label>
            </q-item-section>
            <q-item-section side v-if="apresentacao.valor === opcao.value">
              <q-icon name="check" color="green" />
            </q-item-section>
          </q-item>
        </q-list>
      </q-menu>
    </q-btn>

    <!-- Botão de Compartilhamento -->
    <q-btn
      v-if="$q.screen.gt.xs"
      round
      flat
      icon="share"
      class="contexto-compartilhar"
      size="sm"
      @click="abrirModalCompartilhamento"
    >
      <q-badge
        v-if="compartilhamentoStore.convitesPendentes.length > 0"
        color="orange"
        :label="compartilhamentoStore.convitesPendentes.length"
        floating
        rounded
      />
      <q-tooltip>Compartilhar</q-tooltip>
    </q-btn>

    <!-- Modal de Compartilhamento -->
    <compartilhamento-modal v-model="showCompartilhamentoModal" titulo-contexto="Meus Dados" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { obterApresentacaoContexto } from 'src/helpers/NavegacaoLayoutHelper.mjs';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { useQuasar } from 'quasar';
import CompartilhamentoModal from './CompartilhamentoModal.vue';

const compartilhamentoStore = useCompartilhamentoStore();
const $q = useQuasar();

const loading = ref(false);
const showCompartilhamentoModal = ref(false);

const opcoesContexto = computed(() => {
  const opcoes = [
    {
      label: 'Meus Dados',
      value: '',
      icon: 'person',
    },
  ];

  // Adicionar compartilhamentos aceitos
  compartilhamentoStore.compartilhamentosAceitos.forEach((comp) => {
    opcoes.push({
      label: `Dados de ${comp.proprietarioNome}`,
      value: comp.proprietarioId,
      icon: 'share',
    });
  });

  return opcoes;
});

// Derivado reativamente da store: acompanha a restauração assíncrona do contexto.
const apresentacao = computed(() => obterApresentacaoContexto(compartilhamentoStore.contextoAtivo));

function abrirModalCompartilhamento() {
  showCompartilhamentoModal.value = true;
}

function trocarContexto(proprietarioId: string | null) {
  // Se já estiver selecionado, não faz nada
  if ((proprietarioId ?? '') === apresentacao.value.valor) return;

  loading.value = true;
  try {
    if (proprietarioId === null || proprietarioId === '') {
      // Voltar para os próprios dados
      compartilhamentoStore.desativarContexto();
    } else {
      // Ativar contexto compartilhado
      const compartilhamento = compartilhamentoStore.compartilhamentosAceitos.find(
        (c) => c.proprietarioId === proprietarioId,
      );
      if (compartilhamento) {
        compartilhamentoStore.ativarContexto(compartilhamento);
      }
    }

    loading.value = false;
  } catch (error) {
    console.error('Erro ao trocar contexto:', error);
    $q.notify({
      type: 'negative',
      message: 'Erro ao trocar visualização. Tente novamente.',
    });
    loading.value = false;
  }
}
</script>

<style scoped>
.contexto-selector {
  flex-wrap: nowrap;
  height: 36px;
  min-height: 36px;
  padding: 0 4px 0 12px;
  border-radius: 18px;
  color: #fff;
  background: rgba(255, 255, 255, 0.14);
  transition: background-color 0.2s ease;
}

.contexto-selector:hover {
  background: rgba(255, 255, 255, 0.22);
}

.contexto-selector--compartilhado {
  background: rgba(33, 150, 243, 0.3);
  box-shadow: inset 0 0 0 1px rgba(144, 202, 249, 0.6);
}

.contexto-selector :deep(.q-btn__content) {
  flex-wrap: nowrap;
  min-width: 0;
  align-items: center;
}

.contexto-icone {
  margin-right: 6px;
}

.contexto-iniciais {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin-right: 6px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  font-size: 0.625rem;
  font-weight: 700;
  flex-shrink: 0;
}

.contexto-status-dot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  box-shadow: 0 0 0 1.5px #1d1d1d;
}

.contexto-status-dot--leitura {
  background: #f59e0b;
}

.contexto-status-dot--edicao {
  background: #818cf8;
}

.contexto-label {
  max-width: 150px;
  font-size: 0.875rem;
  white-space: nowrap;
}

.contexto-compartilhar {
  margin-left: 8px;
  color: #fff;
  background: rgba(255, 255, 255, 0.14);
}

@media (min-width: 600px) and (max-width: 859px) {
  .contexto-selector {
    padding: 0 2px 0 8px;
  }

  .contexto-icone,
  .contexto-iniciais {
    margin-right: 4px;
  }

  .contexto-label {
    max-width: 104px;
    font-size: 0.8125rem;
  }

  .contexto-compartilhar {
    margin-left: 4px;
  }
}

@media (max-width: 599px) {
  .contexto-selector {
    height: 34px;
    min-height: 34px;
    padding: 0 2px 0 8px;
  }

  .contexto-icone,
  .contexto-iniciais {
    margin-right: 4px;
  }

  .contexto-label {
    max-width: 82px;
    font-size: 0.78rem;
  }
}
</style>