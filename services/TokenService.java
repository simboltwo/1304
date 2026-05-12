package com.naapi.api.services;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTCreator;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTCreationException;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.naapi.api.entities.Usuario;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;

@Service
public class TokenService {

    @Value("${api.security.token.secret}")
    private String secret;

    public String generateToken(Usuario usuario) {
        try {
            Algorithm algorithm = Algorithm.HMAC256(secret);
            
            String cargoParaOToken = "";
            
            if (usuario.getCargos() != null && !usuario.getCargos().isEmpty()) {
                cargoParaOToken = usuario.getCargos().stream()
                        .map(cargo -> cargo.getAuthority())
                        .findFirst()
                        .orElse("");
            } 
            
            if (cargoParaOToken.isEmpty() && usuario.getCargo() != null) {
                cargoParaOToken = usuario.getCargo();
            }

            
            JWTCreator.Builder tokenBuilder = JWT.create()
                    .withIssuer("naapi-api")
                    .withSubject(usuario.getEmail())
                    .withClaim("id", usuario.getId())
                    .withClaim("nome", usuario.getNome())
                    .withClaim("cargo", cargoParaOToken);

            
            if (usuario.getCursoCoordenado() != null) {
                Map<String, Object> cursoData = new HashMap<>();
                cursoData.put("id", usuario.getCursoCoordenado().getId());
                cursoData.put("nome", usuario.getCursoCoordenado().getNome());
                
                
                tokenBuilder.withClaim("cursoCoordenado", cursoData);
            }

            
            return tokenBuilder
                    .withExpiresAt(genExpirationDate())
                    .sign(algorithm);
            
        } catch (JWTCreationException exception) {
            throw new RuntimeException("Erro ao gerar token JWT", exception);
        }
    }

    public String validateToken(String token) {
        try {
            Algorithm algorithm = Algorithm.HMAC256(secret);
            return JWT.require(algorithm)
                    .withIssuer("naapi-api")
                    .build()
                    .verify(token)
                    .getSubject();
        } catch (JWTVerificationException exception) {
            return "";
        }
    }

    private Instant genExpirationDate() {
        return LocalDateTime.now().plusHours(2).toInstant(ZoneOffset.of("-03:00"));
    }
}