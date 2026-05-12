export interface RegisterDTO {
  nome: string;
  email: string;
  senha?: string;
  cargo: string;
  matricula?: string;
  telefone?: string;
  ativo?: boolean;
  cursoId?: number;
}
