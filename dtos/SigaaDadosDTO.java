package com.naapi.api.dtos;

import java.util.List;

public record SigaaDadosDTO(
    String disciplina,
    String codigo,
    String semestre,
    String horario,
    ProfessorDTO professor,
    List<AlunoSigaaDTO> alunos
) {}