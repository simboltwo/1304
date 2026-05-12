package com.naapi.api.dtos;

import com.naapi.api.entities.Aviso;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class AvisoDTO {
    private Long id;
    private String titulo;
    private String mensagem;
    private LocalDateTime dataCriacao;
    private String autorNome;

    public AvisoDTO(Aviso entity) {
        this.id = entity.getId();
        this.titulo = entity.getTitulo();
        this.mensagem = entity.getMensagem();
        this.dataCriacao = entity.getDataCriacao();
        this.autorNome = entity.getAutorNome();
    }
}