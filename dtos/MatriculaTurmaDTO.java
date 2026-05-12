package com.naapi.api.dtos;

import com.naapi.api.entities.MatriculaTurma;
import com.naapi.api.enums.StatusMatriculaTurma;

public record MatriculaTurmaDTO(
    Long alunoId,
    String nomeAluno,
    String matricula,
    StatusMatriculaTurma status,
    boolean emDependencia
) {
    public MatriculaTurmaDTO(MatriculaTurma entity) {
        this(
            entity.getAluno().getId(),
            entity.getAluno().getNome(),
            entity.getAluno().getMatricula(),
            entity.getStatus(),
            entity.isEmDependencia()
        );
    }
}
