package com.naapi.api.services;

import com.naapi.api.dtos.AtendimentoDTO;
import com.naapi.api.entities.*;
import com.naapi.api.enums.StatusAtendimento;
import com.naapi.api.services.FileStorageService;
import com.naapi.api.repositories.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AtendimentoService {

    @Autowired private AtendimentoRepository repository;
    @Autowired private AlunoRepository alunoRepository;
    @Autowired private TipoAtendimentoRepository tipoRepository;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private FileStorageService fileStorageService;

    @Transactional(readOnly = true)
    public List<AtendimentoDTO> findAll() {
        return repository.findByAtivoTrue().stream()
        .map(AtendimentoDTO::new).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AtendimentoDTO> findHistoricoCompleto() {
        return repository.findAll().stream()
                .map(AtendimentoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<AtendimentoDTO> findAllPaginado(Pageable pageable) {
        Page<Atendimento> pagina = repository.findByAtivoTrue(pageable);
        return pagina.map(AtendimentoDTO::new);
    }

    @Transactional(readOnly = true)
    public AtendimentoDTO findById(Long id) {
        Atendimento entity = repository.findById(id).orElseThrow(() -> new RuntimeException("Atendimento não encontrado"));
        return new AtendimentoDTO(entity);
    }

    @Transactional
    public AtendimentoDTO save(Long id, Long alunoId, Long tipoId, String dataStr, String horaStr, 
                            String observacoes, String descricao, Boolean privado, String statusStr, 
                            List<Long> responsaveisIds, MultipartFile arquivo, String emailCriador) throws IOException {
        
        LocalDate data = LocalDate.parse(dataStr);
        LocalTime hora = (horaStr != null && !horaStr.isEmpty()) ? LocalTime.parse(horaStr) : LocalTime.MIN;
        LocalDateTime dataHoraAgendada = LocalDateTime.of(data, hora);

        Usuario profissionalResponsavel;
        if (id == null) {
            profissionalResponsavel = usuarioRepository.findByEmail(emailCriador).orElseThrow();
        } else {
            profissionalResponsavel = repository.findById(id).get().getProfissional();
        }

        if (id == null) {
            Optional<Atendimento> conflitoProf = repository.findByProfissionalIdAndDataHoraAndAtivoTrue(profissionalResponsavel.getId(), dataHoraAgendada);
            
            if (conflitoProf.isPresent()) {
                Atendimento existente = conflitoProf.get();
                if (existente.getAluno().getId().equals(alunoId) && existente.getTipoAtendimento().getId().equals(tipoId)) {
                    return new AtendimentoDTO(existente);
                }
                throw new RuntimeException("Conflito: Profissional já tem agendamento neste horário.");
            }

            Optional<Atendimento> conflitoAluno = repository.findByAlunoIdAndDataHoraAndAtivoTrue(alunoId, dataHoraAgendada);
            if (conflitoAluno.isPresent()) {
                if (!conflitoAluno.get().getProfissional().getId().equals(profissionalResponsavel.getId())) {
                    throw new RuntimeException("Conflito: Este Aluno já tem um atendimento agendado neste horário com outro profissional.");
                }
            }
        }

        Atendimento entity;
        if (id != null) {
            entity = repository.findById(id).orElseThrow(() -> new RuntimeException("ID não encontrado"));
            
            boolean temConflito = repository.existeConflitoDeHorario(profissionalResponsavel.getId(), dataHoraAgendada, id);
            if (temConflito) {
                throw new RuntimeException("Conflito de agendamento na edição.");
            }

        } else {
            entity = new Atendimento();
            entity.setProfissional(profissionalResponsavel);
            entity.getResponsaveis().add(profissionalResponsavel);
            
            if (statusStr == null) statusStr = "AGENDADO";
        }

        entity.setDataHora(dataHoraAgendada);
        entity.setObservacoes(observacoes);
        if (descricao != null) entity.setDescricao(descricao);
        entity.setPrivado(privado);

        if (statusStr != null) {
            StatusAtendimento novoStatus = StatusAtendimento.valueOf(statusStr);
            entity.setStatus(novoStatus);
            if (entity.getDataHoraConclusao() == null &&
                (novoStatus == StatusAtendimento.REALIZADO ||
                 novoStatus == StatusAtendimento.CANCELADO ||
                 novoStatus == StatusAtendimento.FALTA_JUSTIFICADA ||
                 novoStatus == StatusAtendimento.FALTA_INJUSTIFICADA)) {
                entity.setDataHoraConclusao(LocalDateTime.now());
            }
        }

        entity.setAluno(alunoRepository.findById(alunoId).orElseThrow());
        entity.setTipoAtendimento(tipoRepository.findById(tipoId).orElseThrow());

        if (responsaveisIds != null) {
            entity.setResponsaveis(new HashSet<>());
            for (Long uid : responsaveisIds) {
                if (uid == null) {
                    continue;
                }
                entity.getResponsaveis().add(
                    usuarioRepository.findById(uid)
                        .orElseThrow(() -> new RuntimeException("Responsável não encontrado"))
                );
            }
            entity.getResponsaveis().add(profissionalResponsavel);
        }

        if (arquivo != null && !arquivo.isEmpty()) {
            if (entity.getCaminhoArquivo() != null) {
                fileStorageService.deleteFile(entity.getCaminhoArquivo());
            }

            String nomeSalvo = fileStorageService.storeFile(arquivo);
            
            entity.setNomeArquivoOriginal(arquivo.getOriginalFilename());
            entity.setCaminhoArquivo(nomeSalvo);
            entity.setTipoArquivo(arquivo.getContentType());
        }

        entity = repository.save(entity);
        return new AtendimentoDTO(entity);
    }

    public Atendimento buscarEntidadePorId(Long id) {
        return repository.findById(id).orElseThrow(() -> new RuntimeException("Atendimento não encontrado"));
    }

    @Transactional(readOnly = true)
    public List<AtendimentoDTO> findByAluno(Long alunoId) {
        return repository.findByAlunoId(alunoId).stream()
                .map(AtendimentoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public void delete(Long id) {
        Atendimento entity = repository.findById(id)
            .orElseThrow(() -> new RuntimeException("Atendimento não encontrado"));
        
        entity.setAtivo(false);
        
        if (entity.getCaminhoArquivo() != null) {
            fileStorageService.deleteFile(entity.getCaminhoArquivo());
            
            entity.setCaminhoArquivo(null);
            entity.setNomeArquivoOriginal("[ARQUIVO REMOVIDO/CENSURADO]");
            
            String notaCensura = " [OBS: O anexo original foi removido por segurança ao arquivar este registro.]";
            if (entity.getObservacoes() != null) {
                entity.setObservacoes(entity.getObservacoes() + notaCensura);
            } else {
                entity.setObservacoes(notaCensura);
            }
        }
        repository.save(entity);
    }
}
