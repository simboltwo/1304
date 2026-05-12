package com.naapi.api.controllers;

import com.naapi.api.dtos.DiagnosticoDTO;
import com.naapi.api.services.DiagnosticoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping(value = "/diagnosticos")
public class DiagnosticoController {

    @Autowired
    private DiagnosticoService service;

    @GetMapping
    public ResponseEntity<List<DiagnosticoDTO>> findAll() {
        return ResponseEntity.ok().body(service.findAll());
    }

    @GetMapping(value = "/{id}")
    public ResponseEntity<DiagnosticoDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok().body(service.findById(id));
    }

    @GetMapping("/paginado")
    public ResponseEntity<Page<DiagnosticoDTO>> findAllPaginado(
            @PageableDefault(sort = "nome") Pageable pageable
    ) {
        return ResponseEntity.ok(service.findAllPaginado(pageable));
    }

    @PostMapping
    public ResponseEntity<DiagnosticoDTO> insert(@RequestBody DiagnosticoDTO dto) {
        dto = service.insert(dto);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(dto.getId()).toUri();
        return ResponseEntity.created(uri).body(dto);
    }

    @PutMapping(value = "/{id}")
    public ResponseEntity<DiagnosticoDTO> update(@PathVariable Long id, @RequestBody DiagnosticoDTO dto) {
        dto = service.update(id, dto);
        return ResponseEntity.ok().body(dto);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}