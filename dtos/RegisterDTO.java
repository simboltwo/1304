package com.naapi.api.dtos;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record RegisterDTO(
    @NotBlank String nome,
    @NotBlank @Email String email,
    @NotBlank String senha,
    String matricula,
    String telefone,
    String cargo,
    Long cursoId
) {}