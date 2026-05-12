package com.naapi.api.entities;

import com.naapi.api.enums.StatusMatriculaTurma;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "tb_matriculas_turma", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"aluno_id", "turma_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatriculaTurma {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "aluno_id", nullable = false)
    private Aluno aluno;

    @ManyToOne
    @JoinColumn(name = "turma_id", nullable = false)
    private Turma turma;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusMatriculaTurma status;

    @Column(name = "em_dependencia", nullable = false)
    @Builder.Default
    private boolean emDependencia = false;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        MatriculaTurma that = (MatriculaTurma) o;
        return java.util.Objects.equals(id, that.getId());
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
