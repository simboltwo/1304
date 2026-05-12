export interface UsuarioUpdateDTO {
    nome: string;
    email: string;
    cargo: string;
    ativo: boolean;
    matricula: string;
    telefone: string;
    senha?: string;
    password?: string;
    senhaAtual?: string;
}
