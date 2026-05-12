export type TipoTurma = 'TECNICO' | 'GRADUACAO';
export type ModalidadeTurma = 'PRESENCIAL' | 'REMOTO' | 'A_DISTANCIA' | 'SEMI_PRESENCIAL';
export type SituacaoTurma = 'A_DEFINIR_DOCENTE' | 'ABERTA' | 'AGUARDANDO_HOMOLOGACAO' | 'CONSOLIDADA';

export interface TurmaDTO {
  id: number;
  nome: string;
  horario?: string;
  quantidadeAlunos?: number;
  ano?: number;
  semestre?: number;
  turno?: string;
  tipoTurma?: TipoTurma;
  modalidade?: ModalidadeTurma;
  situacao?: SituacaoTurma;
  local?: string;

  codigo?: string;
  periodoInicio?: string;
  periodoFim?: string;

  curso?: {
    id: number;
    nome: string;
  };

  professor?: {
    id: number;
    nome: string;
  };

  alunos?: any[];
}
