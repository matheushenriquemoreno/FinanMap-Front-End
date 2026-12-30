<template>
    <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)">
        <q-card class="fm-modal meta-form-modal">
            <q-card-section class="fm-modal__header">
                <div class="col">
                    <div class="text-h6 text-bold fm-modal__title">Criar nova meta</div>
                    <div class="text-caption fm-modal__subtitle q-mt-xs">
                        Defina o objetivo, o valor alvo e a data desejada.
                    </div>
                </div>
                <q-btn icon="close" flat round dense aria-label="Fechar" v-close-popup />
            </q-card-section>

            <q-separator class="fm-modal__separator" />

            <q-form @submit.prevent="submeter" class="fm-modal__form">
                <q-card-section class="fm-modal__body">
                    <!-- Nome da Meta -->
                    <div>
                        <label class="fm-modal__label">Nome da meta</label>
                        <q-input v-model="form.nome" outlined rounded dense placeholder='Ex.: "Viagem para Europa"'
                            :rules="[val => !!val || 'Nome é obrigatório']" hide-bottom-space />
                    </div>

                    <!-- Valor Alvo -->
                    <div>
                        <label class="fm-modal__label">Valor alvo (R$)</label>
                        <MoneyInputBR v-model="form.valorAlvo" label="" placeholder="10.000,00"
                            :rules="[val => val > 0 || 'Valor deve ser positivo']" hide-bottom-space />
                    </div>

                    <!-- Data Limite -->
                    <div>
                        <label class="fm-modal__label">Data limite</label>
                        <ModernDateInput v-model="form.dataLimite" dialogTitle="Data Limite"
                            :rules="[(val: any) => !!val || 'Data é obrigatória']" hide-bottom-space />
                    </div>

                    <!-- Categoria (seleção visual com ícones) -->
                    <div>
                        <label class="fm-modal__label">Categoria</label>
                        <div class="categoria-grid">
                            <div v-for="(config, key) in CATEGORIA_META_CONFIG" :key="key" class="categoria-item"
                                :class="{ 'categoria-item--selecionada': form.categoria === Number(key) }"
                                @click="form.categoria = Number(key)">
                                <q-icon :name="config.icon" class="categoria-icone" :color="config.color" />
                                <span class="categoria-label text-caption">{{ config.label }}</span>
                            </div>
                        </div>
                    </div>
                </q-card-section>

                <q-separator class="fm-modal__separator" />

                <q-card-actions class="fm-modal__footer">
                    <q-btn flat no-caps label="Cancelar" color="grey-7" v-close-popup />
                    <q-btn type="submit" no-caps label="Criar meta" color="primary" rounded unelevated />
                </q-card-actions>
            </q-form>
        </q-card>
    </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import ModernDateInput from 'src/components/Inputs/ModernDateInput.vue';
import MoneyInputBR from 'src/components/Inputs/MoneyInputBR.vue';
import {
    CategoriaIconeMeta,
    CATEGORIA_META_CONFIG,
    type CreateMetaFinanceiraDTO,
} from 'src/Model/MetaFinanceira';

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void;
    (e: 'criar', dto: CreateMetaFinanceiraDTO): void;
}>();

const form = ref<CreateMetaFinanceiraDTO>({
    nome: '',
    valorAlvo: 0,
    dataLimite: '',
    categoria: CategoriaIconeMeta.Outro,
});

// Reset ao abrir
watch(() => props.modelValue, (aberto) => {
    if (aberto) {
        form.value = {
            nome: '',
            valorAlvo: null as unknown as number,
            dataLimite: '',
            categoria: CategoriaIconeMeta.Outro,
        };
    }
});

function submeter() {
    emit('criar', {
        nome: form.value.nome,
        valorAlvo: Number(form.value.valorAlvo),
        dataLimite: form.value.dataLimite,
        categoria: form.value.categoria,
    });
}
</script>

<style lang="scss" scoped>
.meta-form-modal {
    --fm-modal-width: 480px;
}

.categoria-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
}

.categoria-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 0;
    padding: 12px 4px;
    border-radius: 12px;
    border: 2px solid transparent;
    cursor: pointer;
    transition: all 0.2s;
    text-align: center;

    &:hover {
        background: rgba(0, 0, 0, 0.03);
    }

    &--selecionada {
        border-color: #2ECC71;
        background: rgba(46, 204, 113, 0.06);
    }
}

.categoria-icone {
    font-size: 28px;
}

.categoria-label {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

@media (max-width: 599px) {
    .categoria-grid {
        gap: 6px;
    }

    .categoria-item {
        padding: 8px 2px;
    }

    .categoria-icone {
        font-size: 22px;
    }

    .categoria-label {
        font-size: 11px;
    }
}
</style>
