package com.naapi.api.repositories;

import com.naapi.api.entities.Cargo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CargoRepository extends JpaRepository<Cargo, Long> {
    
    Cargo findByAutoridade(String autoridade);

}