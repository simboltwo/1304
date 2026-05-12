package com.naapi.api.dtos;

import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.Diagnostico;
import com.naapi.api.entities.Turma;
import lombok.Data;
import java.util.stream.Collectors;

@Data
public class RelatorioAlunoDTO {
    private String nomeAluno;
    private String matricula;
    private String nomeCurso;
    private String nomeTurma;
    private String listaDiagnosticos;
    private String status;

    public RelatorioAlunoDTO(Aluno aluno) {
        this.nomeAluno = aluno.getNome();
        this.matricula = aluno.getMatricula();
        
        this.nomeCurso = (aluno.getCurso() != null) ? aluno.getCurso().getNome() : "Sem Curso";
        
        if (aluno.getTurmas() != null && !aluno.getTurmas().isEmpty()) {
            this.nomeTurma = aluno.getTurmas().stream()
                    .map(Turma::getNome)
                    .collect(Collectors.joining(", "));
        } else {
            this.nomeTurma = "Sem Turma";
        }
        
        if (aluno.getDiagnosticos() != null) {
            this.listaDiagnosticos = aluno.getDiagnosticos().stream()
                    .map(Diagnostico::getNome)
                    .collect(Collectors.joining(", "));
        } else {
            this.listaDiagnosticos = "Nenhum";
        }

        this.status = (aluno.getStatus() != null) ? aluno.getStatus().toString() : "INDEFINIDO";
    }
}