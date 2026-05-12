package com.naapi.api.dtos;

import com.naapi.api.entities.TipoAtendimento;
import jakarta.validation.constraints.NotBlank;

public record TipoAtendimentoDTO(
    Long id,
    
    @NotBlank(message = "O nome do tipo de atendimento é obrigatório")
    String nome
) {
    public TipoAtendimentoDTO(TipoAtendimento entity) {
        this(
            entity.getId(), 
            entity.getNome());
    }
}