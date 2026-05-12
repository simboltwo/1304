export interface Turma {
  id: number;
  nome: string;
  anoLetivo: number;
  periodo?: string;

  cursoId: number;
  nomeCurso?: string;

  totalAlunos?: number;

  nomeArquivoOriginal?: string;
  caminhoArquivo?: string;
  tipoArquivo?: string;
}
