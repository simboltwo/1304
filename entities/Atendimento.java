package com.naapi.api.entities;

import com.naapi.api.enums.StatusAtendimento;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "tb_atendimentos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Atendimento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, name = "data_hora")
    private LocalDateTime dataHora;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusAtendimento status;

    @Lob
    @Column(columnDefinition = "TEXT") 
    private String descricao;

    @Column(columnDefinition = "TEXT")
    private String observacoes;
    
    private Boolean privado;

    private String nomeArquivoOriginal;
    private String caminhoArquivo;
    private String tipoArquivo;
    
    @Column(name = "data_hora_conclusao")
    private LocalDateTime dataHoraConclusao;

    @ManyToOne
    @JoinColumn(name = "aluno_id", nullable = false)
    private Aluno aluno;

    @ManyToOne
    @JoinColumn(name = "profissional_id", nullable = false)
    private Usuario profissional;

    @ManyToOne
    @JoinColumn(name = "tipo_atendimento_id", nullable = false)
    private TipoAtendimento tipoAtendimento;
    
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "tb_atendimento_responsaveis",
        joinColumns = @JoinColumn(name = "atendimento_id"),
        inverseJoinColumns = @JoinColumn(name = "usuario_id")
    )
    @Builder.Default
    private Set<Usuario> responsaveis = new HashSet<>();

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Atendimento that = (Atendimento) o;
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
