package com.naapi.api.dtos;

import com.naapi.api.entities.Parentesco;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ParentescoDTO {

    private Long id;

    @NotBlank(message = "A descrição do parentesco é obrigatória")
    private String descricao;

    public ParentescoDTO(Parentesco entity) {
        this.id = entity.getId();
        this.descricao = entity.getDescricao();
    }
}