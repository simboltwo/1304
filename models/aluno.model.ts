export interface Curso {
  id: number;
  nome: string;
}

export interface Turma {
  id: number;
  nome: string;
  ano?: number;
  semestre?: number;
}

export interface Responsavel {
  nome: string;
  parentesco: string;
  telefone: string;
  email?: string;
}

export interface Diagnostico {
  id: number;
  nome: string;
  sigla?: string;
  cid?: string;
}

export interface Laudo {
  id: number;
  nomeArquivo: string;
  nomeArquivoOriginal?: string;
  titulo: string;
  descricao?: string;
  dataEmissao?: string;
  tipoArquivo?: string;
  ativo?: boolean;
  status?: string;
}

export interface Pei {
  id: number;
  dataCriacao: string;
  status: string;
  dataElaboracao?: string;
  dataRevisao?: string;
  nomeArquivo?: string;
}

export interface HistoricoCurso {
  id: number;
  nomeCurso: string;
  dataInicio: string;
  dataFim?: string;
  status: string;
  curso?: Curso;
  motivoSaida?: string;
}

export interface Aluno {
  id?: number;
  nome: string;
  matricula: string;
  email?: string;
  contato?: string;
  cpf?: string;
  dataNascimento?: string;
  telefone?: string;
  enderecoResidencialCompleto?: string;

  foto?: string;
  fotoUrl?: string;

  semestreIngresso?: string;
  tipoAluno?: 'GRADUACAO' | 'TECNICO' | string;
  anoIngresso?: number;
  periodoAtual?: string;
  semestre?: string;
  turno?: string;
  serieAtual?: string;

  cursoId?: number;
  curso?: Curso;
  nomeCurso?: string;

  cursoSecundarioId?: number;
  cursoSecundario?: Curso;
  nomeCursoSecundario?: string;

  status?: string;

  paisAutorizadosBuscar?: boolean;
  listaResponsaveis?: Responsavel[];

  turmasIds?: number[];

  turmas?: Turma[] | string[] | any[];
  turma?: Turma;

  historicoCursos?: HistoricoCurso[];

  emAcompanhamento?: boolean;
  prioridade?: 'BAIXA' | 'MEDIA' | 'ALTA' | string;

  assistenteId?: number;
  assistente?: any;
  nomeAssistente?: string;

  membroNaapiId?: number;
  membroNaapi?: any;
  nomeMembroNaapi?: string;

  tipoAtendimentoId?: number;
  tipoAtendimento?: any;
  nomeTipoAtendimento?: string;

  processoSipac?: string;
  dataLaudo?: string;
  realizaProvaOutroEspaco?: boolean;
  possuiPei?: boolean;

  adaptacoesNecessarias?: string;
  necessidadesRelatorio?: string;
  anotacoesNaapi?: string;
  observacoes?: string;

  laudos?: Laudo[];
  planosPei?: Pei[];

  diagnosticosIds?: number[];
  diagnosticos?: Diagnostico[];
}
