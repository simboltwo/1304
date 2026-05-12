package com.naapi.api.controllers;

import com.naapi.api.dtos.PeiDTO;
import com.naapi.api.entities.Pei;
import com.naapi.api.services.PeiService;
import com.naapi.api.services.RelatorioPdfService;
import com.naapi.api.services.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.domain.Sort;

import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.net.URI;
import java.text.DateFormat;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/peis")
public class PeiController {

    @Autowired
    private PeiService service;

    @Autowired
    private RelatorioPdfService pdfService;

    @Autowired
    private FileStorageService fileStorageService;

    @GetMapping("/aluno/{alunoId}")
    public ResponseEntity<List<PeiDTO>> findByAluno(@PathVariable Long alunoId) {
        return ResponseEntity.ok(service.listarPorAluno(alunoId));
    }
    @GetMapping("/aluno/{alunoId}/paginado")
    public ResponseEntity<Page<PeiDTO>> findByAlunoPaginado(
            @PathVariable Long alunoId,
            @PageableDefault(page = 0, size = 5, sort = "dataElaboracao", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.listarPorAlunoPaginado(alunoId, pageable));
    }

    @GetMapping("/aluno/{alunoId}/historico")
    public ResponseEntity<List<PeiDTO>> findHistorico(@PathVariable Long alunoId) {
        return ResponseEntity.ok(service.listarHistoricoPorAluno(alunoId));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PeiDTO> createOrUpdate(
            @RequestParam("alunoId") Long alunoId,
            @RequestParam(value = "habilidades", required = false) String habilidades,
            @RequestParam(value = "dificuldades", required = false) String dificuldades,
            @RequestParam(value = "objetivosCurto", required = false) String objetivosCurto,
            @RequestParam(value = "objetivosLongo", required = false) String objetivosLongo,
            @RequestParam(value = "metodologias", required = false) String metodologias,
            @RequestParam(value = "recursos", required = false) String recursos,
            @RequestParam(value = "avaliacao", required = false) String avaliacao,
            @RequestParam(value = "status", defaultValue = "EM_ANDAMENTO") String status,
            @RequestPart(value = "arquivo", required = false) MultipartFile arquivo
    ) throws java.io.IOException {
        
        Pei pei = new Pei();
        pei.setHabilidades(habilidades);
        pei.setDificuldades(dificuldades);
        pei.setObjetivosCurtoPrazo(objetivosCurto);
        pei.setObjetivosLongoPrazo(objetivosLongo);
        pei.setMetodologias(metodologias);
        pei.setRecursos(recursos);
        pei.setAvaliacao(avaliacao);
        pei.setStatus(status);
        pei.setDataElaboracao(LocalDate.now());

        Pei salvo = service.salvar(alunoId, pei, arquivo);
        
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(salvo.getId()).toUri();
                
        return ResponseEntity.created(uri).body(new PeiDTO(salvo));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        Pei pei = service.buscarPorId(id);

        if (pei.getCaminhoArquivo() == null) {
            return ResponseEntity.notFound().build();
        }

        Resource resource = fileStorageService.loadFileAsResource(pei.getCaminhoArquivo());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + pei.getNomeArquivoOriginal() + "\"")
                .contentType(MediaType.parseMediaType(pei.getTipoArquivo()))
                .body(resource);
    }

    @GetMapping("/{id}/pdf")
    public void gerarPdfPei(@PathVariable Long id, HttpServletResponse response) throws IOException {
        response.setContentType("application/pdf");
        
        DateFormat dateFormatter = new SimpleDateFormat("yyyy-MM-dd_HH:mm:ss");
        String currentDateTime = dateFormatter.format(new Date());
        
        String headerKey = "Content-Disposition";
        String headerValue = "attachment; filename=PEI_" + currentDateTime + ".pdf";
        response.setHeader(headerKey, headerValue);

        Pei pei = service.buscarPorId(id);
        
        pdfService.exportarPei(response, pei);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}