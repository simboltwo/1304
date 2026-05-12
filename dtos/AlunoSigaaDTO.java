package com.naapi.api.dtos;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AlunoSigaaDTO(
    String matricula,
    String nome,
    String curso,
    String status,
    String email
) {}