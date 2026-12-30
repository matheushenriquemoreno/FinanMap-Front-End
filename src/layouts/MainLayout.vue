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
        <q-toolbar-title v-else class="titulo-tela-mobile text-subtitle1 text-weight-medium ellipsis">
          {{ tituloTela }}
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

    <div
      v-if="drawerOverlayTablet"
      class="drawer-backdrop-tablet"
      data-testid="drawer-backdrop"
      @click="recolherDrawer"
    ></div>

    <q-drawer
      :model-value="drawerEstado.aberto"
      :mini="drawerMini"
      :mini-to-overlay="drawerEstado.miniToOverlay"
      :mini-width="72"
      :breakpoint="600"
      :class="themeStore.isDark ? 'bg-dark' : 'bg-grey-1'"
      :width="$q.screen.gt.xs ? 300 : 260"
      @update:model-value="aoAtualizarDrawer"
    >
      <q-scroll-area
        :style="{
          height: `calc(100% - ${alturaCabecalhoDrawer}px)`,
          marginTop: `${alturaCabecalhoDrawer}px`,
          borderRight: themeStore.isDark ? 'none' : '1px solid #ddd',
        }"
      >
        <q-list padding class="menu-list">
          <q-item
            v-for="item in itensMenu"
            :key="item.id"
            :to="item.to"
            class="menu-title"
            :class="{ 'menu-ativo': itemAtivoId === item.id, 'menu-mini': drawerMini }"
            clickable
            v-ripple
            :aria-current="itemAtivoId === item.id ? 'page' : undefined"
          >
            <q-item-section avatar>
              <q-avatar :icon="item.icon" />
              <q-tooltip v-if="drawerMini" anchor="center right" self="center left" :offset="[8, 0]">
                {{ item.label }}
              </q-tooltip>
            </q-item-section>
            <q-item-section class="q-mini-drawer-hide">
              <q-item-label>{{ item.label }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-scroll-area>

      <div
        class="absolute-top"
        :class="[themeStore.isDark ? 'bg-dark-drawer' : 'bg-dark', drawerMini ? 'q-pa-sm' : 'q-pa-md']"
        :style="{ height: `${alturaCabecalhoDrawer}px` }"
      >
        <div v-if="drawerMini" class="column items-center q-gutter-y-sm">
          <q-avatar size="32px">
            <img src="/favicon.ico" alt="FinanMap" />
          </q-avatar>
          <UserAvatar :avatar-id="usuarioStore.avatarId" size="36px" alt="Avatar do usuário" />
        </div>
        <div v-else class="text-white text-center">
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
import ModalConfiguracoes from 'src/components/Configuracoes/ModalConfiguracoes.vue';
import DateDisplay from 'src/components/DateDisplay.vue';
import ContextoSelector from 'src/components/Compartilhamento/ContextoSelector.vue';
import { useThemeStore } from 'src/stores/theme-store';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { computed, ref, onMounted, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRoute, useRouter } from 'vue-router';
import {
  alternarDrawer,
  obterEstadoPadraoDrawer,
  obterFaixaViewport,
  obterItemAtivo,
  obterItensMenuVisiveis,
  obterTituloTela,
  recolherDrawerAposNavegacao,
} from 'src/helpers/NavegacaoLayoutHelper.mjs';
import { useEmailStore } from 'src/stores/UserEmail-Store';
import UsuarioService from 'src/services/UsuarioService';
import UserAvatar from 'src/components/UserAvatar.vue';

const themeStore = useThemeStore();
const compartilhamentoStore = useCompartilhamentoStore();
const usuarioStore = useEmailStore();

const $q = useQuasar();
const faixaViewport = computed(() => obterFaixaViewport($q.screen.width));
const drawerEstado = ref(obterEstadoPadraoDrawer(faixaViewport.value));
const drawerMini = computed(() => drawerEstado.value.mini);
const drawerOverlayTablet = computed(() => faixaViewport.value === 'tablet' && !drawerMini.value);
const alturaCabecalhoDrawer = computed(() => (drawerMini.value ? 96 : 150));

watch(faixaViewport, (faixa) => {
  drawerEstado.value = obterEstadoPadraoDrawer(faixa);
});

function toggleLeftDrawer() {
  drawerEstado.value = alternarDrawer(faixaViewport.value, drawerEstado.value);
}

function recolherDrawer() {
  drawerEstado.value = recolherDrawerAposNavegacao(faixaViewport.value, drawerEstado.value);
}

function aoAtualizarDrawer(aberto: boolean) {
  // No celular o Quasar fecha o drawer ao clicar fora; nas demais faixas o helper controla o estado.
  if (faixaViewport.value === 'mobile') {
    drawerEstado.value = { ...drawerEstado.value, aberto };
  }
}

const router = useRouter();
const route = useRoute();
watch(() => route.path, recolherDrawer);
const itensMenu = computed(() =>
  obterItensMenuVisiveis(compartilhamentoStore.emModoCompartilhado),
);
const itemAtivoId = computed(() => obterItemAtivo(route.path)?.id ?? null);
const tituloTela = computed(() => obterTituloTela(route.path));
const abrirModalConfig = ref(false);
const username = computed(() => usuarioStore.name?.split(' ', 2).join(' ') ?? '');

function handleLogout() {
  // Remove todos os dados de autenticação do localStorage
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('userName');
  localStorage.removeItem('userEmail');
  usuarioStore.clearUser();

  // Redireciona para a página de login
  router.push({ name: 'LoginPage' });
}

onMounted(async () => {
  themeStore.initTheme();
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
.titulo-tela-mobile {
  min-width: 0;
}

.menu-title {
  font-weight: 600;
  font-size: 1.1rem;
  color: #646464;
  border-radius: 14px;
  margin: 4px 8px;
}

.menu-title.menu-ativo {
  color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
}

.menu-title.menu-mini {
  margin: 6px 10px;
  padding: 0;
  justify-content: center;
}

.menu-title.menu-mini :deep(.q-item__section--avatar) {
  min-width: 0;
  padding: 0;
  width: 100%;
  align-items: center;
}

.menu-title.menu-mini {
  min-height: 48px;
}

.drawer-backdrop-tablet {
  position: fixed;
  inset: 60px 0 0 0;
  z-index: 999;
  background: rgba(0, 0, 0, 0.4);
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
