package com.naapi.api.dtos;

import com.naapi.api.entities.Responsavel;

public record ResponsavelDTO(
    String nome,
    String parentesco,
    String telefone,
    String email
) {
    public ResponsavelDTO(Responsavel entity) {
        this(entity.getNome(), entity.getParentesco(), entity.getTelefone(), entity.getEmail());
    }
}