<template>
  <AuthShell
    heading-id="fm-login-title"
    eyebrow="Acesso sem senha"
    title="Bem-vindo de volta"
    subtitle="Digite seu e-mail para receber o código de entrada."
    security-note="Código único por e-mail · Sem senha"
  >
    <q-form @submit="handleLogin" class="fm-auth-form">
      <div class="fm-auth-field">
        <label for="login-email" class="fm-auth-label">E-mail</label>
        <q-input
          for="login-email"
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
        <span>Entrar</span>
        <q-icon name="arrow_forward" size="18px" />
        <template #loading>
          <q-spinner size="20px" :thickness="4" />
        </template>
      </q-btn>
    </q-form>

    <div class="fm-auth-divider" aria-hidden="true" />

    <div class="fm-auth-switch">
      <span>Não tem uma conta?</span>
      <router-link to="/register" class="fm-auth-switch__link">Cadastre-se</router-link>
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
import { notificar } from 'src/helpers/Notificacao';

const router = useRouter();
const email = ref('');
const userStore = useEmailStore();
const authService = obterAuthService();

const handleLogin = async () => {
  await authService.login(email.value);
  userStore.setEmail(email.value);
  notificar('Código enviado para o seu e-mail!');
  await router.push('/verify');
};
</script>
