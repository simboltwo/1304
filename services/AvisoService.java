package com.naapi.api.services;

import com.naapi.api.dtos.AvisoDTO;
import com.naapi.api.entities.Aviso;
import com.naapi.api.entities.Usuario;
import com.naapi.api.repositories.AvisoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AvisoService {

    @Autowired
    private AvisoRepository repository;

    @Transactional(readOnly = true)
    public List<AvisoDTO> findRecent() {
        List<Aviso> list = repository.findTop10ByOrderByDataCriacaoDesc();
        return list.stream().map(AvisoDTO::new).collect(Collectors.toList());
    }

    @Transactional
    public AvisoDTO insert(AvisoDTO dto) {
        Aviso entity = new Aviso();
        entity.setTitulo(dto.getTitulo());
        entity.setMensagem(dto.getMensagem());
        entity.setDataCriacao(LocalDateTime.now());
        
        entity.setAutorNome(pegarUsuarioLogado());
        
        entity = repository.save(entity);
        return new AvisoDTO(entity);
    }

    private String pegarUsuarioLogado() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.isAuthenticated()) {
                Object principal = authentication.getPrincipal();
                
                if (principal instanceof Usuario) {
                    return ((Usuario) principal).getNome();
                }
                
                String name = authentication.getName();
                return (name != null && !name.equals("anonymousUser")) ? name : "Sistema";
            }
        } catch (Exception e) {
            return "Sistema";
        }
        return "Sistema";
    }

    @Transactional
    public void clearErrorNotifications() {
        repository.deleteAll();
    }
}
