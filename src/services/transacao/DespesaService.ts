import type { DespesaCreate, DespesaResult, LancarDespesaLoteDTO, AtualizarLoteDespesaDTO } from "src/Model/Transacao";
import type { ModificadorLote } from "src/Model/Transacao";
import { notificar, notificarErro } from "src/helpers/Notificacao";
import TransacaoServiceBase from "../base/TransacaoBaseService";

class DespesaService extends TransacaoServiceBase<DespesaCreate, DespesaResult> {
  constructor() {
    super("Despesas")
  }

  async getDespesasAgrupadas(id: string) {
    return this.requestWithLoading(async () => {
      const response = await this.axios.get<DespesaResult[]>(`${this.baseUrl}/agrupada/${id}`);
      return response.data;
    });
  }

  async criarEmLote(dto: LancarDespesaLoteDTO) {
    return this.requestWithLoading(async () => {
      await this.axios.post(`${this.baseUrl}/lote`, dto);
      notificar('Despesas geradas com sucesso!');
    });
  }

  async atualizarLote(id: string, dto: AtualizarLoteDespesaDTO) {
    return this.requestWithLoading(async () => {
      await this.axios.put(`${this.baseUrl}/${id}/lote`, dto);
      notificar('Despesa(s) atualizada(s) com sucesso!');
    });
  }

  async excluirLote(id: string, modificador: ModificadorLote) {
    return this.requestWithLoading(async () => {
      await this.axios.delete(`${this.baseUrl}/${id}/lote/${modificador}`);
      notificar('Despesa(s) excluída(s) com sucesso!');
    });
  }

  /** Marca a despesa como paga. Só informativo na listagem: não afeta totais. A API responde com corpo vazio. */
  async marcarPaga(id: string): Promise<void> {
    return this.requestWithLoading(async () => {
      await this.axios.post(`${this.baseUrl}/${id}/marcar-paga`);
      notificar('Despesa marcada como paga!');
    });
  }

  /** Desmarca a despesa como paga, voltando-a a pendente. A API responde com corpo vazio. */
  async desmarcarPaga(id: string): Promise<void> {
    return this.requestWithLoading(async () => {
      await this.axios.post(`${this.baseUrl}/${id}/desmarcar-paga`);
      notificar('Despesa desmarcada como paga!');
    });
  }

  /**
   * Marca várias despesas como pagas em lote, com uma chamada por despesa ao
   * mesmo endpoint de `marcarPaga` (não há endpoint de lote no back-end).
   * Usa Promise.allSettled — padrão já usado no projeto — para que a falha
   * de uma não cancele as demais. Uma única notificação no final, com a
   * contagem de sucessos e de falhas. Só informativo na listagem: não afeta
   * totais. Retorna quantas foram marcadas e quantas falharam.
   */
  async marcarPagasEmLote(ids: string[]): Promise<{ marcadas: number; falhas: number }> {
    return this.requestWithLoading(async () => {
      const resultados = await Promise.allSettled(
        ids.map((id) => this.axios.post(`${this.baseUrl}/${id}/marcar-paga`)),
      );

      const marcadas = resultados.filter((r) => r.status === 'fulfilled').length;
      const falhas = resultados.length - marcadas;

      if (marcadas === 0) {
        notificarErro('Não foi possível marcar as despesas selecionadas como pagas.');
      } else {
        const mensagemMarcadas =
          marcadas === 1
            ? '1 despesa marcada como paga!'
            : `${marcadas} despesas marcadas como pagas!`;
        notificar(
          falhas === 0
            ? mensagemMarcadas
            : `${mensagemMarcadas} ${
                falhas === 1
                  ? '1 despesa não pôde ser marcada.'
                  : `${falhas} despesas não puderam ser marcadas.`
              }`,
        );
      }

      return { marcadas, falhas };
    });
  }

}

export default function getDespesaService() {
  return new DespesaService();
}
