export interface Responsavel {
  nome: string;
  parentesco: string;
  telefone: string;
  email?: string;

  nomeArquivoOriginal?: string;
  caminhoArquivo?: string;
  tipoArquivo?: string;
}
