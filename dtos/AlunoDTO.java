package com.naapi.api.dtos;

import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.Turma;
import com.naapi.api.enums.StatusAluno;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Getter @Setter @NoArgsConstructor
public class AlunoDTO implements Serializable {
    private static final long serialVersionUID = 1L;

    private Long id;
    private String nome;
    private String matricula;
    private String email;
    private String cpf;
    private LocalDate dataNascimento;
    private String telefone;
    private String enderecoResidencialCompleto;    
    private String fotoUrl; 

    private String semestreIngresso;
    private String tipoAluno;
    private Integer anoIngresso;
    private String periodoAtual;
    private String turno;
    private String serieAtual;
    private Long cursoSecundarioId;
    private String nomeCursoSecundario;

    private Boolean paisAutorizadosBuscar;
    private List<ResponsavelDTO> listaResponsaveis;

    private StatusAluno status;
    private Long cursoId;
    private String nomeCurso;
    private List<String> turmas = new ArrayList<>();

    private Boolean emAcompanhamento;
    private String prioridade;
    private String nomeAssistente;
    private String nomeMembroNaapi;
    private String nomeTipoAtendimento;
    
    private String processoSipac;
    private LocalDate dataLaudo;
    private Boolean realizaProvaOutroEspaco;
    private String adaptacoesNecessarias;
    private String necessidadesRelatorio;
    private String anotacoesNaapi;
    private Boolean possuiPei;

    private List<DiagnosticoDTO> diagnosticos = new ArrayList<>();

    private List<LaudoDTO> laudos = new ArrayList<>();
    private List<PeiDTO> planosPei = new ArrayList<>();

    public AlunoDTO(Aluno entity) {
        this.id = entity.getId();
        this.nome = entity.getNome();
        this.matricula = entity.getMatricula();
        this.email = entity.getEmail();
        this.cpf = entity.getCpf();
        this.dataNascimento = entity.getDataNascimento();
        this.telefone = entity.getTelefone();
        this.enderecoResidencialCompleto = entity.getEnderecoResidencialCompleto();
        
        this.fotoUrl = entity.getFotoUrl();
        
        this.semestreIngresso = entity.getSemestreIngresso();
        this.tipoAluno = entity.getTipoAluno();
        this.anoIngresso = entity.getAnoIngresso();
        this.periodoAtual = entity.getPeriodoAtual();
        this.turno = entity.getTurno();
        this.serieAtual = entity.getSerieAtual();
        if (entity.getCursoSecundario() != null) {
            this.cursoSecundarioId = entity.getCursoSecundario().getId();
            this.nomeCursoSecundario = entity.getCursoSecundario().getNome();
        }

        this.paisAutorizadosBuscar = entity.getPaisAutorizadosBuscar();
        if (entity.getListaResponsaveis() != null) {
            this.listaResponsaveis = entity.getListaResponsaveis().stream()
                    .map(ResponsavelDTO::new).collect(Collectors.toList());
        }

        this.status = entity.getStatus();
        if (entity.getCurso() != null) {
            this.cursoId = entity.getCurso().getId();
            this.nomeCurso = entity.getCurso().getNome();
        }
        
        if (entity.getTurmas() != null) {
            this.turmas = entity.getTurmas().stream().map(Turma::getNome).collect(Collectors.toList());
        }

        this.emAcompanhamento = entity.getEmAcompanhamento();
        if (entity.getPrioridade() != null) this.prioridade = entity.getPrioridade().toString();
        
        if (entity.getAssistente() != null) this.nomeAssistente = entity.getAssistente().getNome();
        if (entity.getMembroNaapi() != null) this.nomeMembroNaapi = entity.getMembroNaapi().getNome();
        if (entity.getTipoAtendimento() != null) this.nomeTipoAtendimento = entity.getTipoAtendimento().getNome();

        this.processoSipac = entity.getProcessoSipac();
        this.dataLaudo = entity.getDataLaudo();
        this.realizaProvaOutroEspaco = entity.getRealizaProvaOutroEspaco();
        this.adaptacoesNecessarias = entity.getAdaptacoesNecessarias();
        this.necessidadesRelatorio = entity.getNecessidadesRelatorio();
        this.anotacoesNaapi = entity.getAnotacoesNaapi();
        this.possuiPei = entity.getPossuiPei();

        if (entity.getDiagnosticos() != null) {
            this.diagnosticos = entity.getDiagnosticos().stream().map(DiagnosticoDTO::new).collect(Collectors.toList());
        }

        if (entity.getLaudos() != null) {
            this.laudos = entity.getLaudos().stream().map(LaudoDTO::new).collect(Collectors.toList());
        }

        if (entity.getPlanosPei() != null) {
            this.planosPei = entity.getPlanosPei().stream().map(PeiDTO::new).collect(Collectors.toList());
        }
    }
}
