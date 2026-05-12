export type PerfilUsuario = 'ADMIN' | 'PROFESSOR' | 'ESTAGIARIO' | 'COORDENACAO' | 'MEMBRO TECNICO';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  cargo: string;
  ativo: boolean;
  matricula?: string;
  telefone?: string;
  fotoUrl?: string;
  ultimoAcesso?: string;
  turmas?: any[];
  cursoCoordenado?: any;

  nomeArquivoOriginal?: string;
  caminhoArquivo?: string;
  tipoArquivo?: string;
}
