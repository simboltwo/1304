package com.naapi.api.dtos;

import com.naapi.api.enums.StatusAluno;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;

@Data
@NoArgsConstructor 
@AllArgsConstructor
public class AlunoCreateDTO {
    @NotBlank(message = "Nome é obrigatório")
    private String nome;

    @NotBlank(message = "Matrícula é obrigatória")
    private String matricula;

    private String email;
    private String cpf;
    private LocalDate dataNascimento;
    private String telefone;
    private String enderecoResidencialCompleto;

    private String semestreIngresso;
    private String tipoAluno;
    private Integer anoIngresso;
    private String periodoAtual;
    private String turno;
    private String serieAtual;
    private Long cursoSecundarioId;

    @NotNull(message = "O ID do curso é obrigatório")
    private Long cursoId;

    private StatusAluno status;
}
