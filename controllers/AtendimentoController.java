package com.naapi.api.controllers;

import com.naapi.api.dtos.AtendimentoDTO;
import com.naapi.api.dtos.AtendimentoInsertDTO;
import com.naapi.api.entities.Atendimento;
import com.naapi.api.services.AtendimentoService;
import com.naapi.api.services.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;

import java.io.IOException;
import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/atendimentos")
public class AtendimentoController {

    @Autowired
    private AtendimentoService service;
    @Autowired 
    private FileStorageService fileStorageService;

    @GetMapping
    public ResponseEntity<List<AtendimentoDTO>> findAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @GetMapping("/paginado")
    public ResponseEntity<Page<AtendimentoDTO>> findAllPaginado(
            @PageableDefault(page = 0, size = 10, sort = "dataHora", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.findAllPaginado(pageable));
    }

    @GetMapping("/aluno/{id}")
    public ResponseEntity<List<AtendimentoDTO>> findByAluno(@PathVariable Long id) {
        return ResponseEntity.ok(service.findByAluno(id));
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<AtendimentoDTO> findById(@PathVariable Long id) {
        return ResponseEntity.ok(service.findById(id));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AtendimentoDTO> insert(
            @RequestParam("alunoId") Long alunoId,
            @RequestParam("tipoAtendimentoId") Long tipoAtendimentoId,
            @RequestParam("data") String data, 
            @RequestParam(value = "horario", required = false) String horario,
            @RequestParam(value = "observacoes", required = false) String observacoes,
            @RequestParam(value = "privado", defaultValue = "false") Boolean privado,
            @RequestParam(value = "status", defaultValue = "AGENDADO") String status,
            @RequestParam(value = "responsaveisIds", required = false) List<Long> responsaveisIds,
            @RequestPart(value = "arquivo", required = false) MultipartFile arquivo,
            Authentication authentication
    ) throws IOException {
        
        String emailCriador = authentication.getName();
        AtendimentoDTO newDto = service.save(null, alunoId, tipoAtendimentoId, data, horario, observacoes, null, privado, status, responsaveisIds, arquivo, emailCriador);
        
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(newDto.getId()).toUri();
        return ResponseEntity.created(uri).body(newDto);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AtendimentoDTO> insertJson(
            @RequestBody AtendimentoInsertDTO body,
            Authentication authentication
    ) throws IOException {

        String emailCriador = authentication.getName();
        String data = body.getData() != null ? body.getData().toString() : null;
        String horario = body.getHorario() != null ? body.getHorario().toString() : null;

        AtendimentoDTO newDto = service.save(
                null,
                body.getAlunoId(),
                body.getTipoAtendimentoId(),
                data,
                horario,
                body.getObservacoes(),
                null,
                body.getPrivado(),
                body.getStatus() != null ? body.getStatus().name() : "AGENDADO",
                body.getResponsaveisIds(),
                null,
                emailCriador
        );

        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(newDto.getId()).toUri();
        return ResponseEntity.created(uri).body(newDto);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AtendimentoDTO> update(
            @PathVariable Long id,
            @RequestParam("alunoId") Long alunoId,
            @RequestParam("tipoAtendimentoId") Long tipoAtendimentoId,
            @RequestParam("data") String data, 
            @RequestParam(value = "horario", required = false) String horario,
            @RequestParam(value = "observacoes", required = false) String observacoes,
            @RequestParam(value = "descricao", required = false) String descricao,
            @RequestParam(value = "privado", defaultValue = "false") Boolean privado,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "responsaveisIds", required = false) List<Long> responsaveisIds,
            @RequestPart(value = "arquivo", required = false) MultipartFile arquivo
    ) throws IOException {
        
        AtendimentoDTO newDto = service.save(id, alunoId, tipoAtendimentoId, data, horario, observacoes, descricao, privado, status, responsaveisIds, arquivo, null);
        return ResponseEntity.ok(newDto);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AtendimentoDTO> updateJson(
            @PathVariable Long id,
            @RequestBody AtendimentoInsertDTO body
    ) throws IOException {
        String data = body.getData() != null ? body.getData().toString() : null;
        String horario = body.getHorario() != null ? body.getHorario().toString() : null;

        AtendimentoDTO newDto = service.save(
                id,
                body.getAlunoId(),
                body.getTipoAtendimentoId(),
                data,
                horario,
                body.getObservacoes(),
                body.getDescricao(),
                body.getPrivado(),
                body.getStatus() != null ? body.getStatus().name() : null,
                body.getResponsaveisIds(),
                null,
                null
        );
        return ResponseEntity.ok(newDto);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        Atendimento entity = service.buscarEntidadePorId(id);
        
        if (entity.getCaminhoArquivo() == null) {
            return ResponseEntity.notFound().build();
        }
        
        Resource resource = fileStorageService.loadFileAsResource(entity.getCaminhoArquivo());
        
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + entity.getNomeArquivoOriginal() + "\"")
                .contentType(MediaType.parseMediaType(entity.getTipoArquivo()))
                .body(resource);
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/historico")
    public ResponseEntity<List<AtendimentoDTO>> findHistorico() {
        return ResponseEntity.ok(service.findHistoricoCompleto());
    }
}
