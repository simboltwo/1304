package com.naapi.api.services;

import com.naapi.api.dtos.DisciplinaDTO;
import com.naapi.api.entities.Disciplina;
import com.naapi.api.repositories.DisciplinaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class DisciplinaService {
    @Autowired
    private DisciplinaRepository repository;

    @Transactional(readOnly = true)
    public List<DisciplinaDTO> findAll() {
        return repository.findAll().stream().map(DisciplinaDTO::new).collect(Collectors.toList());
    }
    @Transactional(readOnly = true)
    public Page<DisciplinaDTO> findAllPaginado(Pageable pageable) {
        return repository.findByAtivoTrue(pageable).map(DisciplinaDTO::new);
    }

    @Transactional
    public DisciplinaDTO insert(DisciplinaDTO dto) {
        Disciplina entity = new Disciplina();
        entity.setNome(dto.getNome());
        entity = repository.save(entity);
        return new DisciplinaDTO(entity);
    }

    @Transactional
    public void delete(Long id) {
        Disciplina disciplina = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Disciplina não encontrada"));
        
        disciplina.setAtivo(false);
        
        repository.save(disciplina);
    }
}