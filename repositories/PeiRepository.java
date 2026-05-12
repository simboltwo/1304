package com.naapi.api.repositories;

import com.naapi.api.entities.Pei;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.List;

@Repository
public interface PeiRepository extends JpaRepository<Pei, Long> {
    List<Pei> findByAlunoId(Long alunoId);
    List<Pei> findByAlunoIdAndAtivoTrue(Long alunoId);

    Page<Pei> findByAlunoIdAndAtivoTrue(Long alunoId, Pageable pageable);
}