package com.naapi.api.services;

import com.naapi.api.dtos.MatriculaDisciplinaDTO;
import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.Disciplina;
import com.naapi.api.entities.MatriculaDisciplina;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.repositories.DisciplinaRepository;
import com.naapi.api.repositories.MatriculaDisciplinaRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MatriculaDisciplinaService {

    @Autowired
    private MatriculaDisciplinaRepository repository;
    @Autowired
    private AlunoRepository alunoRepository;
    @Autowired
    private DisciplinaRepository disciplinaRepository;

    @Transactional(readOnly = true)
    public List<MatriculaDisciplinaDTO> findByAluno(Long alunoId) {
        return repository.findByAlunoId(alunoId).stream()
                .map(MatriculaDisciplinaDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public MatriculaDisciplinaDTO insert(MatriculaDisciplinaDTO dto) {
        MatriculaDisciplina entity = new MatriculaDisciplina();

        Aluno aluno = alunoRepository.findById(dto.getAlunoId())
            .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado"));
        entity.setAluno(aluno);

        Disciplina disciplina = disciplinaRepository.findById(dto.getDisciplinaId())
            .orElseThrow(() -> new EntityNotFoundException("Disciplina não encontrada"));
        entity.setDisciplina(disciplina);

        entity.setStatus(dto.getStatus());
        entity.setObservacoes(dto.getObservacoes());

        entity = repository.save(entity);
        return new MatriculaDisciplinaDTO(entity);
    }
}