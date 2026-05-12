package com.naapi.api.controllers;

import com.naapi.api.dtos.MatriculaDisciplinaDTO;
import com.naapi.api.services.MatriculaDisciplinaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import java.net.URI;
import java.util.List;

@RestController
@RequestMapping(value = "/matriculas-disciplina")
public class MatriculaDisciplinaController {

    @Autowired
    private MatriculaDisciplinaService service;

    @GetMapping(value = "/aluno/{alunoId}")
    public ResponseEntity<List<MatriculaDisciplinaDTO>> findByAluno(@PathVariable Long alunoId) {
        return ResponseEntity.ok().body(service.findByAluno(alunoId));
    }

    @PostMapping
    public ResponseEntity<MatriculaDisciplinaDTO> insert(@RequestBody MatriculaDisciplinaDTO dto) {
        MatriculaDisciplinaDTO newDto = service.insert(dto);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(newDto.getId()).toUri();
        return ResponseEntity.created(uri).body(newDto);
    }
}