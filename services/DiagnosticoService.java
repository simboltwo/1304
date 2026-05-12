package com.naapi.api.services;

import com.naapi.api.dtos.DiagnosticoDTO;
import com.naapi.api.entities.Diagnostico;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.repositories.DiagnosticoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class DiagnosticoService {

    @Autowired
    private DiagnosticoRepository repository;

    @Autowired
    private AlunoRepository alunoRepository;

    @Transactional(readOnly = true)
    public List<DiagnosticoDTO> findAll() {
        return repository.findByAtivoTrue().stream()
                .map(DiagnosticoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<DiagnosticoDTO> findAllPaginado(Pageable pageable) {
        return repository.findByAtivoTrue(pageable).map(DiagnosticoDTO::new);
    }

    @Transactional(readOnly = true)
    public DiagnosticoDTO findById(Long id) {
        Diagnostico entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Diagnóstico não encontrado"));
        return new DiagnosticoDTO(entity);
    }

    @Transactional
    public DiagnosticoDTO insert(DiagnosticoDTO dto) {
        Optional<Diagnostico> existing = repository.findByCid(dto.getCid());

        Diagnostico entity;

        if (existing.isPresent()) {
            entity = existing.get();
            
            if (entity.isAtivo()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um diagnóstico ativo com este CID.");
            }
            
            entity.setAtivo(true);
            copiarDtoParaEntidade(dto, entity);
        } else {
            entity = new Diagnostico();
            copiarDtoParaEntidade(dto, entity);
        }

        entity = repository.save(entity);
        return new DiagnosticoDTO(entity);
    }

    @Transactional
    public DiagnosticoDTO update(Long id, DiagnosticoDTO dto) {
        Diagnostico entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Diagnóstico não encontrado"));
        
        copiarDtoParaEntidade(dto, entity);
        
        entity = repository.save(entity);
        return new DiagnosticoDTO(entity);
    }

    @Transactional
    public void delete(Long id) {
        Diagnostico diagnostico = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Diagnóstico não encontrado"));
        
        if (alunoRepository.existsByDiagnosticosId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Não é possível excluir: Existem alunos vinculados a este diagnóstico.");
        }

        diagnostico.setAtivo(false);
        repository.save(diagnostico);
    }

    private void copiarDtoParaEntidade(DiagnosticoDTO dto, Diagnostico entity) {
        if (dto.getNome() != null) entity.setNome(dto.getNome().toUpperCase());
        if (dto.getCid() != null) entity.setCid(dto.getCid().toUpperCase());
        if (dto.getSigla() != null) entity.setSigla(dto.getSigla().toUpperCase());
    }
}