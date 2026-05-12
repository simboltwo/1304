package com.naapi.api.entities;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "tb_pei")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Pei {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "aluno_id", nullable = false)
    private Aluno aluno;

    @Column(columnDefinition = "TEXT")
    private String habilidades;

    @Column(columnDefinition = "TEXT")
    private String dificuldades;

    @Column(columnDefinition = "TEXT")
    private String objetivosCurtoPrazo;

    @Column(columnDefinition = "TEXT")
    private String objetivosLongoPrazo;

    @Column(columnDefinition = "TEXT")
    private String metodologias;

    @Column(columnDefinition = "TEXT")
    private String recursos;

    @Column(columnDefinition = "TEXT")
    private String avaliacao;

    private String nomeArquivoOriginal;
    private String tipoArquivo;

    private String caminhoArquivo;

    private LocalDate dataElaboracao;
    private LocalDate dataRevisao;
    
    private String status;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Pei that = (Pei) o;
        return java.util.Objects.equals(id, that.getId());
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Column(nullable = false)
    @Builder.Default
    private boolean ativo = true;
}