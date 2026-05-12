package com.naapi.api.controllers;

import com.naapi.api.dtos.LaudoDTO;
import com.naapi.api.entities.Laudo;
import com.naapi.api.services.FileStorageService;
import com.naapi.api.services.LaudoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/laudos")
public class LaudoController {

    @Autowired
    private LaudoService service;
    @Autowired
    private FileStorageService fileStorageService;

    @GetMapping("/aluno/{alunoId}")
    public ResponseEntity<List<LaudoDTO>> findByAluno(@PathVariable Long alunoId) {
        return ResponseEntity.ok(service.findByAluno(alunoId));
    }

    @GetMapping("/aluno/{alunoId}/historico")
    public ResponseEntity<List<LaudoDTO>> findHistorico(@PathVariable Long alunoId) {
        return ResponseEntity.ok(service.findHistoricoPorAluno(alunoId));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LaudoDTO> upload(
            @RequestParam("alunoId") Long alunoId,
            @RequestParam("titulo") String titulo,
            @RequestParam(value = "descricao", required = false) String descricao,
            @RequestParam(value = "dataEmissao", required = false) String dataEmissao,
            @RequestPart("arquivo") MultipartFile arquivo
    ) throws java.io.IOException {
        
        LaudoDTO dto = service.upload(alunoId, titulo, descricao, dataEmissao, arquivo);
        
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(dto.getId()).toUri();
        return ResponseEntity.created(uri).body(dto);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        Laudo laudo = service.buscarPorId(id);
        
        if (laudo.getCaminhoArquivo() == null) {
            return ResponseEntity.notFound().build();
        }

        Resource resource = fileStorageService.loadFileAsResource(laudo.getCaminhoArquivo());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + laudo.getNomeArquivoOriginal() + "\"")
                .contentType(MediaType.parseMediaType(laudo.getTipoArquivo()))
                .body(resource);
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}