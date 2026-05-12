package com.naapi.api.dtos;

public record UsuarioUpdateDTO(
    String nome,
    String email,
    String cargo,
    Boolean ativo,
    String matricula,
    String telefone,
    String senha
) {}
