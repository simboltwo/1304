package com.naapi.api.dtos;

import com.naapi.api.entities.Pei;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PeiDTO {
    private Long id;
    private Long alunoId;
    private String nomeAluno;
    
    private String habilidades;
    private String dificuldades;
    private String objetivosCurtoPrazo;
    private String objetivosLongoPrazo;
    private String metodologias;
    private String recursos;
    private String avaliacao;
    
    private String nomeArquivo; 
    private String tipoArquivo;
    
    private LocalDate dataElaboracao;
    private LocalDate dataRevisao;
    private String status;

    public PeiDTO(Pei entity) {
        this.id = entity.getId();
        if (entity.getAluno() != null) {
            this.alunoId = entity.getAluno().getId();
            this.nomeAluno = entity.getAluno().getNome();
        }
        this.habilidades = entity.getHabilidades();
        this.dificuldades = entity.getDificuldades();
        this.objetivosCurtoPrazo = entity.getObjetivosCurtoPrazo();
        this.objetivosLongoPrazo = entity.getObjetivosLongoPrazo();
        this.metodologias = entity.getMetodologias();
        this.recursos = entity.getRecursos();
        this.avaliacao = entity.getAvaliacao();
        this.nomeArquivo = entity.getNomeArquivoOriginal(); 
        
        this.tipoArquivo = entity.getTipoArquivo();
        this.dataElaboracao = entity.getDataElaboracao();
        this.dataRevisao = entity.getDataRevisao();
        this.status = entity.getStatus();
    }
}