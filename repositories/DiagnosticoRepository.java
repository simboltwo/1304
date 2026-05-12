package com.naapi.api.repositories;

import com.naapi.api.entities.Diagnostico;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Repository
public interface DiagnosticoRepository extends JpaRepository<Diagnostico, Long> {
    Page<Diagnostico> findByAtivoTrue(Pageable pageable);
    List<Diagnostico> findByAtivoTrue();
    
    Optional<Diagnostico> findByCid(String cid);
}