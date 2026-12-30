import { defineStore } from 'pinia';
import { ref } from 'vue';
import UsuarioService from 'src/services/UsuarioService';
import { sessionManager } from 'src/services/SessionManager';

export const useUsuarioPreferenciasStore = defineStore('usuario-preferencias', () => {
  const permitirMarcarComoPagaEmMesesFuturos = ref(false);
  const carregando = ref(false);
  const salvando = ref(false);

  // Cada carga/atualização recebe uma versão; reset() avança a versão para que
  // respostas de uma sessão encerrada não contaminem o próximo usuário.
  let versao = 0;

  async function carregarPreferencias(): Promise<void> {
    const minhaVersao = ++versao;
    carregando.value = true;

    try {
      const configuracao = await UsuarioService.obterConfiguracaoDespesa();
      if (minhaVersao !== versao) return;
      permitirMarcarComoPagaEmMesesFuturos.value =
        configuracao.permitirMarcarComoPagaEmMesesFuturos === true;
    } catch {
      // O service já notifica o erro; mantém o padrão desligado.
      if (minhaVersao !== versao) return;
      permitirMarcarComoPagaEmMesesFuturos.value = false;
    } finally {
      if (minhaVersao === versao) {
        carregando.value = false;
      }
    }
  }

  async function atualizarPermitirMarcarComoPagaEmMesesFuturos(valor: boolean): Promise<boolean> {
    const minhaVersao = ++versao;
    salvando.value = true;

    try {
      await UsuarioService.atualizarConfiguracaoDespesa(valor);
      if (minhaVersao !== versao) return false;
      permitirMarcarComoPagaEmMesesFuturos.value = valor;
      return true;
    } catch {
      // O service já notifica o erro; mantém o valor anterior.
      return false;
    } finally {
      if (minhaVersao === versao) {
        salvando.value = false;
      }
    }
  }

  function reset(): void {
    versao++;
    permitirMarcarComoPagaEmMesesFuturos.value = false;
    carregando.value = false;
    salvando.value = false;
  }

  sessionManager.registerResetHandler(reset);

  return {
    permitirMarcarComoPagaEmMesesFuturos,
    carregando,
    salvando,
    carregarPreferencias,
    atualizarPermitirMarcarComoPagaEmMesesFuturos,
    reset,
  };
});
