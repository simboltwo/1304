package com.naapi.api.repositories;

import com.naapi.api.entities.Turma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

@Repository
public interface TurmaRepository extends JpaRepository<Turma, Long> {
    
    Optional<Turma> findByNome(String nome);

    List<Turma> findByAtivoTrue();
    
    
    List<Turma> findByCursoIdAndAtivoTrue(Long cursoId);

    Page<Turma> findByAtivoTrue(Pageable pageable);

    List<Turma> findByCursoId(Long cursoId);

    @Query("SELECT t FROM Turma t JOIN t.professores p WHERE p.email = :email AND t.ativo = true")
    List<Turma> findByProfessorEmail(@Param("email") String email);
}
