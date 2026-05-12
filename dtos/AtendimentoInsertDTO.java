package com.naapi.api.dtos;

import com.naapi.api.enums.StatusAtendimento;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Data
@NoArgsConstructor
public class AtendimentoInsertDTO {

    @NotNull(message = "A data é obrigatória")
    private LocalDate data;

    private LocalTime horario;

    @NotNull(message = "O ID do Aluno é obrigatório")
    private Long alunoId;

    @NotNull(message = "O ID do Tipo de Atendimento é obrigatório")
    private Long tipoAtendimentoId;

    private String observacoes;
    
    private String descricao;

    private Boolean privado;

    private StatusAtendimento status;
    
    private List<Long> responsaveisIds;
}
