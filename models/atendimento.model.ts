export interface Atendimento {
  id: number;
  dataHora: string;
  status: 'AGENDADO' | 'REALIZADO' | 'CANCELADO' | 'FALTA_JUSTIFICADA' | 'FALTA_INJUSTIFICADA';
  descricao?: string;
  observacoes?: string;
  privado?: boolean;

  nomeAluno?: string;
  nomeProfissional?: string;
  nomeTipoAtendimento?: string;
  nomesResponsaveis?: string[];

  ativo?: boolean;
  nomeArquivoOriginal?: string;
  caminhoArquivo?: string;
  tipoArquivo?: string;
}

export interface AtendimentoInsert {
  data: string;
  horario?: string;
  alunoId: number;
  tipoAtendimentoId: number;
  observacoes?: string;
  privado?: boolean;
  responsaveisIds: number[];
  status: 'AGENDADO' | 'REALIZADO' | 'CANCELADO' | 'FALTA_JUSTIFICADA' | 'FALTA_INJUSTIFICADA';

  file?: File;
}
