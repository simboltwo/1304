package com.naapi.api.entities;

import com.naapi.api.enums.Modalidade;
import com.naapi.api.enums.SituacaoTurma;
import com.naapi.api.enums.TipoTurma;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

@Entity
@Table(name = "tb_turmas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Turma {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(length = 50)
    private String horario;

    private Integer ano;


    @Column(length = 20)
    private String turno;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_turma", length = 20)
    @Builder.Default
    private TipoTurma tipoTurma = TipoTurma.GRADUACAO;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    @Builder.Default
    private Modalidade modalidade = Modalidade.PRESENCIAL;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    @Builder.Default
    private SituacaoTurma situacao = SituacaoTurma.ABERTA;

    @Column(length = 100)
    private String local;

    @Column(length = 60)
    private String codigo;

    private LocalDate periodoInicio;

    private LocalDate periodoFim;

    @Column(nullable = false)
    @Builder.Default
    private boolean ativo = true;

        @ManyToMany(fetch = FetchType.LAZY)
        @JoinTable(
            name = "tb_turmas_cursos",
            joinColumns = @JoinColumn(name = "turma_id"),
            inverseJoinColumns = @JoinColumn(name = "curso_id")
        )
        @Builder.Default
        private Set<Curso> cursos = new HashSet<>();

    
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "tb_turmas_professores",
            joinColumns = @JoinColumn(name = "turma_id"),
            inverseJoinColumns = @JoinColumn(name = "professor_id")
    )
    @Builder.Default
    private Set<Usuario> professores = new HashSet<>();

    @ManyToMany(mappedBy = "turmas", fetch = FetchType.EAGER)
    @Builder.Default
    private Set<Aluno> alunos = new HashSet<>();

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || !(o instanceof Turma)) return false;
        Turma turma = (Turma) o;
        return getId() != null && Objects.equals(getId(), turma.getId());
    }

    @Override
    public int hashCode() {
        return 31;
    }
}
