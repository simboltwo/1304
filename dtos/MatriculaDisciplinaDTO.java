package com.naapi.api.dtos;

import com.naapi.api.entities.MatriculaDisciplina;
import com.naapi.api.enums.StatusDisciplina;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MatriculaDisciplinaDTO {

    private Long id;
    private Long alunoId;
    private Long disciplinaId;
    
    private String nomeAluno;
    private String nomeDisciplina;

    private StatusDisciplina status;
    private String observacoes;

    public MatriculaDisciplinaDTO(
        MatriculaDisciplina entity
    ) {
        this.id = entity.getId();
        if(entity.getAluno() != null) {
            this.alunoId = entity.getAluno().getId();
            this.nomeAluno = entity.getAluno().getNome();
        }
        if(entity.getDisciplina() != null) {
            this.disciplinaId = entity.getDisciplina().getId();
            this.nomeDisciplina = entity.getDisciplina().getNome();
        }
        this.status = entity.getStatus();
        this.observacoes = entity.getObservacoes();
    }
}