package com.naapi.api.services;

import com.naapi.api.dtos.ParentescoDTO;
import com.naapi.api.entities.Parentesco;
import com.naapi.api.repositories.ParentescoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ParentescoService {

    @Autowired
    private ParentescoRepository repository;

    @Transactional(readOnly = true)
    public List<ParentescoDTO> findAll() {
        return repository.findAll().stream()
                .map(ParentescoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public ParentescoDTO insert(ParentescoDTO dto) {
        Parentesco entity = new Parentesco();
        entity.setDescricao(dto.getDescricao());
        entity = repository.save(entity);
        return new ParentescoDTO(entity);
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new RuntimeException("Parentesco não encontrado");
        }
        repository.deleteById(id);
    }
}