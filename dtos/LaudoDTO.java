package com.naapi.api.dtos;

import com.naapi.api.entities.Laudo;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LaudoDTO {

    private Long id;
    private String titulo;
    private String descricao;
    private LocalDate dataEmissao;
    
    private String nomeArquivo;
    private String tipoArquivo;
    
    private Long alunoId;
    private String nomeAluno;

    public LaudoDTO(Laudo entity) {
        this.id = entity.getId();
        this.titulo = entity.getTitulo();
        this.descricao = entity.getDescricao(); 
        this.dataEmissao = entity.getDataEmissao();
        
        this.nomeArquivo = entity.getNomeArquivoOriginal();
        this.tipoArquivo = entity.getTipoArquivo();

        if (entity.getAluno() != null) {
            this.alunoId = entity.getAluno().getId();
            this.nomeAluno = entity.getAluno().getNome();
        }
    }
}