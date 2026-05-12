package com.naapi.api.repositories;

import com.naapi.api.entities.Disciplina;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface DisciplinaRepository extends JpaRepository<Disciplina, Long> {

    Page<Disciplina> findByAtivoTrue(Pageable pageable);
    List<Disciplina> findByAtivoTrue();
}