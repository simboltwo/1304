package com.naapi.api.dtos;

import com.naapi.api.enums.StatusMatriculaTurma;

public record MatriculaTurmaRequestDTO(
    Long alunoId,
    StatusMatriculaTurma status,
    Boolean emDependencia
) {
}
