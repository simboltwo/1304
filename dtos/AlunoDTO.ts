import { CursoDTO } from './CursoDTO';
import { DiagnosticoDTO } from './DiagnosticoDTO';

export interface ResponsavelDTO {
  nome: string;
  parentesco: string;
  telefone: string;
  email?: string;
}

export interface AlunoDTO {
  id: number;
  nome: string;
  matricula: string;
  cpf?: string;
  email?: string;
  telefone?: string;
  dataNascimento?: string;
  enderecoResidencialCompleto?: string;

  turmas?: string[];

  semestreIngresso?: string;
  tipoAluno?: 'GRADUACAO' | 'TECNICO' | string;
  anoIngresso?: number;
  periodoAtual?: string;
  semestre?: string;
  turno?: string;
  serieAtual?: string;
  cursoSecundarioId?: number;
  nomeCursoSecundario?: string;

  status?: string;
  cursoId?: number;
  nomeCurso?: string;
  curso?: CursoDTO;

  emAcompanhamento?: boolean;
  prioridade?: string;
  nomeAssistente?: string;
  nomeMembroNaapi?: string;
  nomeTipoAtendimento?: string;

  processoSipac?: string;
  dataLaudo?: string;
  realizaProvaOutroEspaco?: boolean;
  adaptacoesNecessarias?: string;
  necessidadesRelatorio?: string;
  anotacoesNaapi?: string;
  possuiPei?: boolean;

  paisAutorizadosBuscar?: boolean;
  listaResponsaveis?: ResponsavelDTO[];

  diagnosticos?: DiagnosticoDTO[];
  laudos?: any[];
  planosPei?: any[];

  dataIngresso?: string;
  foto?: string;
}

export interface AlunoCreateDTO {
  nome: string;
  matricula: string;
  cpf?: string;
  email?: string;
  telefone?: string;
  dataNascimento?: string;
  enderecoResidencialCompleto?: string;
  tipoAluno?: 'GRADUACAO' | 'TECNICO' | string;
  anoIngresso?: number;
  periodoAtual?: string;
  semestre?: string;
  turno?: string;
  serieAtual?: string;
  cursoId: number;
  diagnosticosIds?: number[];
}

export interface AlunoInsertDTO {
  nome: string;
  matricula: string;
  cpf?: string;
  email?: string;
  telefone?: string;
  dataNascimento?: string;
  enderecoResidencialCompleto?: string;
  tipoAluno?: 'GRADUACAO' | 'TECNICO' | string;
  anoIngresso?: number;
  periodoAtual?: string;
  semestre?: string;
  turno?: string;
  serieAtual?: string;
  cursoId: number;
}
