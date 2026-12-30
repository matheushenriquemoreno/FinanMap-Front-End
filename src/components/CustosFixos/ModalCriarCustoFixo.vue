<template>
  <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)">
    <q-card class="fm-modal custo-fixo-modal">
      <q-card-section class="fm-modal__header">
        <div class="col">
          <div class="text-h6 text-bold fm-modal__title">Criar custo fixo</div>
          <div class="text-caption fm-modal__subtitle q-mt-xs">
            Cadastre um compromisso financeiro recorrente.
          </div>
        </div>
        <q-btn icon="close" flat round dense aria-label="Fechar" v-close-popup />
      </q-card-section>

      <q-separator class="fm-modal__separator" />

      <q-form @submit.prevent="submeter" class="fm-modal__form">
        <q-card-section class="fm-modal__body">
          <!-- Nome -->
          <div>
            <label class="fm-modal__label">Nome do custo fixo</label>
            <q-input
              v-model="form.nome"
              outlined
              rounded
              dense
              placeholder="Ex.: Aluguel, Netflix, Academia"
              :rules="[val => !!val || 'Nome é obrigatório']"
              hide-bottom-space
            />
          </div>

          <!-- Dia do Vencimento -->
          <div>
            <label class="fm-modal__label">Dia do vencimento</label>
            <q-select
              v-model="form.diaVencimento"
              :options="opcoesDias"
              outlined
              rounded
              dense
              emit-value
              map-options
              placeholder="Selecione o dia"
              :rules="[val => !!val || 'Dia do vencimento é obrigatório']"
              hide-bottom-space
            />
          </div>

          <!-- Categoria (Opcional) -->
          <div>
            <label class="fm-modal__label">Categoria (opcional)</label>
            <CampoSelect
              :configuracoes="{
                labelObjeto: 'nome',
                valueObjeto: 'id',
                emitirSomenteValor: false,
                obterDados: buscarCategorias,
              }"
              v-model="categoriaSelecionada"
              label="Selecione a categoria"
              outlined
              dense
              hide-bottom-space
              @model-alterado="alterarCategoria"
            />
          </div>
        </q-card-section>

        <q-separator class="fm-modal__separator" />

        <q-card-actions class="fm-modal__footer">
          <q-btn flat no-caps label="Cancelar" color="grey-7" v-close-popup />
          <q-btn type="submit" no-caps label="Salvar custo fixo" color="primary" rounded unelevated />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import CampoSelect from 'src/components/CampoSelect/CampoSelectServer.vue';
import obterCategoriaService from 'src/services/CategoriaService';
import { TipoCategoriaETransacao } from 'src/Model/Categoria';
import type { CustoFixoCreate } from 'src/Model/CustoFixo';

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'criar', dto: CustoFixoCreate): void;
}>();

const categoriaService = obterCategoriaService();

const form = ref({
  nome: '',
  diaVencimento: null as number | null,
  categoriaId: null as string | null,
});

const categoriaSelecionada = ref<any>(null);

const opcoesDias = Array.from({ length: 31 }, (_, i) => i + 1);

// Limpar formulário ao abrir
watch(() => props.modelValue, (aberto) => {
  if (aberto) {
    form.value = {
      nome: '',
      diaVencimento: null,
      categoriaId: null,
    };
    categoriaSelecionada.value = null;
  }
});

async function buscarCategorias(filtro: string) {
  try {
    return await categoriaService.obterCategoria(TipoCategoriaETransacao.Despesa, filtro);
  } catch (error) {
    console.error(error);
    return [];
  }
}

function alterarCategoria(val: any) {
  form.value.categoriaId = val ? val.id : null;
}

function submeter() {
  const dto: CustoFixoCreate = {
    nome: form.value.nome,
    diaVencimento: Number(form.value.diaVencimento),
  };
  if (form.value.categoriaId) {
    dto.categoriaId = form.value.categoriaId;
  }
  emit('criar', dto);
}
</script>

<style lang="scss" scoped>
.custo-fixo-modal {
  --fm-modal-width: 480px;
}
</style>
