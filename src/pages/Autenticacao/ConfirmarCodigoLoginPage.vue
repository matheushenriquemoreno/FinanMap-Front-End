<template>
  <AuthShell
    heading-id="fm-verify-title"
    title="Confirmação de login"
    :subtitle="message"
    security-note="Código temporário de uso único"
  >
    <q-form @submit="handleVerify" class="fm-auth-form">
      <div class="fm-auth-field">
        <label for="verify-code" class="fm-auth-label">Código de verificação</label>
        <q-input
          for="verify-code"
          v-model="code"
          class="fm-auth-input fm-auth-input--code"
          outlined
          dense
          hide-bottom-space
          type="text"
          autocomplete="one-time-code"
          autocapitalize="characters"
          spellcheck="false"
          placeholder="Digite o código recebido"
          lazy-rules
          @update:model-value="
            (value) => {
              if (value && typeof value === 'string') {
                code = value.toUpperCase().trim();
              }
            }
          "
          :rules="[(val) => (val && val.length > 0) || 'Código de verificação obrigatório']"
        >
          <template #prepend>
            <q-icon name="key" size="19px" />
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
        <span>Verificar</span>
        <q-icon name="arrow_forward" size="18px" />
        <template #loading>
          <q-spinner size="20px" :thickness="4" />
        </template>
      </q-btn>
    </q-form>

    <div class="fm-auth-divider" aria-hidden="true" />

    <div class="fm-auth-switch">
      <span>E-mail incorreto ou não recebeu?</span>
      <router-link to="/login" class="fm-auth-switch__link">Voltar ao login</router-link>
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
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AuthShell from 'src/components/Autenticacao/AuthShell.vue';
import { useEmailStore } from 'src/stores/UserEmail-Store';
import { obterAuthService } from 'src/services/AuthService';
import { sessionManager } from 'src/services/SessionManager';
import { notificar } from 'src/helpers/Notificacao';

const authService = obterAuthService();
const router = useRouter();
const code = ref('');
const userStore = useEmailStore();
const message = ref('Digite o código enviado para o seu e-mail.');

onMounted(() => {
  const email = userStore.getEmail();
  if (!email) {
    router.push({ name: 'LoginPage' });
    return;
  }
  message.value = `Digite o código enviado para ${email}.`;
});

const handleVerify = async () => {
  const email = userStore.getEmail();
  if (email === null) return;
  const result = await authService.verifyCode(email, code.value);
  notificar('Login realizado com sucesso!');
  sessionManager.startSession(result, email);
  message.value = 'E-mail verificado com sucesso!';
  router.push('/');
};
</script>

<style scoped>
.fm-auth-input--code :deep(.q-field__native) {
  letter-spacing: 0.16em;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.fm-auth-input--code :deep(.q-field__native::placeholder) {
  letter-spacing: normal;
  font-weight: 400;
}
</style>
