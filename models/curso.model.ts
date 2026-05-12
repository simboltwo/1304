export interface Curso {
  id: number;
  nome: string;
  descricao?: string;
  ativo?: boolean;
  coordenadorId?: number;
  tipoCurso?: 'GRADUACAO' | 'TECNICO' | string;
  codigoInep?: string;
  codigoCefet?: string;
  modalidade?: 'PRESENCIAL' | 'REMOTO' | 'A_DISTANCIA' | 'SEMI_PRESENCIAL' | string;
  series?: number[];

}
