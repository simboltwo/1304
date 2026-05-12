package com.naapi.api.controllers;

import com.naapi.api.dtos.TipoAtendimentoDTO;
import com.naapi.api.services.TipoAtendimentoService;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping(value = "/tipos-atendimento")
public class TipoAtendimentoController {

    @Autowired
    private TipoAtendimentoService service;

    @GetMapping
    public ResponseEntity<List<TipoAtendimentoDTO>> findAll() {
        return ResponseEntity.ok().body(service.findAll());
    }

    @GetMapping(value = "/{id}")
    public ResponseEntity<TipoAtendimentoDTO> findById(@PathVariable Long id) {
        TipoAtendimentoDTO dto = service.findById(id);
        return ResponseEntity.ok().body(dto);
    }

    @PostMapping
    public ResponseEntity<TipoAtendimentoDTO> insert(@Valid @RequestBody TipoAtendimentoDTO dto) {
        dto = service.insert(dto);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(dto.id()).toUri();
        return ResponseEntity.created(uri).body(dto);
    }

    @PutMapping(value = "/{id}")
    public ResponseEntity<TipoAtendimentoDTO> update(@PathVariable Long id, @Valid @RequestBody TipoAtendimentoDTO dto) {
        dto = service.update(id, dto);
        return ResponseEntity.ok().body(dto);
    }

    @DeleteMapping(value = "/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}