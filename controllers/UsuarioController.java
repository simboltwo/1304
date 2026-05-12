package com.naapi.api.controllers;

import com.naapi.api.dtos.RegisterDTO;
import com.naapi.api.dtos.UsuarioResponseDTO;
import com.naapi.api.dtos.UsuarioUpdateDTO;
import com.naapi.api.entities.Usuario;
import com.naapi.api.services.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    @Autowired
    private UsuarioService usuarioService;

    @GetMapping
    public ResponseEntity<List<UsuarioResponseDTO>> findAll() {
        return ResponseEntity.ok(usuarioService.findAll());
    }
    @GetMapping("/paginado")
    public ResponseEntity<Page<UsuarioResponseDTO>> findAllPaginado(
            @PageableDefault(page = 0, size = 10, sort = "nome") Pageable pageable
    ) {
        return ResponseEntity.ok(usuarioService.findAllPaginado(pageable));
    }

    @GetMapping("/historico")
    public ResponseEntity<List<UsuarioResponseDTO>> findAllHistorico() {
        return ResponseEntity.ok(usuarioService.findAllHistorico());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(usuarioService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<UsuarioResponseDTO> criar(@RequestBody @Valid RegisterDTO data) {
        Usuario usuarioCriado = usuarioService.criarUsuario(data);
        
        UsuarioResponseDTO response = new UsuarioResponseDTO(usuarioCriado);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<UsuarioResponseDTO> atualizar(@PathVariable Long id, @RequestBody UsuarioUpdateDTO dados) {
        UsuarioResponseDTO response = usuarioService.atualizar(id, dados);
        
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        usuarioService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioResponseDTO> meuPerfil() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();

        Usuario usuario = usuarioService.findByEmail(email); 
        
        return ResponseEntity.ok(new UsuarioResponseDTO(usuario));
    }

    @PatchMapping(value = "/{id}/foto", consumes = "multipart/form-data")
    public ResponseEntity<UsuarioResponseDTO> uploadFoto(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        UsuarioResponseDTO response = usuarioService.atualizarFoto(id, file);
        return ResponseEntity.ok(response);
    }
}