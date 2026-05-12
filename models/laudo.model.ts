export interface Laudo {
  id?: number;
  titulo: string;
  descricao?: string;
  dataEmissao?: string;
  alunoId: number;
  nomeAluno?: string;
  ativo?: boolean;

  nomeArquivoOriginal?: string;
  caminhoArquivo?: string;
  tipoArquivo?: string;
}
