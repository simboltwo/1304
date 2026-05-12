package com.naapi.api.entities;

import com.naapi.api.enums.Prioridade;
import com.naapi.api.enums.StatusAluno;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "tb_alunos")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class Aluno implements Serializable {
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;
    
    @Column(unique = true, nullable = false)
    private String matricula;

    private String cpf; 
    private LocalDate dataNascimento;
    
    @Column(name = "contato")
    private String email; 
    
    private String telefone; 

    @Column(name = "endereco_residencial_completo", columnDefinition = "TEXT")
    private String enderecoResidencialCompleto;

    @Column(name = "foto_url")
    private String fotoUrl;

    @Column(nullable = false)
    @Builder.Default
    private boolean ativo = true;

    @Column(length = 10)
    private String semestreIngresso;

    @Column(name = "tipo_aluno", length = 20)
    private String tipoAluno;

    @Column(name = "ano_ingresso")
    private Integer anoIngresso;

    @Column(name = "periodo_atual", length = 20)
    private String periodoAtual;

    @Column(name = "turno", length = 20)
    private String turno;

    @Column(name = "serie_atual", length = 20)
    private String serieAtual;

    @ManyToOne
    @JoinColumn(name = "curso_secundario_id")
    private Curso cursoSecundario;

    @Builder.Default
    private Boolean paisAutorizadosBuscar = false;
    
    @OneToMany(mappedBy = "aluno", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Responsavel> listaResponsaveis = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    private StatusAluno status;

    @ManyToOne
    @JoinColumn(name = "curso_id")
    private Curso curso;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "tb_alunos_turmas",
        joinColumns = @JoinColumn(name = "aluno_id"),
        inverseJoinColumns = @JoinColumn(name = "turma_id")
    )
    @Builder.Default
    private Set<Turma> turmas = new HashSet<>();

    @Column(nullable = false)
    @Builder.Default
    private Boolean emAcompanhamento = false;

    @Enumerated(EnumType.STRING)
    private Prioridade prioridade;

    @ManyToOne
    @JoinColumn(name = "assistente_id")
    private Usuario assistente; 

    @ManyToOne
    @JoinColumn(name = "membro_naapi_id")
    private Usuario membroNaapi; 

    @ManyToOne
    @JoinColumn(name = "tipo_atendimento_id")
    private TipoAtendimento tipoAtendimento;

    private String processoSipac;
    private LocalDate dataLaudo;
    
    private Boolean realizaProvaOutroEspaco;

    @Column(columnDefinition = "TEXT")
    private String adaptacoesNecessarias;

    @Column(columnDefinition = "TEXT")
    private String necessidadesRelatorio;

    @Column(columnDefinition = "TEXT")
    private String anotacoesNaapi;
    
    private Boolean possuiPei;

    @ManyToMany
    @JoinTable(name = "tb_aluno_diagnostico",
            joinColumns = @JoinColumn(name = "aluno_id"),
            inverseJoinColumns = @JoinColumn(name = "diagnostico_id"))
    @Builder.Default
    private List<Diagnostico> diagnosticos = new ArrayList<>();

    @OneToMany(mappedBy = "aluno", cascade = CascadeType.ALL)
    @Builder.Default
    private List<HistoricoCurso> historicoCursos = new ArrayList<>();

    @OneToMany(mappedBy = "aluno", cascade = CascadeType.ALL)
    @Builder.Default
    private List<Laudo> laudos = new ArrayList<>(); 

    @OneToMany(mappedBy = "aluno", cascade = CascadeType.ALL)
    @Builder.Default
    private List<Pei> planosPei = new ArrayList<>();
}
