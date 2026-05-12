package com.naapi.api.services;

import com.naapi.api.dtos.CursoDTO;
import com.naapi.api.entities.Curso;
import com.naapi.api.repositories.CursoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.stream.Collectors;
import com.naapi.api.enums.Modalidade;

@Service
public class CursoService {

    @Autowired
    private CursoRepository repository;

    @Transactional(readOnly = true)
    public List<CursoDTO> findAll() {
        List<Curso> list = repository.findAll();
        return list.stream().map(x -> new CursoDTO(x)).collect(Collectors.toList());
    }

    @Transactional
    public CursoDTO insert(CursoDTO dto) {
        Curso entity = new Curso();
        entity.setNome(dto.getNome() != null ? dto.getNome().toUpperCase() : null);
        entity.setTipoCurso(dto.getTipoCurso());
        entity.setCodigoInep(dto.getCodigoInep());
        entity.setCodigoCefet(dto.getCodigoCefet());
        if (dto.getModalidade() != null) {
            try { entity.setModalidade(Modalidade.valueOf(dto.getModalidade())); } catch (Exception ex) {}
        }
        entity = repository.save(entity);
        return new CursoDTO(entity);
    }

    @Transactional
    public CursoDTO update(Long id, CursoDTO dto) {
        Curso entity = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso não encontrado"));
        if (dto.getNome() != null) {
            entity.setNome(dto.getNome().toUpperCase());
        }
        if (dto.getTipoCurso() != null) entity.setTipoCurso(dto.getTipoCurso());
        if (dto.getCodigoInep() != null) entity.setCodigoInep(dto.getCodigoInep());
        if (dto.getCodigoCefet() != null) entity.setCodigoCefet(dto.getCodigoCefet());
        if (dto.getModalidade() != null) {
            try { entity.setModalidade(Modalidade.valueOf(dto.getModalidade())); } catch (Exception ex) {}
        }
        entity = repository.save(entity);
        return new CursoDTO(entity);
    }

    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso não encontrado");
        }

        try {
            repository.deleteById(id);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não é possível excluir: Existem turmas ou alunos vinculados a este curso.");
        }
    }

    @Transactional(readOnly = true)
    public CursoDTO findById(Long id) {
        Curso entity = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso não encontrado"));
        return new CursoDTO(entity);
    }
}