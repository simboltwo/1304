package com.naapi.api.controllers;

import com.naapi.api.dtos.SigaaLoginRequest;
import com.naapi.api.entities.Usuario;
import com.naapi.api.services.SigaaIntegrationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/sigaa")
public class SigaaController {

    @Autowired
    private SigaaIntegrationService service;

    @PostMapping("/sync")
    public ResponseEntity<String> sincronizar(@RequestBody SigaaLoginRequest dados) {
        Usuario usuario = (Usuario) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        String cargo = usuario.getCargo();

        SigaaIntegrationService.SigaaSyncResult result = service.sincronizarSync(dados.usuario(), dados.senha(), cargo);

        if (result.sucesso()) {
            return ResponseEntity.ok(result.mensagem());
        }

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(result.mensagem());
    }
}
