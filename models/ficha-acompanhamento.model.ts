export interface FichaAcompanhamento {
  id: number;
  alunoId: number;
  respostasJson: string;
  consentimentoLgpd: boolean;
  tipoAlunoSnapshot?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FichaAcompanhamentoRequest {
  respostasJson: string;
  consentimentoLgpd: boolean;
}
