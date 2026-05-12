package com.naapi.api.dtos;

import com.naapi.api.entities.Curso;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CursoDTO {

    private Long id;

    @NotBlank(message = "O nome do curso é obrigatório")
    private String nome;
    private String tipoCurso;
    private String codigoInep;
    private String codigoCefet;
    private String modalidade;
    public CursoDTO(Curso entity) {
        this.id = entity.getId();
        this.nome = entity.getNome();
        this.tipoCurso = entity.getTipoCurso();
        this.codigoInep = entity.getCodigoInep();
        this.codigoCefet = entity.getCodigoCefet();
        this.modalidade = entity.getModalidade() != null ? entity.getModalidade().name() : null;
        
    }
}