<template>
  <AuthShell
    heading-id="fm-register-title"
    eyebrow="Cadastro rápido"
    title="Criar nova conta"
    subtitle="Sem senhas para decorar. Comece em segundos."
    security-note="Acesso confirmado por código no e-mail"
  >
    <q-form @submit="handleRegister" class="fm-auth-form">
      <div class="fm-auth-field">
        <label for="register-name" class="fm-auth-label">Nome</label>
        <q-input
          for="register-name"
          v-model.trim="name"
          class="fm-auth-input"
          outlined
          dense
          hide-bottom-space
          type="text"
          autocomplete="name"
          placeholder="Como deseja ser chamado"
          lazy-rules
          :rules="[(val) => (val && val.length > 0) || 'Nome obrigatório']"
        >
          <template #prepend>
            <q-icon name="person_outline" size="19px" />
          </template>
        </q-input>
      </div>

      <div class="fm-auth-field">
        <label for="register-email" class="fm-auth-label">E-mail</label>
        <q-input
          for="register-email"
          v-model.trim="email"
          class="fm-auth-input"
          outlined
          dense
          hide-bottom-space
          type="email"
          inputmode="email"
          autocomplete="email"
          placeholder="voce@exemplo.com"
          lazy-rules
          :rules="[(val) => (val && val.length > 0) || 'E-mail obrigatório']"
        >
          <template #prepend>
            <q-icon name="mail_outline" size="19px" />
          </template>
        </q-input>
      </div>

      <q-btn
        :loading="authService.loading.value"
        class="fm-auth-submit"
        unelevated
        no-caps
        type="submit"
      >
        <span>Criar conta</span>
        <q-icon name="arrow_forward" size="18px" />
        <template #loading>
          <q-spinner size="20px" :thickness="4" />
        </template>
      </q-btn>
    </q-form>

    <div class="fm-auth-divider" aria-hidden="true" />

    <div class="fm-auth-switch">
      <span>Já tem uma conta?</span>
      <router-link to="/login" class="fm-auth-switch__link">Entrar agora</router-link>
    </div>

    <template #footer>
      <router-link to="/apresentacao" class="fm-auth-back">
        <q-icon name="arrow_back" size="16px" />
        <span>Conhecer o FinanMap</span>
      </router-link>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AuthShell from 'src/components/Autenticacao/AuthShell.vue';
import { useEmailStore } from 'src/stores/UserEmail-Store';
import { obterAuthService } from 'src/services/AuthService';

const router = useRouter();
const email = ref('');
const name = ref('');
const userStore = useEmailStore();
const authService = obterAuthService();

const handleRegister = async () => {
  try {
    await authService.register(email.value, name.value);
    userStore.setEmail(email.value);
    await router.push('/verify');
  } catch (error) {
    console.error('Erro durante o cadastro:', error);
  }
};
</script>
