<template>
  <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)">
    <q-card class="fm-modal compra-form-modal">
      <q-card-section class="fm-modal__header">
        <div class="col">
          <div class="text-h6 text-bold fm-modal__title">
            {{ props.compra ? 'Editar compra planejada' : 'Nova compra planejada' }}
          </div>
          <div class="text-caption fm-modal__subtitle q-mt-xs">
            {{
              props.compra
                ? 'Atualize o plano sem perder os links pesquisados.'
                : 'Anote o plano enquanto ele ainda é uma possibilidade.'
            }}
          </div>
        </div>
        <q-btn icon="close" flat round dense aria-label="Fechar" v-close-popup />
      </q-card-section>

      <q-separator class="fm-modal__separator" />

      <q-form ref="formRef" class="fm-modal__form" @submit.prevent="submeter">
        <q-card-section class="fm-modal__body">
          <div>
            <label class="fm-modal__label">O que você quer comprar?</label>
            <q-input
              v-model="form.nome"
              outlined
              rounded
              dense
              placeholder="Ex.: notebook para trabalho"
              maxlength="120"
              counter
              :rules="[validarNomeCompra]"
              hide-bottom-space
              autofocus
            />
          </div>

          <div>
            <label class="fm-modal__label">Valor estimado (R$)</label>
            <MoneyInputBR
              v-model="form.valorEstimado"
              label=""
              placeholder="0,00"
              :rules="[validarValorCompra]"
              hide-bottom-space
            />
          </div>

          <div>
            <label class="fm-modal__label">Prioridade</label>
            <q-select
              v-model="form.prioridade"
              :options="prioridadesCompraPlanejada"
              outlined
              rounded
              dense
              emit-value
              map-options
              placeholder="Selecione a prioridade"
              :rules="[validarPrioridadeCompra]"
              hide-bottom-space
            >
              <template #prepend>
                <q-icon name="flag" color="primary" />
              </template>
            </q-select>
          </div>

          <div>
            <label class="fm-modal__label">Observação (opcional)</label>
            <q-input
              v-model="form.descricao"
              outlined
              rounded
              dense
              type="textarea"
              autogrow
              placeholder="Por que essa compra importa?"
              maxlength="500"
              counter
            />
          </div>

          <section
            class="links-section"
            :class="{ 'links-section--dark': $q.dark.isActive }"
            aria-labelledby="links-title"
          >
            <div class="row items-center justify-between q-mb-sm">
              <div>
                <div id="links-title" class="text-subtitle2 text-bold">Lojas para pesquisar</div>
                <div class="links-section__hint text-caption">
                  Adicione o nome da loja e o link do produto. Você pode incluir mais de uma.
                </div>
              </div>
              <q-btn
                flat
                dense
                no-caps
                color="primary"
                icon="add"
                label="Adicionar loja"
                @click="adicionarLink"
              />
            </div>

            <div
              v-if="form.linksLojas.length === 0"
              class="links-section__empty links-section__hint text-caption"
            >
              Nenhuma loja adicionada ainda.
            </div>

            <div v-for="(link, index) in form.linksLojas" :key="link.id" class="link-row q-mb-sm">
              <q-input
                v-model="link.nomeLoja"
                class="link-row__store"
                outlined
                rounded
                dense
                label="Loja"
                placeholder="Ex.: Loja A"
                :rules="[validarNomeLoja]"
                hide-bottom-space
              />
              <q-input
                v-model="link.url"
                class="link-row__url"
                outlined
                rounded
                dense
                label="URL"
                placeholder="https://..."
                type="url"
                :rules="[validarUrlLoja]"
                hide-bottom-space
              />
              <q-btn
                flat
                round
                dense
                icon="remove_circle_outline"
                color="negative"
                :aria-label="`Remover link ${index + 1}`"
                @click="removerLink(index)"
              />
            </div>
          </section>
        </q-card-section>

        <q-separator class="fm-modal__separator" />

        <q-card-actions class="fm-modal__footer">
          <q-btn flat no-caps label="Cancelar" color="grey-7" v-close-popup />
          <q-btn
            type="submit"
            no-caps
            :label="props.compra ? 'Salvar alterações' : 'Salvar'"
            color="primary"
            rounded
            unelevated
            :loading="loading"
            :disable="loading"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import MoneyInputBR from 'src/components/Inputs/MoneyInputBR.vue';
