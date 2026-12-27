<template>
  <q-layout view="hHh lpR fFf" class="rounded-borders">
    <q-header :elevate="themeStore.isDark ? false : true" class="text-white bg-dark">
      <q-toolbar class="GNL__toolbar" style="height: 60px">
        <q-btn flat dense round @click="toggleLeftDrawer" aria-label="Menu" icon="menu" />

        <q-toolbar-title v-if="$q.screen.gt.xs" shrink class="row items-center no-wrap">
          <q-avatar>
            <img src="/favicon.ico" />
          </q-avatar>
          <span class="text-white text-h6 q-ml-sm">FinanMap</span>
        </q-toolbar-title>
        <q-space />

        <!-- Seletor de Contexto de Compartilhamento -->
        <ContextoSelector class="contexto-selector-header q-mr-md" />

        <DateDisplay v-if="$q.screen.gt.xs" />

        <div class="q-gutter-sm row items-center no-wrap">
          <q-btn round dense flat color="grey-4" @click="themeStore.toggleTheme()">
            <q-icon :name="themeStore.isDark ? 'light_mode' : 'dark_mode'" size="25px" />
            <q-tooltip>{{ themeStore.isDark ? 'Modo Claro' : 'Modo Escuro' }}</q-tooltip>
          </q-btn>
          <q-btn
            round
            dense
            flat
            color="grey-4"
            @click="() => (abrirModalConfig = !abrirModalConfig)"
          >
            <q-icon name="settings" size="25px" />
            <q-tooltip>Configurações</q-tooltip>
          </q-btn>
          <q-btn round flat>
            <UserAvatar :avatar-id="usuarioStore.avatarId" size="32px" alt="Avatar do usuário" />
            <q-tooltip>Conta</q-tooltip>
            <q-menu>
              <q-list style="min-width: 200px">
                <!-- Seção de informações do usuário -->
                <q-item class="q-pa-md">
                  <q-item-section avatar>
                    <UserAvatar :avatar-id="usuarioStore.avatarId" alt="Avatar do usuário" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ username }}</q-item-label>
                  </q-item-section>
                </q-item>

                <q-separator />

                <q-item v-if="$q.screen.xs" clickable v-ripple @click="themeStore.toggleTheme()">
                  <q-item-section avatar>
                    <q-icon :name="themeStore.isDark ? 'light_mode' : 'dark_mode'" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>
                      {{ themeStore.isDark ? 'Modo Claro' : 'Modo Escuro' }}
                    </q-item-label>
                  </q-item-section>
                </q-item>

                <!-- Botão de logout -->
                <q-item clickable v-ripple @click="handleLogout">
                  <q-item-section avatar>
                    <q-icon name="logout" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>Sair</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="leftDrawerOpen"
      show-if-above
      :breakpoint="1100"
      :class="themeStore.isDark ? 'bg-dark' : 'bg-grey-1'"
      :width="$q.screen.gt.xs ? 300 : 260"
    >
      <q-scroll-area
        :style="{
          height: 'calc(100% - 150px)',
          marginTop: '150px',
          borderRight: themeStore.isDark ? 'none' : '1px solid #ddd',
        }"
      >
        <q-list padding>
          <q-item to="/" class="menu-title" clickable v-ripple active-class="text-dark">
            <q-item-section avatar>
              <q-avatar icon="edit_calendar" />
            </q-item-section>
            <q-item-section>
              <q-item-label>Mês a Mês</q-item-label>
            </q-item-section>
          </q-item>

          <q-item to="/dashbord" class="menu-title" clickable v-ripple active-class="text-dark">
            <q-item-section avatar>
              <q-avatar icon="equalizer" />
            </q-item-section>
            <q-item-section>
              <q-item-label>Dashbord</q-item-label>
            </q-item-section>
          </q-item>

          <q-item to="/metas" class="menu-title" clickable v-ripple active-class="text-dark">
            <q-item-section avatar>
              <q-avatar icon="emoji_events" />
            </q-item-section>
            <q-item-section>
              <q-item-label>Metas Financeiras</q-item-label>
            </q-item-section>
          </q-item>

          <q-item to="/compras-planejadas" class="menu-title" clickable v-ripple active-class="text-dark">
            <q-item-section avatar>
              <q-avatar icon="shopping_cart" />
            </q-item-section>
            <q-item-section>
              <q-item-label>Compras Planejadas</q-item-label>
            </q-item-section>
          </q-item>

          <q-item
            v-if="!compartilhamentoStore.emModoCompartilhado"
            to="/custos-fixos"
            class="menu-title"
            clickable
            v-ripple
            active-class="text-dark"
          >
            <q-item-section avatar>
              <q-avatar icon="receipt_long" />
            </q-item-section>
            <q-item-section>
              <q-item-label>Custos Fixos</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-scroll-area>

      <div
        class="absolute-top q-pa-md"
        :class="themeStore.isDark ? 'bg-dark-drawer' : 'bg-dark'"
        style="height: 150px"
      >
        <div class="text-white text-center">
          <UserAvatar
            :avatar-id="usuarioStore.avatarId"
            size="56px"
            alt="Avatar do usuário"
            class="q-mb-sm"
          />
          <div>Seja bem vindo,</div>
          <div class="text-weight-bold">{{ username }}</div>
        </div>
      </div>
    </q-drawer>

    <q-page-container class="q-pa-xs">
      <router-view :key="compartilhamentoStore.contextoAtivo?.proprietarioId || 'meus-dados'" />
    </q-page-container>

    <ModalConfiguracoes v-model:model-value="abrirModalConfig" />
  </q-layout>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import ModalConfiguracoes from 'src/components/Configuracoes/ModalConfiguracoes.vue';
