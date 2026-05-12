export interface CursoDTO {
  id: number;
  nome: string;
  tipoCurso?: 'GRADUACAO' | 'TECNICO' | string;
  codigoInep?: string;
  codigoCefet?: string;
  modalidade?: 'PRESENCIAL' | 'REMOTO' | 'A_DISTANCIA' | 'SEMI_PRESENCIAL' | string;
  series?: number[];
}
