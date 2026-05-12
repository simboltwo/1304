package com.naapi.api.dtos;

import com.naapi.api.enums.Prioridade;
import com.naapi.api.enums.StatusAluno;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Data
@NoArgsConstructor @AllArgsConstructor
public class AlunoInsertDTO {
    @NotBlank private String nome;
    @NotBlank private String matricula;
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

    private Boolean paisAutorizadosBuscar;
    private List<ResponsavelDTO> listaResponsaveis;

    @NotNull private Long cursoId;
    private StatusAluno status;
    private Set<Long> turmasIds;

    private Boolean emAcompanhamento;
    private Prioridade prioridade; 
    
    private Long assistenteId;
    private Long membroNaapiId;
    private Long tipoAtendimentoId;
    
    private String processoSipac;
    private LocalDate dataLaudo;
    private Boolean realizaProvaOutroEspaco;
    private String adaptacoesNecessarias;
    private String necessidadesRelatorio;
    private String anotacoesNaapi;
    
    private Boolean possuiPei;

    private Set<Long> diagnosticosIds;
}