import {
  prioridadesCompraPlanejada,
  type CompraPlanejadaCreate,
  type CompraPlanejadaResult,
  type CompraPlanejadaLinkInput,
  type PrioridadeCompraPlanejada,
} from 'src/Model/CompraPlanejada';
import {
  validarNomeCompra,
  validarValorCompra,
  validarPrioridadeCompra,
  validarNomeLoja,
  validarUrlLoja,
} from 'src/helpers/CompraPlanejadaValidation.mjs';

defineOptions({ name: 'CompraPlanejadaFormModal' });

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    loading?: boolean;
    compra?: CompraPlanejadaResult | null;
  }>(),
  {
    loading: false,
    compra: null,
  },
);
const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'salvar', dto: CompraPlanejadaCreate): void;
}>();

interface LinkForm extends CompraPlanejadaLinkInput {
  id: number;
}

interface FormState {
  nome: string;
  valorEstimado: number | null;
  prioridade: PrioridadeCompraPlanejada | null;
  descricao: string;
  linksLojas: LinkForm[];
}

const formRef = ref<{ validate: () => Promise<boolean> } | null>(null);
const form = ref<FormState>(novoForm());
let nextLinkId = 0;

function novoForm(): FormState {
  return {
    nome: '',
    valorEstimado: null,
    prioridade: null,
    descricao: '',
    linksLojas: [],
  };
}

function novoLink(): LinkForm {
  nextLinkId += 1;
  return { id: nextLinkId, nomeLoja: '', url: '' };
}

function carregarForm(compra: CompraPlanejadaResult | null | undefined): FormState {
  if (!compra) return novoForm();

  return {
    nome: compra.nome,
    valorEstimado: compra.valorEstimado,
    prioridade: compra.prioridade,
    descricao: compra.descricao ?? '',
    linksLojas: compra.linksLojas.map((link) => ({
      ...link,
      id: ++nextLinkId,
    })),
  };
}

watch(
  () => props.modelValue,
  (aberto) => {
    if (aberto) form.value = carregarForm(props.compra);
  },
);

function adicionarLink() {
  form.value.linksLojas.push(novoLink());
}

function removerLink(index: number) {
  form.value.linksLojas.splice(index, 1);
}

async function submeter() {
  if (props.loading) return;
  if (!(await formRef.value?.validate())) return;

  const dto: CompraPlanejadaCreate = {
    nome: form.value.nome.trim(),
    valorEstimado: form.value.valorEstimado as number,
    prioridade: form.value.prioridade as PrioridadeCompraPlanejada,
    linksLojas: form.value.linksLojas.map(({ nomeLoja, url }) => ({
      nomeLoja: nomeLoja.trim(),
      url: url.trim(),
    })),
  };
  const descricao = form.value.descricao.trim();
  if (descricao) dto.descricao = descricao;

  emit('salvar', dto);
}
</script>

<style lang="scss" scoped>
.compra-form-modal {
  --fm-modal-width: 640px;
}

.links-section {
  margin-top: 8px;
  padding: 16px;
  background: rgba(29, 22, 156, 0.045);
  border: 1px solid rgba(29, 22, 156, 0.1);
  border-radius: 14px;

  &__hint {
    color: #6f7078;
  }

  &__empty {
    padding: 10px 0 2px;
  }
}

.links-section--dark {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.22);

  .links-section__hint {
    color: #b7b9c4;
  }
}

.link-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;

  &__store {
    width: 145px;
    flex: 0 0 145px;
  }

  &__url {
    min-width: 0;
    flex: 1;
  }
}

@media (max-width: 520px) {
  .links-section {
    padding: 12px;
  }

  .link-row {
    display: grid;
    grid-template-columns: 1fr auto;

    &__store,
    &__url {
      width: auto;
      grid-column: 1;
    }

    .q-btn {
      grid-column: 2;
      grid-row: 1 / span 2;
      align-self: center;
    }
  }
}
</style>
