package com.naapi.api.services;

import com.naapi.api.dtos.LaudoDTO;
import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.Laudo;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.repositories.LaudoRepository;
import com.naapi.api.services.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class LaudoService {

    @Autowired
    private LaudoRepository repository;
    @Autowired
    private AlunoRepository alunoRepository;
    @Autowired
    private FileStorageService fileStorageService;

    @Transactional(readOnly = true)
    public List<LaudoDTO> findByAluno(Long alunoId) {
        
        return repository.findByAlunoIdAndAtivoTrue(alunoId).stream()
                .map(LaudoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LaudoDTO> findHistoricoPorAluno(Long alunoId) {
        
        return repository.findByAlunoId(alunoId).stream()
                .map(LaudoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public LaudoDTO upload(Long alunoId, String titulo, String descricao, String dataEmissao, MultipartFile arquivo) throws IOException {
        Aluno aluno = alunoRepository.findById(alunoId)
                .orElseThrow(() -> new RuntimeException("Aluno não encontrado"));

        Laudo laudo = new Laudo();
        laudo.setTitulo(titulo);
        laudo.setDescricao(descricao);
        laudo.setAtivo(true); 
        
        if (dataEmissao != null && !dataEmissao.isEmpty()) {
            laudo.setDataEmissao(java.time.LocalDate.parse(dataEmissao));
        }

        laudo.setAluno(aluno);

        if (arquivo != null && !arquivo.isEmpty()) {
            String nomeSalvo = fileStorageService.storeFile(arquivo);
            
            laudo.setNomeArquivoOriginal(arquivo.getOriginalFilename());
            laudo.setCaminhoArquivo(nomeSalvo);
            laudo.setTipoArquivo(arquivo.getContentType());
        } else {
            throw new RuntimeException("É obrigatório anexar um arquivo de Laudo/Documento.");
        }

        laudo = repository.save(laudo);
        return new LaudoDTO(laudo);
    }

    @Transactional(readOnly = true)
    public Laudo buscarPorId(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Laudo não encontrado"));
    }
    
    @Transactional
    public void delete(Long id) {
        Laudo laudo = repository.findById(id)
            .orElseThrow(() -> new RuntimeException("Laudo não encontrado"));
        
        
        
        
        laudo.setAtivo(false);
        
        
        if (laudo.getTitulo() != null && !laudo.getTitulo().contains("(CANCELADO)")) {
             laudo.setTitulo(laudo.getTitulo() + " (CANCELADO)");
        }

        
        
        
        
        repository.save(laudo);
    }
}