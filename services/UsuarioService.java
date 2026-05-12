package com.naapi.api.services;

import com.naapi.api.dtos.RegisterDTO;
import com.naapi.api.dtos.UsuarioResponseDTO;
import com.naapi.api.dtos.UsuarioUpdateDTO;
import com.naapi.api.entities.Curso;
import com.naapi.api.entities.Cargo;
import com.naapi.api.entities.Usuario;
import com.naapi.api.enums.TipoCargo;
import com.naapi.api.repositories.CursoRepository;
import com.naapi.api.repositories.CargoRepository;
import com.naapi.api.repositories.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.naapi.api.services.FileStorageService;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UsuarioService {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private CargoRepository cargoRepository;

    @Autowired
    private CursoRepository cursoRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private FileStorageService fileStorageService;


    @Transactional(readOnly = true)
    public List<UsuarioResponseDTO> findAll() {
        return usuarioRepository.findByAtivoTrue().stream()
                .map(UsuarioResponseDTO::new)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public Page<UsuarioResponseDTO> findAllPaginado(Pageable pageable) {
        return usuarioRepository.findByAtivoTrue(pageable)
                .map(UsuarioResponseDTO::new);
    }

    public UsuarioResponseDTO buscarPorId(Long id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não existe."));
        return new UsuarioResponseDTO(usuario);
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponseDTO> findAllHistorico() {
        return usuarioRepository.findAll().stream()
                .map(UsuarioResponseDTO::new)
                .collect(Collectors.toList());
    }

    public Usuario findByEmail(String email) {
        return usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário nao encontrado."));
    }

    @Transactional
    public Usuario criarUsuario(RegisterDTO data) {
        if (usuarioRepository.findByEmail(data.email()).isPresent()) {
            throw new RuntimeException("Esse email já está cadastrado no sistema.");
        }

        String cargoName = data.cargo();
        
        if (cargoName == null || cargoName.trim().isEmpty()) {
            cargoName = "CARGO_ESTAGIARIO";
        } else if (!cargoName.startsWith("CARGO_")) {
            cargoName = "CARGO_" + cargoName;
        }

        try {
            TipoCargo.valueOf(cargoName); 
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("O cargo " + cargoName + " não é válido.");
        }

        Cargo cargo = cargoRepository.findByAutoridade(cargoName);
        if (cargo == null) {
            throw new RuntimeException("O perfil " + cargoName + " não existe no sistema.");
        }

        Usuario novoUsuario = new Usuario();
        novoUsuario.setNome(data.nome() != null ? data.nome().toUpperCase() : null);
        novoUsuario.setEmail(data.email());
        novoUsuario.setAtivo(true);
        novoUsuario.setSenha(passwordEncoder.encode(data.senha()));
        novoUsuario.setMatricula(data.matricula());
        novoUsuario.setTelefone(data.telefone());
        
        novoUsuario.setCargos(new HashSet<>(Collections.singletonList(cargo)));
        novoUsuario.setCargo(cargoName);
        novoUsuario.setTurmas(new HashSet<>()); 

        if (cargoName.equals(TipoCargo.CARGO_COORDENADOR_CURSO.name())) {
            if (data.cursoId() == null) {
                throw new RuntimeException("É obrigatório informar o ID do curso para cadastrar um Coordenador de Curso.");
            }
            Curso curso = cursoRepository.findById(data.cursoId())
                    .orElseThrow(() -> new RuntimeException("Curso não encontrado com ID: " + data.cursoId()));
            novoUsuario.setCursoCoordenado(curso);
        }

        return usuarioRepository.save(novoUsuario);
    }

    @Transactional
    public UsuarioResponseDTO atualizar(Long id, UsuarioUpdateDTO dados) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));

        
        String emailLogado = SecurityContextHolder.getContext().getAuthentication().getName();
        Usuario usuarioLogado = usuarioRepository.findByEmail(emailLogado)
                .orElseThrow(() -> new RuntimeException("Erro de autenticação"));

        boolean isAdmin = usuarioLogado.getCargo().equals("CARGO_COORDENADOR_NAAPI");
        boolean isProprioUsuario = usuarioLogado.getId().equals(id);

        if (!isAdmin && !isProprioUsuario) {
            throw new RuntimeException("Acesso negado: Você não pode alterar dados de outro usuário.");
        }
        

        
        if (dados.nome() != null) usuario.setNome(dados.nome().toUpperCase());
        if (dados.email() != null) usuario.setEmail(dados.email());
        if (dados.matricula() != null) usuario.setMatricula(dados.matricula());
        if (dados.telefone() != null) usuario.setTelefone(dados.telefone());

        
        if (dados.senha() != null && !dados.senha().trim().isEmpty()) {
            usuario.setSenha(passwordEncoder.encode(dados.senha()));
        }

        
        if (isAdmin) {
            if (dados.ativo() != null) usuario.setAtivo(dados.ativo());
            
            if (dados.cargo() != null && !dados.cargo().isEmpty()) {
                String cargoName = dados.cargo();
                if (!cargoName.startsWith("CARGO_")) cargoName = "CARGO_" + cargoName;
                
                try {
                    TipoCargo.valueOf(cargoName);
                } catch (IllegalArgumentException e) {
                    throw new RuntimeException("Erro: Perfil inválido para atualização.");
                }

                Cargo cargo = cargoRepository.findByAutoridade(cargoName);
                if (cargo != null) {
                    usuario.setCargos(new HashSet<>(Collections.singletonList(cargo)));
                    usuario.setCargo(cargoName);
                }
            }
        }

        usuario = usuarioRepository.save(usuario);

        return new UsuarioResponseDTO(usuario);
    }

    @Transactional
    public void delete(Long id) {
        if (!usuarioRepository.existsById(id)) {
            throw new RuntimeException("Usuário não encontrado");
        }
        Usuario usuario = usuarioRepository.findById(id).get();
        
        usuario.setAtivo(false);
        
        usuarioRepository.save(usuario);
    }

    @Transactional
    public UsuarioResponseDTO atualizarFoto(Long id, MultipartFile file) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));

        if (usuario.getFotoUrl() != null && usuario.getFotoUrl().contains("/uploads/")) {
            try {
                String nomeAntigo = usuario.getFotoUrl().substring(usuario.getFotoUrl().lastIndexOf("/") + 1);
                fileStorageService.deleteFile(nomeAntigo);
            } catch (Exception e) {
                System.err.println("Não foi possível apagar a foto antiga: " + e.getMessage());
            }
        }

        String fileName = fileStorageService.storeFile(file);

        String fileDownloadUri = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/")
                .path(fileName)
                .toUriString();

        usuario.setFotoUrl(fileDownloadUri);
        usuario = usuarioRepository.save(usuario);

        return new UsuarioResponseDTO(usuario);
    }
}
