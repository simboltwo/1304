package com.naapi.api.entities;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "tb_laudos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Laudo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String titulo;

    @Column(columnDefinition = "TEXT")
    private String descricao;

    private LocalDate dataEmissao;

    private String nomeArquivoOriginal;
    private String caminhoArquivo;
    private String tipoArquivo;

    @ManyToOne
    @JoinColumn(name = "aluno_id", nullable = false)
    private Aluno aluno;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Laudo laudo = (Laudo) o;
        return java.util.Objects.equals(id, laudo.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Column(nullable = false)
    @Builder.Default
    private boolean ativo = true;
}