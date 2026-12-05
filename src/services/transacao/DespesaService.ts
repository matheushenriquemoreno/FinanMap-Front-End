import type { DespesaCreate, DespesaResult, LancarDespesaLoteDTO, AtualizarLoteDespesaDTO } from "src/Model/Transacao";
import type { ModificadorLote } from "src/Model/Transacao";
import { notificar } from "src/helpers/Notificacao";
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

}

export default function getDespesaService() {
  return new DespesaService();
}
