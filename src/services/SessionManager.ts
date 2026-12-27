import { getActivePinia } from 'pinia';
import { obterAuthService, type LoginResult } from './AuthService';
import { useEmailStore } from 'src/stores/UserEmail-Store';
import { useGerenciamentoMensalStore } from 'src/stores/GerenciamentoMensal-store';
import { useCompartilhamentoStore } from 'src/stores/compartilhamento-store';
import { useDashboardStore } from 'src/stores/dashboardStore';

/**
 * Chaves de sessão mantidas no localStorage.
 * A preferência visual `theme` é preservada propositalmente no logout.
 */
export const SESSION_STORAGE_KEYS = [
  'token',
  'refreshToken',
  'userName',
  'userEmail',
  'proprietarioIdAtivo',
] as const;

export interface ClearSessionOptions {
  redirectToLogin?: boolean;
  notifyBackend?: boolean;
}

interface RenewalLifecycleHandlers {
  start?: () => void;
  stop?: () => void;
}

/**
 * Retorna a URL da página de login respeitando o modo hash da SPA.
 * Aceita tanto `LOGIN_URL` quanto a variável legada `lOGIN_URL`.
 */
export function getLoginUrl(): string {
  return process.env.LOGIN_URL || process.env.lOGIN_URL || '/#/login';
}

/**
 * Gerenciador centralizado do ciclo de vida da sessão (única fonte de verdade).
 * Mantém o controle de renovação via callbacks registrados para evitar
 * dependência circular com `TokenRenewalService`.
 */
class SessionManager {
  private static instance: SessionManager | null = null;
  private startRenewalCallback: (() => void) | null = null;
  private stopRenewalCallback: (() => void) | null = null;
  private resetHandlers: Array<() => void> = [];

  private constructor() {
    // Construtor privado para padrão Singleton
  }

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  /**
   * Registra callbacks de início e parada do serviço de renovação de token.
   */
  public registerRenewalHandlers(handlers: RenewalLifecycleHandlers): void {
    if (handlers.start) {
      this.startRenewalCallback = handlers.start;
    }
    if (handlers.stop) {
      this.stopRenewalCallback = handlers.stop;
    }
  }

  /**
   * Registra uma store para ser resetada junto com a sessão (clearSession/startSession).
   * Evita que o SessionManager importe stores que dependem de services do AxiosHelper.
   */
  public registerResetHandler(handler: () => void): void {
    if (!this.resetHandlers.includes(handler)) {
      this.resetHandlers.push(handler);
    }
  }

  /**
   * Retorna a URL de login configurada.
   */
  public getLoginUrl(): string {
    return getLoginUrl();
  }

  /**
   * Inicia uma nova sessão limpa, removendo qualquer contexto residual de
   * sessões anteriores antes de gravar os novos tokens e iniciar a renovação.
   */
  public startSession(result: LoginResult, email: string): void {
    localStorage.removeItem('proprietarioIdAtivo');
    this.resetStores();

    localStorage.setItem('token', result.token);
    localStorage.setItem('refreshToken', result.refreshToken);
    localStorage.setItem('userName', result.nomeUsuario);
    localStorage.setItem('userEmail', email);

    this.startRenewalCallback?.();
  }

  /**
   * Encerra a sessão atual de forma consistente: notifica o backend (opcional,
   * best-effort), interrompe renovação automática, limpa as chaves de sessão
   * (preservando `theme`), reseta as stores Pinia e redireciona (opcional).
   */
  public clearSession(options: ClearSessionOptions = {}): void {
    const token = localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refreshToken');

    if (options.notifyBackend && (token || refreshToken)) {
      void obterAuthService().logout(refreshToken, token);
    }

    this.stopRenewalCallback?.();

    for (const key of SESSION_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }

    this.resetStores();

    if (options.redirectToLogin) {
      window.location.href = getLoginUrl();
    }
  }

  /**
   * Reseta todas as stores com dados de sessão/usuário, verificando se o Pinia
   * já está ativo para operar com segurança em qualquer ponto do bootstrap.
   */
  private resetStores(): void {
    if (!getActivePinia()) {
      return;
    }

    useEmailStore().clearUser();

    const gerenciamentoMensalStore = useGerenciamentoMensalStore();
    gerenciamentoMensalStore.clearAcumuladoMensal();
    gerenciamentoMensalStore.atualizaParaDataAtual();

    useCompartilhamentoStore().reset();
    useDashboardStore().reset();

    for (const resetHandler of this.resetHandlers) {
      resetHandler();
    }
  }
}

export const sessionManager = SessionManager.getInstance();
