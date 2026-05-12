package com.naapi.api.repositories;

import com.naapi.api.entities.Atendimento;
import com.naapi.api.enums.StatusAtendimento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface AtendimentoRepository extends JpaRepository<Atendimento, Long> {

    
    long countByDataHoraBetween(LocalDateTime inicio, LocalDateTime fim);
    long countByStatus(StatusAtendimento status);

    
    
    @Query("SELECT COUNT(a) FROM Atendimento a WHERE a.dataHora BETWEEN :inicio AND :fim AND a.aluno.curso.id = :cursoId")
    long countByDataHoraBetweenAndAlunoCursoId(@Param("inicio") LocalDateTime inicio, 
                                               @Param("fim") LocalDateTime fim, 
                                               @Param("cursoId") Long cursoId);

    @Query("SELECT COUNT(a) FROM Atendimento a WHERE a.status = :status AND a.aluno.curso.id = :cursoId")
    long countByStatusAndAlunoCursoId(@Param("status") StatusAtendimento status, @Param("cursoId") Long cursoId);

    

    List<Atendimento> findByProfissionalEmail(String email);
    List<Atendimento> findByAlunoId(Long id);

    List<Atendimento> findByAtivoTrue();

    Page<Atendimento> findByAtivoTrue(Pageable pageable);

    Optional<Atendimento> findByProfissionalIdAndDataHoraAndAtivoTrue(Long profissionalId, LocalDateTime dataHora);
    
    Optional<Atendimento> findByAlunoIdAndDataHoraAndAtivoTrue(Long alunoId, LocalDateTime dataHora);

    @Query(value = "SELECT DATE_FORMAT(a.data_hora, '%Y-%m') as mes, COUNT(a.id) as qtd " +
                "FROM tb_atendimentos a " +
                "WHERE a.data_hora >= :inicio " +
                "GROUP BY mes " +
                "ORDER BY mes ASC", nativeQuery = true)
    List<Object[]> findEvolucaoMensal(@Param("inicio") LocalDateTime inicio);

    @Query("SELECT COUNT(a) > 0 FROM Atendimento a " +
        "WHERE a.profissional.id = :profissionalId " +
        "AND a.dataHora = :dataHora " +
        "AND a.ativo = true " +
        "AND (:ignorandoId IS NULL OR a.id <> :ignorandoId)")
    boolean existeConflitoDeHorario(@Param("profissionalId") Long profissionalId, 
                                    @Param("dataHora") LocalDateTime dataHora,
                                    @Param("ignorandoId") Long ignorandoId);
}