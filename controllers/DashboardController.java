package com.naapi.api.controllers;

import com.naapi.api.dtos.AvisoDTO;
import com.naapi.api.dtos.DashboardStatsDTO;
import com.naapi.api.dtos.GraficoDadosDTO;
import com.naapi.api.entities.Aviso;
import com.naapi.api.entities.Usuario;
import com.naapi.api.repositories.AvisoRepository;
import com.naapi.api.repositories.UsuarioRepository;
import com.naapi.api.services.DashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private AvisoRepository avisoRepository;
    
    @Autowired
    private UsuarioRepository usuarioRepository;

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsDTO> getStats() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(dashboardService.getStats(email));
    }

    @GetMapping("/graficos/cursos")
    public ResponseEntity<List<GraficoDadosDTO>> getGraficoCursos() {
        return ResponseEntity.ok(dashboardService.getGraficoCursos());
    }

    @GetMapping("/graficos/diagnosticos")
    public ResponseEntity<List<GraficoDadosDTO>> getGraficoDiagnosticos() {
        return ResponseEntity.ok(dashboardService.getGraficoDiagnosticos());
    }

    @GetMapping("/avisos")
    public ResponseEntity<List<AvisoDTO>> getAvisos() {
        List<AvisoDTO> list = avisoRepository.findAllByOrderByDataCriacaoDesc()
                .stream().map(AvisoDTO::new).collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/avisos")
    public ResponseEntity<AvisoDTO> criarAviso(@RequestBody AvisoDTO dto, Authentication authentication) {
        String email = authentication.getName();
        Usuario usuario = usuarioRepository.findByEmail(email).orElse(null);
        String nomeAutor = (usuario != null) ? usuario.getNome() : "Coordenação";

        Aviso aviso = new Aviso();
        aviso.setTitulo(dto.getTitulo());
        aviso.setMensagem(dto.getMensagem());
        aviso.setDataCriacao(LocalDateTime.now());
        aviso.setAutorNome(nomeAutor);

        aviso = avisoRepository.save(aviso);
        return ResponseEntity.ok(new AvisoDTO(aviso));
    }
    
    @DeleteMapping("/avisos/{id}")
    public ResponseEntity<Void> deletarAviso(@PathVariable Long id) {
        avisoRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/graficos/evolucao")
    public ResponseEntity<List<GraficoDadosDTO>> getGraficoEvolucao() {
        return ResponseEntity.ok(dashboardService.getEvolucaoAtendimentos());
    }

    @GetMapping("/graficos/cursos-acompanhamento")
    public ResponseEntity<List<GraficoDadosDTO>> getGraficoCursosEmAcompanhamento() {
        return ResponseEntity.ok(dashboardService.getGraficoCursosEmAcompanhamento());
    }
}
