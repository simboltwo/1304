export interface Pei {
  id: number;
  alunoId: number;
  nomeAluno?: string;

  habilidades?: string;
  dificuldades?: string;
  objetivosCurtoPrazo?: string;
  objetivosLongoPrazo?: string;
  metodologias?: string;
  recursos?: string;
  avaliacao?: string;

  dataElaboracao?: string;
  dataRevisao?: string;
  status?: string;
  dataCriacao?: string;

  ativo?: boolean;
  nomeArquivoOriginal?: string;
  caminhoArquivo?: string;
  tipoArquivo?: string;
}
