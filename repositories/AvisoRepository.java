package com.naapi.api.repositories;

import com.naapi.api.entities.Aviso;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AvisoRepository extends JpaRepository<Aviso, Long> {
    List<Aviso> findAllByOrderByDataCriacaoDesc();
    List<Aviso> findTop10ByOrderByDataCriacaoDesc();
    
}