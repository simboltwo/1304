package com.naapi.api.controllers;

import com.naapi.api.dtos.AlunoDTO;
import com.naapi.api.dtos.MatriculaTurmaDTO;
import com.naapi.api.dtos.MatriculaTurmaRequestDTO;
import com.naapi.api.dtos.TurmaDTO;
import com.naapi.api.services.TurmaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/turmas")
public class TurmaController {

    @Autowired
    private TurmaService turmaService;

    @GetMapping
    public ResponseEntity<List<TurmaDTO>> findAll() {
        return ResponseEntity.ok(turmaService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TurmaDTO> findById(@PathVariable Long id) {
        TurmaDTO dto = turmaService.findById(id);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/paginado")
    public ResponseEntity<Page<TurmaDTO>> findAllPaginado(
            @PageableDefault(page = 0, size = 10, sort = "nome") Pageable pageable
    ) {
        return ResponseEntity.ok(turmaService.findAllPaginado(pageable));
    }

    @GetMapping("/historico")
    public ResponseEntity<Page<TurmaDTO>> findHistorico(
            @PageableDefault(page = 0, size = 10, sort = "nome") Pageable pageable
    ) {
        return ResponseEntity.ok(turmaService.findHistoricoPaginado(pageable));
    }

    @GetMapping("/minhas")
    public ResponseEntity<List<TurmaDTO>> findMinhasTurmas(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).build();
        }

        String email = authentication.getName();
        return ResponseEntity.ok(turmaService.findByProfessor(email));
    }

    @PostMapping
    public ResponseEntity<TurmaDTO> insert(@RequestBody TurmaDTO dto) {
        dto = turmaService.insert(dto);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(dto.getId()).toUri();
        return ResponseEntity.created(uri).body(dto);
    }

    @GetMapping("/{id}/alunos")
    public ResponseEntity<Set<AlunoDTO>> listarAlunosDaTurma(@PathVariable Long id) {
        return ResponseEntity.ok(turmaService.listarAlunosDaTurma(id));
    }

    @GetMapping("/{id}/matriculas")
    public ResponseEntity<List<MatriculaTurmaDTO>> listarMatriculas(@PathVariable Long id) {
        return ResponseEntity.ok(turmaService.listarMatriculas(id));
    }

    @PostMapping("/{id}/alunos")
    public ResponseEntity<MatriculaTurmaDTO> adicionarAluno(@PathVariable Long id, @RequestBody MatriculaTurmaRequestDTO dto) {
        MatriculaTurmaDTO result = turmaService.adicionarAlunoComStatus(id, dto);
        return ResponseEntity.ok(result);
    }

    @PutMapping("/{id}/alunos/{alunoId}/status")
    public ResponseEntity<MatriculaTurmaDTO> atualizarStatus(@PathVariable Long id, @PathVariable Long alunoId, @RequestBody MatriculaTurmaRequestDTO dto) {
        MatriculaTurmaDTO result = turmaService.atualizarStatusMatricula(id, alunoId, dto);
        return ResponseEntity.ok(result);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TurmaDTO> update(@PathVariable Long id, @RequestBody TurmaDTO dto) {
        dto = turmaService.update(id, dto);
        return ResponseEntity.ok(dto);
    }

    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        turmaService.delete(id);
        return ResponseEntity.noContent().build();
    }
    

    @GetMapping("/curso/{id}")
    public ResponseEntity<List<TurmaDTO>> findByCurso(@PathVariable Long id) {
        return ResponseEntity.ok(turmaService.findByCurso(id));
    }
}