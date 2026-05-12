package com.naapi.api.repositories;

import com.naapi.api.dtos.GraficoDadosDTO;
import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.Curso;
import com.naapi.api.enums.StatusAluno;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

@Repository
public interface AlunoRepository extends JpaRepository<Aluno, Long> {
        
        long countByStatus(StatusAluno status);
        
        
        long countByEmAcompanhamentoTrue();
        
        
        long countByEmAcompanhamentoTrueAndCursoId(Long cursoId);
        
        List<Aluno> findByAtivoTrue();
        List<Aluno> findByAtivoTrueOrderByNomeAsc();

        
        List<Aluno> findByCursoAndAtivoTrueOrderByNomeAsc(Curso curso);

        Page<Aluno> findByAtivoTrue(Pageable pageable);

        
        @Query("SELECT new com.naapi.api.dtos.GraficoDadosDTO(c.nome, COUNT(a)) " +
                "FROM Aluno a JOIN a.curso c " +
                "GROUP BY c.nome " +
                "ORDER BY COUNT(a) DESC")
        List<GraficoDadosDTO> countAlunosPorCurso();

        @Query("SELECT new com.naapi.api.dtos.GraficoDadosDTO(c.nome, COUNT(a)) " +
                "FROM Aluno a JOIN a.curso c " +
                "WHERE a.emAcompanhamento = true " +
                "GROUP BY c.nome " +
                "ORDER BY COUNT(a) DESC")
        List<GraficoDadosDTO> countAlunosEmAcompanhamentoPorCurso();

        @Query("SELECT new com.naapi.api.dtos.GraficoDadosDTO(d.nome, COUNT(a)) " +
                "FROM Aluno a JOIN a.diagnosticos d " +
                "GROUP BY d.nome")
        List<GraficoDadosDTO> countAlunosPorDiagnostico();

        

        
        @Query("SELECT new com.naapi.api.dtos.GraficoDadosDTO(c.nome, COUNT(a)) " +
                "FROM Aluno a JOIN a.curso c " +
                "WHERE a.emAcompanhamento = true AND c.id = :cursoId " +
                "GROUP BY c.nome")
        List<GraficoDadosDTO> countAlunosEmAcompanhamentoPorCursoId(@Param("cursoId") Long cursoId);

        
        @Query("SELECT new com.naapi.api.dtos.GraficoDadosDTO(d.nome, COUNT(a)) " +
                "FROM Aluno a JOIN a.diagnosticos d " +
                "WHERE a.curso.id = :cursoId " +
                "GROUP BY d.nome")
        List<GraficoDadosDTO> countAlunosPorDiagnosticoAndCursoId(@Param("cursoId") Long cursoId);

        @Query("SELECT DISTINCT a FROM Aluno a JOIN a.turmas t JOIN t.professores p WHERE p.email = :email AND a.ativo = true ORDER BY a.nome ASC")
        List<Aluno> findAlunosDoProfessor(@Param("email") String email);

        List<Aluno> findByNomeContainingOrMatriculaContaining(String nome, String matricula);
        List<Aluno> findByTurmasId(Long turmaId);
        Optional<Aluno> findByMatricula(String matricula);

        boolean existsByDiagnosticosId(Long id);
}
