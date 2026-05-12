export interface UsuarioResponseDTO {
  id: number;
  nome: string;
  email: string;
  role: string;
  ativo: boolean;
  cursoCoordenado?: any;
}
