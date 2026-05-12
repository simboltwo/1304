package com.naapi.api.controllers;

import com.naapi.api.dtos.AlunoCreateDTO;
import com.naapi.api.dtos.AlunoDTO;
import com.naapi.api.dtos.AlunoInsertDTO;
import com.naapi.api.dtos.FichaAcompanhamentoDTO;
import com.naapi.api.dtos.FichaAcompanhamentoRequestDTO;
import com.naapi.api.entities.Aluno;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.services.AlunoService;
import com.naapi.api.services.FichaAcompanhamentoService;
import com.naapi.api.services.RelatorioPdfService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.net.URI;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.domain.Sort;

@RestController
@RequestMapping(value = "/alunos")
public class AlunoController {

    @Autowired
    private AlunoService service;

    @Autowired
    private AlunoRepository repository;

    @Autowired
    private RelatorioPdfService pdfService;

    @Autowired
    private FichaAcompanhamentoService fichaAcompanhamentoService;

    @GetMapping("/naapi")
    public ResponseEntity<List<AlunoDTO>> findAllNaapi() {
        List<AlunoDTO> list = service.findAll();
        return ResponseEntity.ok().body(list);
    }
    
    @GetMapping("/paginado")
    public ResponseEntity<Page<AlunoDTO>> findAllPaginado(
            @PageableDefault(page = 0, size = 10, sort = "nome", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(service.findAllPaginado(pageable));
    }

    @GetMapping
    public ResponseEntity<List<AlunoDTO>> findAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @GetMapping("/historico")
    public ResponseEntity<List<AlunoDTO>> findHistorico() {
        return ResponseEntity.ok(service.findHistorico());
    }

    @GetMapping("/buscar")
    public ResponseEntity<List<AlunoDTO>> searchGlobal(@RequestParam(value = "termo", defaultValue = "") String termo) {
        List<Aluno> list = repository.findByNomeContainingOrMatriculaContaining(termo, termo);
        List<AlunoDTO> listDto = list.stream().map(AlunoDTO::new).collect(Collectors.toList());
        return ResponseEntity.ok().body(listDto);
    }

    @GetMapping("/{id}")
    public ResponseEntity<AlunoDTO> findById(@PathVariable Long id) {
        AlunoDTO dto = service.findById(id);
        return ResponseEntity.ok().body(dto);
    }

    @GetMapping("/{id}/relatorio")
    public void gerarRelatorio(@PathVariable Long id, HttpServletResponse response) throws IOException {
        response.setContentType("application/pdf");
        String headerKey = "Content-Disposition";
        String headerValue = "attachment; filename=ficha_aluno_" + id + ".pdf";
        response.setHeader(headerKey, headerValue);

        Aluno alunoEntity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Aluno não encontrado"));

        AlunoDTO dto = new AlunoDTO(alunoEntity);

        pdfService.exportar(response, Collections.singletonList(dto));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO', 'COORDENADOR_NAAPI')")
    public ResponseEntity<AlunoDTO> insert(@RequestBody @Valid AlunoCreateDTO dto) {
        AlunoDTO newDto = service.insert(dto);
        URI uri = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(newDto.getId()).toUri();
        return ResponseEntity.created(uri).body(newDto);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO', 'COORDENADOR_NAAPI')")
    public ResponseEntity<AlunoDTO> update(@PathVariable Long id, @RequestBody @Valid AlunoInsertDTO dto) {
        AlunoDTO newDto = service.update(id, dto);
        return ResponseEntity.ok(newDto);
    }
    
    @PatchMapping(value = "/{id}/foto", consumes = "multipart/form-data")
    public ResponseEntity<AlunoDTO> uploadFoto(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        AlunoDTO dto = service.atualizarFoto(id, file);
        return ResponseEntity.ok(dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TECNICO', 'COORDENADOR_NAAPI')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/diagnosticos")
    public ResponseEntity<Void> addDiagnostico(@PathVariable Long id, @RequestBody Long diagnosticoId) {
        service.addDiagnostico(id, diagnosticoId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}/diagnosticos/{diagnosticoId}")
    public ResponseEntity<Void> removeDiagnostico(@PathVariable Long id, @PathVariable Long diagnosticoId) {
        service.removeDiagnostico(id, diagnosticoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/ficha-acompanhamento")
    public ResponseEntity<FichaAcompanhamentoDTO> findLatestFicha(@PathVariable Long id) {
        return ResponseEntity.ok(fichaAcompanhamentoService.findLatestByAluno(id));
    }

    @GetMapping("/{id}/ficha-acompanhamento/historico")
    public ResponseEntity<List<FichaAcompanhamentoDTO>> findHistoricoFicha(@PathVariable Long id) {
        return ResponseEntity.ok(fichaAcompanhamentoService.findHistoricoByAluno(id));
    }

    @PostMapping("/{id}/ficha-acompanhamento")
    public ResponseEntity<FichaAcompanhamentoDTO> salvarFicha(@PathVariable Long id,
                                                              @RequestBody FichaAcompanhamentoRequestDTO request) {
        FichaAcompanhamentoDTO dto = fichaAcompanhamentoService.salvarNovaVersao(id, request);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/{id}/ficha-acompanhamento/pdf")
    public ResponseEntity<byte[]> downloadFichaPdf(@PathVariable Long id,
                                                   @RequestParam(value = "fichaId", required = false) Long fichaId) {
        byte[] pdf = fichaAcompanhamentoService.gerarPdf(id, fichaId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=ficha_acompanhamento_" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @PostMapping(value = "/import-csv", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('COORDENADOR_NAAPI')")
    public ResponseEntity<java.util.Map<String, Object>> importCsv(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "tipoAluno", required = false) String tipoAluno) {
        java.util.Map<String, Object> result = service.importarCsv(file, tipoAluno);
        return ResponseEntity.ok(result);
    }
}
