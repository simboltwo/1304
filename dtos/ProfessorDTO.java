package com.naapi.api.dtos;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ProfessorDTO(
    @JsonProperty("nome") String nome,
    @JsonProperty("email") String email,
    @JsonProperty("foto") String foto
) {}