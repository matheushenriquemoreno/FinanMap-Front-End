<template>
  <q-layout view="hHh lpR fFf" class="rounded-borders">
    <q-header :elevate="themeStore.isDark ? false : true" class="text-white bg-dark">
      <q-toolbar class="GNL__toolbar toolbar-header no-wrap" style="height: 60px; min-width: 0">
        <q-btn
          flat
          dense
          round
          class="btn-menu-header"
          @click="toggleLeftDrawer"
          aria-label="Menu"
          icon="menu"
        />

        <q-toolbar-title v-if="$q.screen.gt.xs" shrink class="marca-header row items-center no-wrap">
          <q-avatar :size="$q.screen.width < 860 ? '30px' : '38px'">
            <img src="/favicon.ico" />
          </q-avatar>
          <span class="marca-texto text-white q-ml-sm">FinanMap</span>
        </q-toolbar-title>
        <q-toolbar-title v-else class="titulo-tela-mobile text-weight-medium ellipsis">
          {{ tituloTela }}
        </q-toolbar-title>
        <q-space v-if="$q.screen.gt.xs" />

        <!-- Seletor de Contexto de Compartilhamento -->
        <ContextoSelector class="contexto-selector-header" />

        <DateDisplay v-if="$q.screen.gt.xs" />

        <div class="acoes-header row items-center no-wrap">
          <q-btn round dense flat color="grey-4" class="btn-acao-header" @click="themeStore.toggleTheme()">
            <q-icon
              :name="themeStore.isDark ? 'light_mode' : 'dark_mode'"
              :size="$q.screen.xs ? '21px' : '25px'"
            />
            <q-tooltip>{{ themeStore.isDark ? 'Modo Claro' : 'Modo Escuro' }}</q-tooltip>
          </q-btn>
          <q-btn
            round
            dense
            flat
            color="grey-4"
            class="btn-acao-header"
            @click="() => (abrirModalConfig = !abrirModalConfig)"
          >
            <q-icon name="settings" :size="$q.screen.xs ? '21px' : '25px'" />
            <q-tooltip>Configurações</q-tooltip>
          </q-btn>
          <q-btn round flat :dense="$q.screen.xs" class="btn-avatar-header">
            <UserAvatar
              :avatar-id="usuarioStore.avatarId"
              :size="$q.screen.xs ? '26px' : '32px'"
              alt="Avatar do usuário"
            />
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
      v-if="drawerOverlayAberto"
      class="drawer-backdrop-overlay"
      data-testid="drawer-backdrop"
      @click="recolherDrawer"
    ></div>

    <q-drawer
      :model-value="drawerEstado.aberto"
      :mini="drawerMini"
      :mini-to-overlay="drawerEstado.miniToOverlay"
      :mini-width="72"
      behavior="desktop"
      :overlay="faixaViewport === 'mobile'"
      :class="themeStore.isDark ? 'bg-dark' : 'bg-grey-1'"
      :width="$q.screen.gt.xs ? 300 : 260"
      @update:model-value="aoAtualizarDrawer"
    >
      <q-scroll-area
        class="menu-scroll"
        :horizontal-thumb-style="{ display: 'none' }"
        :horizontal-bar-style="{ display: 'none' }"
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
            @click="recolherDrawer"
          >
            <q-item-section avatar>
              <q-avatar :icon="item.icon" />
              <q-tooltip v-if="drawerMini" anchor="center right" self="center left" :offset="[8, 0]">
                {{ item.label }}
              </q-tooltip>
            </q-item-section>
            <q-item-section v-if="!drawerMini">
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
        <div v-if="drawerMini" class="column items-center justify-center fit">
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

      <q-page-container>
        <div
          class="page-content-shell"
          :class="{ 'conteudo-com-dock': compartilhamentoStore.emModoCompartilhado }"
        >
          <router-view :key="compartilhamentoStore.contextoAtivo?.proprietarioId || 'meus-dados'" />
        </div>
      </q-page-container>

      <ModoCompartilhadoDock :drawer-offset="drawerOffsetPx" />

    <ModalConfiguracoes v-model:model-value="abrirModalConfig" />
  </q-layout>
