package com.naapi.api.services;

import com.naapi.api.dtos.PeiDTO;
import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.Pei;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.repositories.PeiRepository;
import com.naapi.api.services.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PeiService {

    @Autowired
    private PeiRepository repository;

    @Autowired
    private AlunoRepository alunoRepository;

    @Autowired 
    private FileStorageService fileStorageService;

    @Transactional(readOnly = true)
    public List<PeiDTO> listarPorAluno(Long alunoId) {
        return repository.findByAlunoIdAndAtivoTrue(alunoId).stream()
                .map(PeiDTO::new)
                .collect(Collectors.toList());
    }
    @Transactional(readOnly = true)
    public Page<PeiDTO> listarPorAlunoPaginado(Long alunoId, Pageable pageable) {
        return repository.findByAlunoIdAndAtivoTrue(alunoId, pageable)
                .map(PeiDTO::new);
    }

    @Transactional(readOnly = true)
    public List<PeiDTO> listarHistoricoPorAluno(Long alunoId) {
        return repository.findByAlunoId(alunoId).stream()
                .map(PeiDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Pei buscarPorId(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("PEI não encontrado"));
    }

    @Transactional
    public Pei salvar(Long alunoId, Pei dadosPei, MultipartFile arquivo) throws IOException {
        Aluno aluno = alunoRepository.findById(alunoId)
                .orElseThrow(() -> new RuntimeException("Aluno não encontrado"));

        dadosPei.setAluno(aluno);

        if (arquivo != null && !arquivo.isEmpty()) {
            String nomeSalvo = fileStorageService.storeFile(arquivo);
            
            dadosPei.setNomeArquivoOriginal(arquivo.getOriginalFilename());
            dadosPei.setTipoArquivo(arquivo.getContentType());
            dadosPei.setCaminhoArquivo(nomeSalvo);
        }

        return repository.save(dadosPei);
    }

    @Transactional
    public void delete(Long id) {
        Pei pei = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("PEI não encontrado"));

        pei.setAtivo(false);
        pei.setStatus("CANCELADO");

        if (pei.getCaminhoArquivo() != null) {
            fileStorageService.deleteFile(pei.getCaminhoArquivo());
            
            pei.setCaminhoArquivo(null);
            pei.setNomeArquivoOriginal("[PEI ARQUIVADO/REMOVIDO]");
            
            pei.setAvaliacao("Conteúdo removido ao arquivar.");
        }

        repository.save(pei);
    }
}