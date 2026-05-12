package com.naapi.api.services;

import com.naapi.api.dtos.*;
import com.naapi.api.entities.*;
import com.naapi.api.enums.StatusAluno;
import com.naapi.api.repositories.*;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AlunoService {

    @Autowired private AlunoRepository repository;
    @Autowired private CursoRepository cursoRepository;
    @Autowired private TurmaRepository turmaRepository;
    @Autowired private DiagnosticoRepository diagnosticoRepository;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private TipoAtendimentoRepository tipoAtendimentoRepository;
    
    @Autowired private FileStorageService fileStorageService; 

    @Transactional(readOnly = true)
    public List<AlunoDTO> findAll() {
        
        String emailUsuarioLogado = SecurityContextHolder.getContext().getAuthentication().getName();
        
        
        Usuario usuarioLogado = usuarioRepository.findByEmail(emailUsuarioLogado)
            .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado"));

        List<Aluno> list;

        
        
        
        boolean hasGlobalAccess = usuarioLogado.getCargos().stream()
                .anyMatch(cargo -> 
                    cargo.getAuthority().equals("CARGO_COORDENADOR_NAAPI") ||
                    cargo.getAuthority().equals("CARGO_TECNICO") ||
                    cargo.getAuthority().equals("CARGO_ESTAGIARIO")
                );

        if (hasGlobalAccess) {
            
            list = repository.findByAtivoTrueOrderByNomeAsc();
        } else {
            
            boolean isCoordenadorCurso = usuarioLogado.getCargos().stream().anyMatch(cargo -> cargo.getAuthority().equals("CARGO_COORDENADOR_CURSO"));
            boolean isProfessor = usuarioLogado.getCargos().stream().anyMatch(cargo -> cargo.getAuthority().equals("CARGO_PROFESSOR"));

            if (isCoordenadorCurso) {
                
                Curso cursoCoordenado = usuarioLogado.getCursoCoordenado();
                if (cursoCoordenado != null) {
                    list = repository.findByCursoAndAtivoTrueOrderByNomeAsc(cursoCoordenado);
                } else {
                    list = List.of();
                }
            } else if (isProfessor) {
                
                list = repository.findAlunosDoProfessor(emailUsuarioLogado);
            } else {
                list = List.of();
            }
        }

        return list.stream()
                .map(AlunoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<AlunoDTO> findAllPaginado(Pageable pageable) {
        return repository.findByAtivoTrue(pageable)
                .map(AlunoDTO::new);
    }

    @Transactional(readOnly = true)
    public List<AlunoDTO> findHistorico() {
        return repository.findAll().stream()
                .map(AlunoDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AlunoDTO findById(Long id) {
        Aluno entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado ID: " + id));
        return new AlunoDTO(entity);
    }
    
    @Transactional(readOnly = true)
    public List<AlunoDTO> findByTurma(Long turmaId) {
        return repository.findByTurmasId(turmaId).stream().map(AlunoDTO::new).collect(Collectors.toList());
    }

    @Transactional
    public AlunoDTO atualizarFoto(Long id, MultipartFile file) {
        Aluno aluno = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado ID: " + id));

        String fileName = fileStorageService.storeFile(file);

        String fileDownloadUri = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/")
                .path(fileName)
                .toUriString();

        aluno.setFotoUrl(fileDownloadUri);
        aluno = repository.save(aluno);

        return new AlunoDTO(aluno);
    }

    @Transactional
    public AlunoDTO insert(AlunoCreateDTO dto) {
        Aluno entity = new Aluno();
        
        entity.setNome(dto.getNome() != null ? dto.getNome().toUpperCase() : null);
        entity.setMatricula(dto.getMatricula());
        entity.setEmail(dto.getEmail());
        entity.setCpf(dto.getCpf());
        entity.setDataNascimento(dto.getDataNascimento());
        entity.setTelefone(normalizePhone(dto.getTelefone()));
        entity.setEnderecoResidencialCompleto(dto.getEnderecoResidencialCompleto());
        
        entity.setSemestreIngresso(dto.getSemestreIngresso());
        entity.setTipoAluno(dto.getTipoAluno());
        entity.setAnoIngresso(dto.getAnoIngresso());
        entity.setPeriodoAtual(dto.getPeriodoAtual());
        entity.setTurno(dto.getTurno());
        entity.setSerieAtual(dto.getSerieAtual());
        if (dto.getCursoSecundarioId() != null) {
            entity.setCursoSecundario(cursoRepository.findById(dto.getCursoSecundarioId())
                .orElseThrow(() -> new EntityNotFoundException("Curso secundário não encontrado")));
        }

        if ("TECNICO".equalsIgnoreCase(dto.getTipoAluno())) {
            entity.setCursoSecundario(null);
            entity.setSemestreIngresso(null);
            entity.setPeriodoAtual(null);
        } else if ("GRADUACAO".equalsIgnoreCase(dto.getTipoAluno())) {
            entity.setTurno(null);
            entity.setSerieAtual(null);
        }

        if (dto.getCursoId() != null) {
            entity.setCurso(cursoRepository.findById(dto.getCursoId())
                .orElseThrow(() -> new EntityNotFoundException("Curso não encontrado")));
        }
        
        if (dto.getStatus() != null) entity.setStatus(dto.getStatus());
        else entity.setStatus(StatusAluno.ATIVO); 

        entity.setTurmas(new HashSet<>());
        entity.setDiagnosticos(new ArrayList<>());
        entity.setEmAcompanhamento(false);

        entity = repository.save(entity);
        return new AlunoDTO(entity);
    }

    @Transactional
    public AlunoDTO update(Long id, AlunoInsertDTO dto) {
        Aluno entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado ID: " + id));
        
        copyFullDtoToEntity(dto, entity);
        
        if (entity.getDiagnosticos() != null && !entity.getDiagnosticos().isEmpty()) {
            entity.setEmAcompanhamento(true);
        }
        
        entity = repository.save(entity);
        return new AlunoDTO(entity);
    }

    @Transactional
    public void delete(Long id) {
        Aluno aluno = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Aluno não encontrado"));
        
        aluno.setAtivo(false);
                
        repository.save(aluno);
    }

    private void salvarResponsaveis(List<ResponsavelDTO> dtos, Aluno entity) {
        if (dtos != null) {
            if (entity.getListaResponsaveis() == null) entity.setListaResponsaveis(new ArrayList<>());
            else entity.getListaResponsaveis().clear();

            for (ResponsavelDTO rDto : dtos) {
                Responsavel resp = new Responsavel();
                resp.setNome(rDto.nome());
                resp.setParentesco(rDto.parentesco());
                resp.setTelefone(normalizePhone(rDto.telefone()));
                resp.setEmail(rDto.email());
                resp.setAluno(entity);
                entity.getListaResponsaveis().add(resp);
            }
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

    private void copyFullDtoToEntity(AlunoInsertDTO dto, Aluno entity) {
        if (dto.getNome() != null) entity.setNome(dto.getNome().toUpperCase());
        if (dto.getMatricula() != null) entity.setMatricula(dto.getMatricula());
        if (dto.getEmail() != null) entity.setEmail(dto.getEmail());
        if (dto.getCpf() != null) entity.setCpf(dto.getCpf());
        if (dto.getDataNascimento() != null) entity.setDataNascimento(dto.getDataNascimento());
        if (dto.getTelefone() != null) entity.setTelefone(normalizePhone(dto.getTelefone()));
        if (dto.getEnderecoResidencialCompleto() != null) entity.setEnderecoResidencialCompleto(dto.getEnderecoResidencialCompleto());

        if (dto.getTipoAluno() != null) {
            entity.setTipoAluno(dto.getTipoAluno());
            if ("TECNICO".equalsIgnoreCase(dto.getTipoAluno())) {
                entity.setPeriodoAtual(null);
                entity.setSemestreIngresso(null);
                entity.setCursoSecundario(null);
            }
            if ("GRADUACAO".equalsIgnoreCase(dto.getTipoAluno())) {
                entity.setSerieAtual(null);
                entity.setTurno(null);
            }
        }

        if (dto.getSemestreIngresso() != null) entity.setSemestreIngresso(dto.getSemestreIngresso());
        if (dto.getAnoIngresso() != null) entity.setAnoIngresso(dto.getAnoIngresso());
        if (dto.getPeriodoAtual() != null) entity.setPeriodoAtual(dto.getPeriodoAtual());
        if (dto.getTurno() != null && "TECNICO".equalsIgnoreCase(entity.getTipoAluno())) entity.setTurno(dto.getTurno());
        if (dto.getSerieAtual() != null) entity.setSerieAtual(dto.getSerieAtual());
        
        if (dto.getCursoSecundarioId() != null && !"TECNICO".equalsIgnoreCase(entity.getTipoAluno())) {
            entity.setCursoSecundario(cursoRepository.findById(dto.getCursoSecundarioId())
                .orElseThrow(() -> new EntityNotFoundException("Curso secundário não encontrado")));
        } else {
            entity.setCursoSecundario(null);
        }

        if (dto.getPaisAutorizadosBuscar() != null) entity.setPaisAutorizadosBuscar(dto.getPaisAutorizadosBuscar());
        salvarResponsaveis(dto.getListaResponsaveis(), entity);

        if (dto.getStatus() != null) entity.setStatus(dto.getStatus());
        if (dto.getCursoId() != null) {
            entity.setCurso(cursoRepository.findById(dto.getCursoId())
                .orElseThrow(() -> new EntityNotFoundException("Curso não encontrado")));
        }

        if (dto.getTurmasIds() != null) {
            if (entity.getTurmas() == null) entity.setTurmas(new HashSet<>());
            else entity.getTurmas().clear();
            for (Long tId : dto.getTurmasIds()) {
                entity.getTurmas().add(turmaRepository.findById(tId)
                    .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada")));
            }
        }

        if (dto.getEmAcompanhamento() != null) entity.setEmAcompanhamento(dto.getEmAcompanhamento());
        if (dto.getPrioridade() != null) entity.setPrioridade(dto.getPrioridade());
        if (dto.getProcessoSipac() != null) entity.setProcessoSipac(dto.getProcessoSipac());
        if (dto.getDataLaudo() != null) entity.setDataLaudo(dto.getDataLaudo());
        if (dto.getRealizaProvaOutroEspaco() != null) entity.setRealizaProvaOutroEspaco(dto.getRealizaProvaOutroEspaco());
        if (dto.getPossuiPei() != null) entity.setPossuiPei(dto.getPossuiPei());
        
        if (dto.getAdaptacoesNecessarias() != null) entity.setAdaptacoesNecessarias(dto.getAdaptacoesNecessarias());
        if (dto.getNecessidadesRelatorio() != null) entity.setNecessidadesRelatorio(dto.getNecessidadesRelatorio());
        if (dto.getAnotacoesNaapi() != null) entity.setAnotacoesNaapi(dto.getAnotacoesNaapi());

        if (dto.getAssistenteId() != null) {
            entity.setAssistente(usuarioRepository.findById(dto.getAssistenteId())
                .orElseThrow(() -> new EntityNotFoundException("Assistente não encontrado")));
        } 
        
        if (dto.getMembroNaapiId() != null) {
            entity.setMembroNaapi(usuarioRepository.findById(dto.getMembroNaapiId())
                .orElseThrow(() -> new EntityNotFoundException("Membro NAAPI não encontrado")));
        } 

        if (dto.getTipoAtendimentoId() != null) {
            entity.setTipoAtendimento(tipoAtendimentoRepository.findById(dto.getTipoAtendimentoId())
                .orElseThrow(() -> new EntityNotFoundException("Tipo Atendimento não encontrado")));
        } 

        if (dto.getDiagnosticosIds() != null) {
            if (entity.getDiagnosticos() == null) entity.setDiagnosticos(new ArrayList<>());
            else entity.getDiagnosticos().clear();
            for (Long dId : dto.getDiagnosticosIds()) {
                entity.getDiagnosticos().add(diagnosticoRepository.findById(dId)
                    .orElseThrow(() -> new EntityNotFoundException("Diagnóstico não encontrado")));
            }
        }
    }

    @Transactional
    public void addDiagnostico(Long alunoId, Long diagnosticoId) {
        Aluno aluno = repository.findById(alunoId)
                .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado"));
        
        Diagnostico diag = diagnosticoRepository.findById(diagnosticoId)
                .orElseThrow(() -> new EntityNotFoundException("Diagnóstico não encontrado"));
        
        if (!aluno.getDiagnosticos().contains(diag)) {
            aluno.getDiagnosticos().add(diag);
            aluno.setEmAcompanhamento(true);
            repository.save(aluno);
        }
    }

    @Transactional
    public void removeDiagnostico(Long alunoId, Long diagnosticoId) {
        Aluno aluno = repository.findById(alunoId)
                .orElseThrow(() -> new EntityNotFoundException("Aluno não encontrado"));
        
        Diagnostico diag = diagnosticoRepository.findById(diagnosticoId)
                .orElseThrow(() -> new EntityNotFoundException("Diagnóstico não encontrado"));
        
        if (aluno.getDiagnosticos().contains(diag)) {
            aluno.getDiagnosticos().remove(diag);
            if (aluno.getDiagnosticos().isEmpty()) {
                aluno.setEmAcompanhamento(false);
            }
            repository.save(aluno);
        }
    }

    @Transactional
    public Map<String, Object> importarCsv(MultipartFile file, String tipoAlunoPadrao) {
        int importados = 0;
        int atualizados = 0;
        int erros = 0;
        List<String> mensagensErro = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), detectCharset(file)))) {

            String headerLine = reader.readLine();
            if (headerLine == null) {
                throw new RuntimeException("Arquivo CSV vazio.");
            }

            String separator = headerLine.contains(";") ? ";" : ",";
            String[] headers = headerLine.split(separator, -1);
            Map<String, Integer> headerMap = new HashMap<>();
            for (int i = 0; i < headers.length; i++) {
                headerMap.put(normalizeHeader(headers[i]), i);
            }

            if (!headerMap.containsKey("matricula") || !headerMap.containsKey("nome")) {
                throw new RuntimeException("CSV deve conter ao menos as colunas Matrícula e Nome.");
            }

            String line;
            int lineNum = 1;
            while ((line = reader.readLine()) != null) {
                lineNum++;
                if (line.isBlank()) continue;

                try {
                    String[] cols = line.split(separator, -1);

                    String matricula = getCol(cols, headerMap, "matricula");
                    String nome = getCol(cols, headerMap, "nome");

                    if (matricula == null || matricula.isBlank() || nome == null || nome.isBlank()) {
                        erros++;
                        mensagensErro.add("Linha " + lineNum + ": Matrícula ou Nome vazio.");
                        continue;
                    }

                    String cursoNome = getCol(cols, headerMap, "curso");
                    String statusStr = getCol(cols, headerMap, "status");
                    String cpf = getCol(cols, headerMap, "cpf");
                    String email = getCol(cols, headerMap, "email");

                    Curso curso = null;
                    if (cursoNome != null && !cursoNome.isBlank()) {
                        String cursoUpper = cursoNome.toUpperCase().trim();
                        curso = cursoRepository.findByNome(cursoUpper)
                            .orElseGet(() -> cursoRepository.save(Curso.builder().nome(cursoUpper).build()));
                    }

                    var existente = repository.findByMatricula(matricula.trim());
                    Aluno aluno;
                    boolean isNew = existente.isEmpty();

                    if (isNew) {
                        aluno = new Aluno();
                        aluno.setAtivo(true);
                        aluno.setEmAcompanhamento(false);
                    } else {
                        aluno = existente.get();
                    }

                    aluno.setMatricula(matricula.trim());
                    aluno.setNome(nome.toUpperCase().trim());

                    if (curso != null) aluno.setCurso(curso);
                    if (cpf != null && !cpf.isBlank()) aluno.setCpf(cpf.replaceAll("\\D", ""));
                    if (email != null && !email.isBlank()) aluno.setEmail(email.trim().toLowerCase());

                    if (statusStr != null && !statusStr.isBlank()) {
                        aluno.setStatus(mapStatus(statusStr.trim()));
                        aluno.setAtivo(!"CANCELADO".equalsIgnoreCase(statusStr.trim()));
                    } else if (isNew) {
                        aluno.setStatus(StatusAluno.ATIVO);
                    }

                    // Detectar tipo aluno pelo nome do curso, senão usa o tipo selecionado
                    String tipoDetectado = null;
                    if (cursoNome != null) {
                        String cursoUpper = cursoNome.toUpperCase();
                        if (cursoUpper.contains("TÉCNICO") || cursoUpper.contains("TECNICO") || cursoUpper.contains("INTEGRADO")) {
                            tipoDetectado = "TECNICO";
                        } else if (cursoUpper.contains("GRADUAÇÃO") || cursoUpper.contains("GRADUACAO") || cursoUpper.contains("BACHARELADO") || cursoUpper.contains("LICENCIATURA") || cursoUpper.contains("ENGENHARIA")) {
                            tipoDetectado = "GRADUACAO";
                        }
                    }
                    if (tipoDetectado != null) {
                        aluno.setTipoAluno(tipoDetectado);
                    } else if (tipoAlunoPadrao != null && !tipoAlunoPadrao.isBlank()) {
                        aluno.setTipoAluno(tipoAlunoPadrao.toUpperCase().trim());
                    }

                    repository.save(aluno);

                    if (isNew) importados++;
                    else atualizados++;

                } catch (Exception e) {
                    erros++;
                    mensagensErro.add("Linha " + lineNum + ": " + e.getMessage());
                }
            }

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Erro ao processar o arquivo CSV: " + e.getMessage());
        }

        Map<String, Object> resultado = new HashMap<>();
        resultado.put("importados", importados);
        resultado.put("atualizados", atualizados);
        resultado.put("erros", erros);
        if (!mensagensErro.isEmpty()) {
            resultado.put("detalhesErros", mensagensErro.size() > 10 ? mensagensErro.subList(0, 10) : mensagensErro);
        }
        return resultado;
    }

    private Charset detectCharset(MultipartFile file) {
        try {
            byte[] bytes = file.getBytes();
            // BOM UTF-8
            if (bytes.length >= 3 && bytes[0] == (byte) 0xEF && bytes[1] == (byte) 0xBB && bytes[2] == (byte) 0xBF) {
                return java.nio.charset.StandardCharsets.UTF_8;
            }
            // Tenta detectar se é UTF-8 válido
            String utf8 = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
            if (utf8.contains("\uFFFD")) {
                // Caracteres inválidos em UTF-8, provavelmente Windows-1252
                return Charset.forName("windows-1252");
            }
            return java.nio.charset.StandardCharsets.UTF_8;
        } catch (Exception e) {
            return Charset.forName("windows-1252");
        }
    }

    private String normalizeHeader(String header) {
        return java.text.Normalizer.normalize(header.trim().toLowerCase(), java.text.Normalizer.Form.NFD)
                .replaceAll("[\\p{InCombiningDiacriticalMarks}]", "")
                .replaceAll("[^a-z0-9]", "");
    }

    private String getCol(String[] cols, Map<String, Integer> headerMap, String key) {
        Integer idx = headerMap.get(key);
        if (idx == null || idx >= cols.length) return null;
        String val = cols[idx].trim();
        return val.isEmpty() ? null : val;
    }

    private StatusAluno mapStatus(String statusCsv) {
        String upper = statusCsv.toUpperCase().trim();
        return switch (upper) {
            case "ATIVO" -> StatusAluno.ATIVO;
            case "CANCELADO" -> StatusAluno.CANCELADO;
            case "TRANCADO" -> StatusAluno.TRANCADO;
            case "TRANSFERIDO" -> StatusAluno.TRANSFERIDO;
            case "FORMADO", "CONCLUÍDO", "CONCLUIDO", "EGRESSO" -> StatusAluno.EGRESSO;
            default -> StatusAluno.ATIVO;
        };
    }
}