import DateDisplay from 'src/components/DateDisplay.vue';
import ContextoSelector from 'src/components/Compartilhamento/ContextoSelector.vue';
import { useThemeStore } from 'src/stores/theme-store';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { computed, ref, onMounted } from 'vue';
import { useEmailStore } from 'src/stores/UserEmail-Store';
import { useUsuarioPreferenciasStore } from 'src/stores/usuario-preferencias-store';
import UsuarioService from 'src/services/UsuarioService';
import { sessionManager } from 'src/services/SessionManager';
import UserAvatar from 'src/components/UserAvatar.vue';

const themeStore = useThemeStore();
const compartilhamentoStore = useCompartilhamentoStore();
const usuarioStore = useEmailStore();
const usuarioPreferenciasStore = useUsuarioPreferenciasStore();

function toggleLeftDrawer() {
  leftDrawerOpen.value = !leftDrawerOpen.value;
}
const leftDrawerOpen = ref(false);

const router = useRouter();
const abrirModalConfig = ref(false);
const username = computed(() => usuarioStore.name?.split(' ', 2).join(' ') ?? '');

function handleLogout() {
  sessionManager.clearSession({ notifyBackend: true });
  void router.push({ name: 'LoginPage' });
}

onMounted(async () => {
  themeStore.initTheme();
  void usuarioPreferenciasStore.carregarPreferencias();
  try {
    const perfil = await UsuarioService.obterPerfil();
    usuarioStore.setUser(perfil);
  } catch (error) {
    console.error('Erro ao carregar perfil do usuário:', error);
  }

  // Carregar compartilhamentos e restaurar contexto do localStorage
  await compartilhamentoStore.carregarCompartilhamentos();
  compartilhamentoStore.restaurarContextoDoLocalStorage();
});

defineOptions({
  name: 'MainLayout',
});
</script>

<style scoped>
.menu-title {
  font-weight: 600;
  font-size: 1.1rem;
  color: #646464;
}

@media (max-width: 599px) {
  .contexto-selector-header {
    margin-right: 4px;
  }
}
</style>
<style lang="sass" scoped>
.menu-list .q-item
  border-radius: 0 32px 32px 0
</style>
