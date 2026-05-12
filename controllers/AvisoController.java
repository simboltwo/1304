package com.naapi.api.controllers;

import com.naapi.api.dtos.AvisoDTO;
import com.naapi.api.services.AvisoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping(value = "/avisos")
public class AvisoController {

    @Autowired
    private AvisoService service;

    @GetMapping(value = "/recentes")
    public ResponseEntity<List<AvisoDTO>> getRecent() {
        List<AvisoDTO> list = service.findRecent();
        return ResponseEntity.ok().body(list);
    }

    @PostMapping
    public ResponseEntity<AvisoDTO> insert(@RequestBody AvisoDTO dto) {
        dto = service.insert(dto);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(dto.getId()).toUri();
        return ResponseEntity.created(uri).body(dto);
    }

    @DeleteMapping(value = "/limpar")
    public ResponseEntity<Void> clearErrorNotifications() {
        service.clearErrorNotifications();
        return ResponseEntity.noContent().build();
    }
}
