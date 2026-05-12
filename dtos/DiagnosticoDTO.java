package com.naapi.api.dtos;

import com.naapi.api.entities.Diagnostico;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DiagnosticoDTO {

    private Long id;

    @NotBlank(message = "O nome é obrigatório")
    private String nome;

    @NotBlank(message = "O código CID é obrigatório")
    private String cid;

    private String sigla;

    public DiagnosticoDTO(Diagnostico entity) {
        this.id = entity.getId();
        this.nome = entity.getNome();
        this.cid = entity.getCid();
        this.sigla = entity.getSigla();
    }
}