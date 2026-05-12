package com.naapi.api.services;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.naapi.api.dtos.FichaAcompanhamentoDTO;
import com.naapi.api.dtos.FichaAcompanhamentoRequestDTO;
import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.FichaAcompanhamentoIndividual;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.repositories.FichaAcompanhamentoIndividualRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class FichaAcompanhamentoService {

    private static final List<String> PHONE_KEYS = List.of(
            "responsavel1Telefone",
            "responsavel2Telefone",
            "companheiroTelefone"
    );

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private FichaAcompanhamentoIndividualRepository repository;

    @Autowired
    private AlunoRepository alunoRepository;

    @Autowired
    private FichaAcompanhamentoPdfService fichaPdfService;

    @Transactional(readOnly = true)
    public FichaAcompanhamentoDTO findLatestByAluno(Long alunoId) {
        return repository.findTopByAlunoIdOrderByUpdatedAtDesc(alunoId)
                .map(FichaAcompanhamentoDTO::new)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<FichaAcompanhamentoDTO> findHistoricoByAluno(Long alunoId) {
        return repository.findByAlunoIdOrderByUpdatedAtDesc(alunoId)
                .stream()
                .map(FichaAcompanhamentoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public FichaAcompanhamentoDTO salvarNovaVersao(Long alunoId, FichaAcompanhamentoRequestDTO request) {
        Aluno aluno = alunoRepository.findById(alunoId)
                .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado ID: " + alunoId));

        FichaAcompanhamentoIndividual ficha = FichaAcompanhamentoIndividual.builder()
                .aluno(aluno)
            .respostasJson(sanitizeFichaRespostasJson(request.getRespostasJson()))
                .consentimentoLgpd(request.getConsentimentoLgpd())
                .tipoAlunoSnapshot(aluno.getTipoAluno())
                .build();

        ficha = repository.save(ficha);
        return new FichaAcompanhamentoDTO(ficha);
    }

    @Transactional(readOnly = true)
    public byte[] gerarPdf(Long alunoId, Long fichaId) {
        Aluno aluno = alunoRepository.findById(alunoId)
                .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado ID: " + alunoId));

        FichaAcompanhamentoIndividual ficha;
        if (fichaId != null) {
            ficha = repository.findById(fichaId)
                    .filter(f -> f.getAluno() != null && alunoId.equals(f.getAluno().getId()))
                    .orElseThrow(() -> new EntityNotFoundException("Ficha não encontrada para o aluno informado."));
        } else {
            ficha = repository.findTopByAlunoIdOrderByUpdatedAtDesc(alunoId)
                    .orElseThrow(() -> new EntityNotFoundException("Nenhuma ficha encontrada para este aluno."));
        }

        return fichaPdfService.gerarPdf(aluno, ficha);
    }

    private String sanitizeFichaRespostasJson(String respostasJson) {
        if (respostasJson == null || respostasJson.isBlank()) {
            return respostasJson;
        }

        try {
            Map<String, Object> map = objectMapper.readValue(respostasJson, new TypeReference<>() {});
            if (map == null) map = new LinkedHashMap<>();

            for (String key : PHONE_KEYS) {
                Object value = map.get(key);
                if (value instanceof String str) {
                    map.put(key, normalizePhone(str));
                }
            }

            return objectMapper.writeValueAsString(map);
        } catch (Exception ex) {
            return respostasJson;
        }
    }

    private String normalizePhone(String value) {
        if (value == null) return null;
        String digits = value.replaceAll("\\D", "");
        if (digits.length() > 11) {
            digits = digits.substring(0, 11);
        }
        return digits;
    }
}
