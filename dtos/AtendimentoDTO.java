package com.naapi.api.dtos;

import com.naapi.api.entities.Atendimento;
import com.naapi.api.entities.Usuario;
import com.naapi.api.enums.StatusAtendimento;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AtendimentoDTO {
    private Long id;
    private LocalDateTime dataHora;
    private LocalDateTime dataHoraConclusao;
    private StatusAtendimento status;
    private String descricao;
    private String observacoes;
    private Boolean privado;
    
    private String nomeAluno;
    private Long alunoId;
    private String nomeProfissional;
    private String nomeTipoAtendimento;
    private Long tipoAtendimentoId;
    
    private String nomeArquivo;
    
    private List<UsuarioDTO> responsaveis;

    public AtendimentoDTO(Atendimento entity) {
        this.id = entity.getId();
        this.dataHora = entity.getDataHora();
        this.dataHoraConclusao = entity.getDataHoraConclusao();
        this.status = entity.getStatus();
        this.descricao = entity.getDescricao();
        this.observacoes = entity.getObservacoes();
        this.privado = entity.getPrivado();
        
        this.nomeArquivo = entity.getNomeArquivoOriginal();
        
        if (entity.getAluno() != null) {
            this.nomeAluno = entity.getAluno().getNome();
            this.alunoId = entity.getAluno().getId();
        }
        
        if (entity.getProfissional() != null) {
            this.nomeProfissional = entity.getProfissional().getNome();
        }
        
        if (entity.getTipoAtendimento() != null) {
            this.nomeTipoAtendimento = entity.getTipoAtendimento().getNome();
            this.tipoAtendimentoId = entity.getTipoAtendimento().getId();
        }
        
        if (entity.getResponsaveis() != null) {
            this.responsaveis = entity.getResponsaveis().stream()
                .map(u -> new UsuarioDTO(u.getId(), u.getNome(), u.getEmail()))
                .collect(Collectors.toList());
        }
    }
    
    @Data @AllArgsConstructor
    public static class UsuarioDTO {
        private Long id;
        private String nome;
        private String email;
    }
}
