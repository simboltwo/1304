export interface AtendimentoDTO {
  id: number;
  dataHora: string;
  dataHoraConclusao?: string;
  status: 'AGENDADO' | 'REALIZADO' | 'CANCELADO' | 'FALTA_JUSTIFICADA' | 'FALTA_INJUSTIFICADA';
  descricao?: string;
  observacoes?: string;
  privado?: boolean;

  alunoId?: number;
  nomeAluno?: string;
  nomeProfissional?: string;
  nomeTipoAtendimento?: string;
  tipoAtendimentoId?: number;

  nomeArquivo?: string;
  nomeArquivoOriginal?: string;

  responsaveis?: { id: number; nome: string; email: string }[];
}
