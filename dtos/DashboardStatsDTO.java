package com.naapi.api.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class DashboardStatsDTO {
    private long atendimentosHoje;
    
    private long alunosEmAcompanhamento; 
    
    private long atendimentosRealizados;
    private long atendimentosPendentes;
}