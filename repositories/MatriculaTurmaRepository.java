package com.naapi.api.repositories;

import com.naapi.api.entities.MatriculaTurma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MatriculaTurmaRepository extends JpaRepository<MatriculaTurma, Long> {
    Optional<MatriculaTurma> findByTurmaIdAndAlunoId(Long turmaId, Long alunoId);
    List<MatriculaTurma> findByTurmaId(Long turmaId);
}
