package com.naapi.api.repositories;

import com.naapi.api.entities.FichaAcompanhamentoIndividual;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FichaAcompanhamentoIndividualRepository extends JpaRepository<FichaAcompanhamentoIndividual, Long> {
    Optional<FichaAcompanhamentoIndividual> findTopByAlunoIdOrderByUpdatedAtDesc(Long alunoId);
    List<FichaAcompanhamentoIndividual> findByAlunoIdOrderByUpdatedAtDesc(Long alunoId);
}
