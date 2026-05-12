package com.naapi.api.services;

import com.naapi.api.dtos.TipoAtendimentoDTO;
import com.naapi.api.entities.TipoAtendimento;
import com.naapi.api.repositories.TipoAtendimentoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class TipoAtendimentoService {

    @Autowired
    private TipoAtendimentoRepository repository;

    @Transactional(readOnly = true)
    public List<TipoAtendimentoDTO> findAll() {
        return repository.findAll().stream()
                .map(TipoAtendimentoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TipoAtendimentoDTO findById(Long id) {
        TipoAtendimento entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tipo de atendimento não encontrado"));
        return new TipoAtendimentoDTO(entity);
    }

    @Transactional
    public TipoAtendimentoDTO insert(TipoAtendimentoDTO dto) {
        TipoAtendimento entity = new TipoAtendimento();
        entity.setNome(dto.nome() != null ? dto.nome().toUpperCase() : null);
        
        entity = repository.save(entity);
        return new TipoAtendimentoDTO(entity);
    }
    
    @Transactional
    public TipoAtendimentoDTO update(Long id, TipoAtendimentoDTO dto) {
        TipoAtendimento entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Tipo de atendimento não encontrado"));
        
        entity.setNome(dto.nome() != null ? dto.nome().toUpperCase() : null);
        
        entity = repository.save(entity);
        return new TipoAtendimentoDTO(entity);
    }

    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new RuntimeException("Tipo de atendimento não encontrado");
        }
        repository.deleteById(id);
    }
}