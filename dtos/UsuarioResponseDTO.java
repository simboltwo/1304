package com.naapi.api.dtos;

import com.naapi.api.entities.Usuario;
import org.springframework.security.core.GrantedAuthority;

import java.util.Set;
import java.util.stream.Collectors;

public record UsuarioResponseDTO(
    Long id,
    String nome,
    String email,
    String cargo,
    boolean ativo,
    String matricula,
    String telefone,
    String fotoUrl,
    Object cursoCoordenado,
    Set<TurmaDTO> turmas
) {
    public UsuarioResponseDTO(Usuario usuario) {
        this(
            usuario.getId(),
            usuario.getNome(),
            usuario.getEmail(),
            usuario.getCargos().stream()
                .map(GrantedAuthority::getAuthority)
                .findFirst()
                .orElse("SEM_PERFIL"),
            usuario.isEnabled(),
            usuario.getMatricula(),
            usuario.getTelefone(),
            usuario.getFotoUrl(),
            usuario.getCursoCoordenado(),
            usuario.getTurmas() != null 
                ? usuario.getTurmas().stream().map(TurmaDTO::new).collect(Collectors.toSet()) 
                : Set.of()
        );
    }
}