</template>

<script setup lang="ts">
import ModalConfiguracoes from 'src/components/Configuracoes/ModalConfiguracoes.vue';
import DateDisplay from 'src/components/DateDisplay.vue';
import ContextoSelector from 'src/components/Compartilhamento/ContextoSelector.vue';
import ModoCompartilhadoDock from 'src/components/Compartilhamento/ModoCompartilhadoDock.vue';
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
import { useUsuarioPreferenciasStore } from 'src/stores/usuario-preferencias-store';
import UsuarioService from 'src/services/UsuarioService';
import { sessionManager } from 'src/services/SessionManager';
import UserAvatar from 'src/components/UserAvatar.vue';

const themeStore = useThemeStore();
const compartilhamentoStore = useCompartilhamentoStore();
const usuarioStore = useEmailStore();
const usuarioPreferenciasStore = useUsuarioPreferenciasStore();

const $q = useQuasar();
const faixaViewport = computed(() => obterFaixaViewport($q.screen.width));
const drawerEstado = ref(obterEstadoPadraoDrawer(faixaViewport.value));
const drawerMini = computed(() => drawerEstado.value.mini);
const drawerOverlayAberto = computed(
  () =>
    (faixaViewport.value === 'tablet' && !drawerMini.value) ||
    (faixaViewport.value === 'mobile' && drawerEstado.value.aberto),
);
const alturaCabecalhoDrawer = computed(() => (drawerMini.value ? 64 : 150));
const drawerOffsetPx = computed(() => {
  if (faixaViewport.value === 'mobile') return 0;
  if (faixaViewport.value === 'tablet' || drawerMini.value) return 72;
  return 300;
});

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
.btn-menu-header {
  flex-shrink: 0;
}

.marca-header {
  flex-shrink: 0;
  padding: 0 8px;
}

.marca-texto {
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
}

.titulo-tela-mobile {
  flex: 1 1 0%;
  min-width: 0;
  padding: 0 2px 0 4px;
  font-size: 0.875rem;
  line-height: 1.2;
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

.menu-list .menu-title.menu-mini {
  width: 48px;
  min-height: 48px;
  margin: 6px auto;
  padding: 0;
  border-radius: 14px;
  justify-content: center;
}

.menu-list .menu-title.menu-mini :deep(.q-item__section--avatar) {
  min-width: 0;
  width: 100%;
  padding: 0;
  align-items: center;
  justify-content: center;
}
.menu-scroll :deep(.q-scrollarea__content) {
  width: 100%;
  overflow-x: hidden;
}

.drawer-backdrop-overlay {
  position: fixed;
  inset: 60px 0 0 0;
  z-index: 999;
  background: rgba(0, 0, 0, 0.4);
}

.contexto-selector-header {
  margin: 0 8px;
  min-width: 0;
  flex-shrink: 1;
}

.acoes-header {
  gap: 8px;
  flex-shrink: 0;
}

@media (min-width: 600px) and (max-width: 859px) {
  .toolbar-header {
    padding: 0 8px;
  }

  .marca-header {
    padding: 0 6px;
  }

  .marca-texto {
    font-size: 1rem;
    margin-left: 6px;
  }

  .contexto-selector-header {
    margin: 0 4px;
  }

  .acoes-header {
    gap: 2px;
  }
}

@media (max-width: 599px) {
  .toolbar-header {
    padding: 0 4px;
  }

  .btn-menu-header {
    min-width: 30px;
    min-height: 34px;
    padding: 0;
  }

  .titulo-tela-mobile {
    font-size: 0.8125rem;
  }

  .contexto-selector-header {
    margin: 0 2px;
  }

  .acoes-header {
    gap: 0;
  }

  .btn-acao-header {
    min-width: 30px;
    min-height: 34px;
    padding: 0;
  }

  .btn-avatar-header {
    min-width: 30px;
    min-height: 34px;
    padding: 2px;
  }
}
</style>
<style lang="sass" scoped>
.menu-list .q-item
  border-radius: 0 32px 32px 0
</style>
