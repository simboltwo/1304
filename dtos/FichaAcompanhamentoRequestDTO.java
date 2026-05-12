package com.naapi.api.dtos;

import lombok.Data;

@Data
public class FichaAcompanhamentoRequestDTO {
    private String respostasJson;
    private Boolean consentimentoLgpd;
}
