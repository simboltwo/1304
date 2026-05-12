package com.naapi.api.entities;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serializable;
import java.time.LocalDateTime;

@Entity
@Table(name = "tb_fichas_acompanhamento_individual")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FichaAcompanhamentoIndividual implements Serializable {
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aluno_id", nullable = false)
    private Aluno aluno;

    @Column(name = "respostas_json", columnDefinition = "TEXT")
    private String respostasJson;

    @Column(name = "consentimento_lgpd")
    private Boolean consentimentoLgpd;

    @Column(name = "tipo_aluno_snapshot", length = 30)
    private String tipoAlunoSnapshot;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
