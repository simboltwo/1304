package com.naapi.api.dtos;

import com.naapi.api.entities.Turma;
import com.naapi.api.entities.Usuario;
import com.naapi.api.enums.Modalidade;
import com.naapi.api.enums.SituacaoTurma;
import com.naapi.api.enums.TipoTurma;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.ArrayList;
import java.util.stream.Collectors;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TurmaDTO {

    private Long id;
    private String nome;
    private String horario;

    private Integer ano;
    private Integer semestre;
    private String turno;

    private TipoTurma tipoTurma;
    private Modalidade modalidade;
    private SituacaoTurma situacao;
    private String local;

    private Integer quantidadeAlunos;
    private String codigo;
    private String periodoInicio;
    private String periodoFim;

    private CursoResumoDTO curso;
    private ProfessorResumoDTO professor;

    private List<AlunoDTO> alunos;

    public TurmaDTO(Turma entity) {
        this.id = entity.getId();
        this.nome = entity.getNome();
        this.horario = entity.getHorario();

        this.ano = entity.getAno();
        this.semestre = entity.getSemestre();
        this.turno = entity.getTurno();

        this.tipoTurma = entity.getTipoTurma();
        this.modalidade = entity.getModalidade();
        this.situacao = entity.getSituacao();
        this.local = entity.getLocal();
        this.codigo = entity.getCodigo();
        this.periodoInicio = entity.getPeriodoInicio() != null ? entity.getPeriodoInicio().toString() : null;
        this.periodoFim = entity.getPeriodoFim() != null ? entity.getPeriodoFim().toString() : null;

        this.quantidadeAlunos = (entity.getAlunos() != null) ? entity.getAlunos().size() : 0;

        if (entity.getCurso() != null) {
            this.curso = new CursoResumoDTO(entity.getCurso().getId(), entity.getCurso().getNome());
        }

        
        if (entity.getProfessores() != null && !entity.getProfessores().isEmpty()) {
            Usuario prof = entity.getProfessores().iterator().next();
            this.professor = new ProfessorResumoDTO(prof.getId(), prof.getNome());
        }

        if (entity.getAlunos() != null) {
            this.alunos = entity.getAlunos().stream()
                    .map(AlunoDTO::new)
                    .collect(Collectors.toList());
        } else {
            this.alunos = new ArrayList<>();
        }
    }
    
    @Data @AllArgsConstructor
    public static class CursoResumoDTO {
        private Long id;
        private String nome;
    }

    @Data @AllArgsConstructor
    public static class ProfessorResumoDTO {
        private Long id;
        private String nome;
    }
}
