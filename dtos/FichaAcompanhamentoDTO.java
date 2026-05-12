package com.naapi.api.dtos;

import com.naapi.api.entities.FichaAcompanhamentoIndividual;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FichaAcompanhamentoDTO {
    private Long id;
    private Long alunoId;
    private String respostasJson;
    private Boolean consentimentoLgpd;
    private String tipoAlunoSnapshot;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public FichaAcompanhamentoDTO(FichaAcompanhamentoIndividual entity) {
        this.id = entity.getId();
        this.alunoId = entity.getAluno() != null ? entity.getAluno().getId() : null;
        this.respostasJson = entity.getRespostasJson();
        this.consentimentoLgpd = entity.getConsentimentoLgpd();
        this.tipoAlunoSnapshot = entity.getTipoAlunoSnapshot();
        this.createdAt = entity.getCreatedAt();
        this.updatedAt = entity.getUpdatedAt();
    }
}
