package com.naapi.api.repositories;

import com.naapi.api.entities.MatriculaDisciplina;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MatriculaDisciplinaRepository extends JpaRepository<MatriculaDisciplina, Long> {
    List<MatriculaDisciplina> findByAlunoId(Long alunoId);
}