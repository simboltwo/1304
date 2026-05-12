package com.naapi.api.dtos;

import com.naapi.api.entities.Disciplina;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DisciplinaDTO {
    private Long id;

    @NotBlank(message = "O nome da disciplina é obrigatório")
    private String nome;

    public DisciplinaDTO(Disciplina entity) {
        this.id = entity.getId();
        this.nome = entity.getNome();
    }
}