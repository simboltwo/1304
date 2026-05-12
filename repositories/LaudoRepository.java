package com.naapi.api.repositories;

import com.naapi.api.entities.Laudo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LaudoRepository extends JpaRepository<Laudo, Long> {
    List<Laudo> findByAlunoId(Long alunoId);
    List<Laudo> findByAlunoIdAndAtivoTrue(Long alunoId);
}