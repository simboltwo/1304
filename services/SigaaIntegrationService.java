package com.naapi.api.services;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.naapi.api.dtos.AlunoSigaaDTO;
import com.naapi.api.dtos.SigaaDadosDTO;
import com.naapi.api.entities.*;
import com.naapi.api.enums.StatusAluno;
import com.naapi.api.enums.StatusMatriculaTurma;
import com.naapi.api.repositories.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.*;

@Service
public class SigaaIntegrationService {

    @Value("${naapi.robot.path:./sigaa-robot}")
    private String pastaRoboConfigurada;

    @Value("${ROBOT_COMMAND:}")
    private String robotCommandConfigurado;

    @Autowired
    private AlunoRepository alunoRepository;

    @Autowired
    private CursoRepository cursoRepository;
    
    @Autowired
    private TurmaRepository turmaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;
    
    @Autowired
    private CargoRepository cargoRepository;

    @Autowired
    private AvisoRepository avisoRepository;

    @Autowired
    private MatriculaTurmaRepository matriculaTurmaRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PersistenceContext
    private EntityManager entityManager;

    @Autowired
    @Lazy
    private SigaaIntegrationService self;

    @Async
    public void sincronizar(String login, String senha, String cargo) {
        System.out.println(">>> [SIGAA] Iniciando robô em background...");
        SigaaSyncResult result = executarSincronizacao(login, senha, cargo);
        if (result.sucesso()) {
            gerarAvisoSistema("Sincronização Concluída", "A importação do SIGAA foi finalizada com sucesso.");
        } else {
            gerarAvisoSistema("Falha na Sincronização", result.mensagem());
        }
    }

    public SigaaSyncResult sincronizarSync(String login, String senha, String cargo) {
        System.out.println(">>> [SIGAA] Iniciando robô em modo sincrono...");
        return executarSincronizacao(login, senha, cargo);
    }

    private SigaaSyncResult executarSincronizacao(String login, String senha, String cargo) {
        try {
            File diretorio = resolverDiretorioRobo();
            if (!diretorio.exists()) {
                String msg = "Pasta do robô não encontrada: " + diretorio.getAbsolutePath();
                System.err.println(msg);
                return new SigaaSyncResult(false, msg);
            }

            String comandoPython = resolverComandoPython();
            List<String> comando = new ArrayList<>(List.of(comandoPython, "-u", "main.py", login, senha, "--headless"));
            if (cargo != null && !cargo.isBlank()) {
                comando.add("--cargo");
                comando.add(cargo);
            }
            ProcessBuilder pb = new ProcessBuilder(comando);
            pb.directory(diretorio);
            pb.redirectErrorStream(true);

            Process process = pb.start();

            BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()));
            String line;
            String caminhoJson = null;
            List<String> erroLinhas = new ArrayList<>();

            while ((line = reader.readLine()) != null) {
                if (!line.isBlank()) {
                    System.out.println("[Robô]: " + line);
                }

                if (line.contains("JSON_GERADO:")) {
                    caminhoJson = line.split(":", 2)[1].trim();
                } else if (line.toUpperCase().contains("CRITICAL") || line.contains("Error") || line.toUpperCase().contains("ERRO")) {
                    System.err.println("[Robô Erro]: " + line);
                    erroLinhas.add(line.trim());
                }
            }

            int exitCode = process.waitFor();

            if (exitCode == 0 && caminhoJson == null) {
                caminhoJson = buscarJsonMaisRecente(diretorio);
            }

            if (!erroLinhas.isEmpty() && (exitCode != 0 || caminhoJson == null)) {
                String detalhe = erroLinhas.get(erroLinhas.size() - 1);
                return new SigaaSyncResult(false, detalhe);
            }

            if (exitCode == 0 && caminhoJson != null) {
                File arquivoJson = new File(caminhoJson);
                if (!arquivoJson.isAbsolute()) {
                    arquivoJson = new File(diretorio, caminhoJson);
                }

                self.processarDadosJson(arquivoJson);
                return new SigaaSyncResult(true, "Sincronização concluída com sucesso.");
            }

            String detalhe = erroLinhas.isEmpty() ? "O robô encontrou um erro." : erroLinhas.get(erroLinhas.size() - 1);
            return new SigaaSyncResult(false, detalhe);

        } catch (Exception e) {
            e.printStackTrace();
            return new SigaaSyncResult(false, "Falha ao executar a sincronização: " + e.getMessage());
        }
    }

    public record SigaaSyncResult(boolean sucesso, String mensagem) {
    }

    private void gerarAvisoSistema(String titulo, String msg) {
        try {
            Aviso aviso = new Aviso();
            aviso.setTitulo(titulo);
            aviso.setMensagem(msg);
            aviso.setDataCriacao(LocalDateTime.now());
            aviso.setAutorNome("Sistema");
            
            avisoRepository.save(aviso);
        } catch (Exception e) {
            System.err.println("Erro ao salvar aviso: " + e.getMessage());
        }
    }

    private String buscarJsonMaisRecente(File diretorio) {
        File[] arquivos = diretorio.listFiles((dir, name) -> name.toLowerCase().endsWith(".json"));
        if (arquivos != null && arquivos.length > 0) {
            Arrays.sort(arquivos, Comparator.comparingLong(File::lastModified).reversed());
            return arquivos[0].getName();
        }
        return null;
    }

    private File resolverDiretorioRobo() {
        File dir = new File(pastaRoboConfigurada);
        if (!dir.isAbsolute()) {
            dir = Paths.get(System.getProperty("user.dir"), pastaRoboConfigurada).toFile();
        }
        return dir;
    }

    private boolean isWindows() {
        String os = System.getProperty("os.name");
        return os != null && os.toLowerCase().contains("win");
    }

    private String resolverComandoPython() {
        if (robotCommandConfigurado != null && !robotCommandConfigurado.isBlank()) {
            return robotCommandConfigurado.trim();
        }
        return isWindows() ? "python" : "python3";
    }

    @Transactional
    public void processarDadosJson(File arquivoJson) {
        try {
            if (!arquivoJson.exists()) {
                throw new RuntimeException("Arquivo JSON não encontrado no caminho: " + arquivoJson.getAbsolutePath());
            }

            ObjectMapper mapper = new ObjectMapper();
            SigaaDadosDTO[] listaDeTurmas = mapper.readValue(arquivoJson, SigaaDadosDTO[].class);
            
            if (listaDeTurmas == null || listaDeTurmas.length == 0) {
                System.out.println(">>> Nenhum dado encontrado no JSON.");
                return;
            }

            System.out.println(">>> Processando integração de " + listaDeTurmas.length + " turmas no banco de dados...");

            String nomeCargoProfessor = "CARGO_PROFESSOR"; 
            Cargo roleProfessor = cargoRepository.findByAutoridade(nomeCargoProfessor);
            if (roleProfessor == null) {
                roleProfessor = new Cargo();
                roleProfessor.setAutoridade(nomeCargoProfessor);
                roleProfessor = cargoRepository.save(roleProfessor);
            }

            for (SigaaDadosDTO dados : listaDeTurmas) {
                
                String nomeTurma = dados.disciplina();
                Turma turma = turmaRepository.findByNome(nomeTurma)
                        .orElseGet(() -> turmaRepository.save(Turma.builder().nome(nomeTurma).build()));
                
                if (dados.horario() != null && !dados.horario().isEmpty()) {
                    turma.setHorario(dados.horario());
                    turma = turmaRepository.save(turma);
                }

                if (dados.professor() != null && dados.professor().email() != null && !dados.professor().email().isEmpty()) {
                    
                    String emailProfessor = dados.professor().email().trim().toLowerCase();
                    
                    Optional<Usuario> professorOpt = usuarioRepository.findByEmail(emailProfessor);
                    Usuario professor;

                    if (professorOpt.isPresent()) {
                        professor = professorOpt.get();
                    } else {
                        String nomeProf = dados.professor().nome() != null 
                                ? dados.professor().nome().toUpperCase().trim() 
                                : "PROFESSOR DESCONHECIDO";
                        
                        professor = new Usuario();
                        professor.setNome(nomeProf);
                        professor.setEmail(emailProfessor);
                        professor.setSenha(passwordEncoder.encode("mudar123"));
                        professor.setAtivo(true);
                        professor.setCargo(nomeCargoProfessor); 
                        
                        professor.setCargos(new HashSet<>());
                        professor.getCargos().add(roleProfessor);
                        professor.setTurmas(new HashSet<>());
                    }

                    if (dados.professor().foto() != null && !dados.professor().foto().isEmpty()) {
                        professor.setFotoUrl(dados.professor().foto());
                    }

                    professor = usuarioRepository.save(professor);
                    vincularProfessorTurma(professor.getId(), turma.getId());
                }

                if (dados.alunos() != null) {
                    for (AlunoSigaaDTO alunoSigaa : dados.alunos()) {
                        if (alunoSigaa.nome() == null) continue;

                        try {
                            String nomeCurso = alunoSigaa.curso() == null ? "NÃO INFORMADO" : alunoSigaa.curso().toUpperCase().trim();
                            
                            Curso curso = cursoRepository.findByNome(nomeCurso)
                                    .orElseGet(() -> cursoRepository.save(new Curso(null, nomeCurso)));

                            Aluno aluno = alunoRepository.findByMatricula(alunoSigaa.matricula())
                                    .orElse(new Aluno());

                            aluno.setMatricula(alunoSigaa.matricula());
                            aluno.setNome(alunoSigaa.nome().toUpperCase().trim());
                            aluno.setCurso(curso);
                            
                            if (alunoSigaa.email() != null && !alunoSigaa.email().isEmpty()) {
                                aluno.setEmail(alunoSigaa.email().trim().toLowerCase());
                            }
                            
                            if (aluno.getStatus() == null) {
                                aluno.setStatus(StatusAluno.ATIVO);
                            }

                            aluno = alunoRepository.save(aluno);
                            vincularAlunoTurma(aluno.getId(), turma.getId());
                            garantirMatriculaTurma(aluno, turma);

                        } catch (Exception e) {
                            System.err.println("Erro ao persistir aluno " + alunoSigaa.nome() + ": " + e.getMessage());
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("Erro ao ler/processar JSON: " + e.getMessage());
            throw new RuntimeException(e);
        }
    }

    private void vincularProfessorTurma(Long usuarioId, Long turmaId) {
        try {
            String sqlCheck = "SELECT count(*) FROM tb_professores_turmas WHERE usuario_id = :uid AND turma_id = :tid";
            Number count = (Number) entityManager.createNativeQuery(sqlCheck)
                    .setParameter("uid", usuarioId)
                    .setParameter("tid", turmaId)
                    .getSingleResult();

            if (count.longValue() == 0) {
                String sqlInsert = "INSERT INTO tb_professores_turmas (usuario_id, turma_id) VALUES (:uid, :tid)";
                entityManager.createNativeQuery(sqlInsert)
                        .setParameter("uid", usuarioId)
                        .setParameter("tid", turmaId)
                        .executeUpdate();
            }
        } catch (Exception e) {
        }
    }

    private void vincularAlunoTurma(Long alunoId, Long turmaId) {
        try {
            String sqlCheck = "SELECT count(*) FROM tb_alunos_turmas WHERE aluno_id = :aid AND turma_id = :tid";
            Number count = (Number) entityManager.createNativeQuery(sqlCheck)
                    .setParameter("aid", alunoId)
                    .setParameter("tid", turmaId)
                    .getSingleResult();

            if (count.longValue() == 0) {
                String sqlInsert = "INSERT INTO tb_alunos_turmas (aluno_id, turma_id) VALUES (:aid, :tid)";
                entityManager.createNativeQuery(sqlInsert)
                        .setParameter("aid", alunoId)
                        .setParameter("tid", turmaId)
                        .executeUpdate();
            }
        } catch (Exception e) {
        }
    }

    private void garantirMatriculaTurma(Aluno aluno, Turma turma) {
        try {
            MatriculaTurma existente = matriculaTurmaRepository
                    .findByTurmaIdAndAlunoId(turma.getId(), aluno.getId())
                    .orElse(null);

            if (existente == null) {
                MatriculaTurma matricula = MatriculaTurma.builder()
                        .aluno(aluno)
                        .turma(turma)
                        .status(StatusMatriculaTurma.MATRICULADO)
                        .build();
                matriculaTurmaRepository.save(matricula);
                return;
            }

            if (existente.getStatus() == null) {
                existente.setStatus(StatusMatriculaTurma.MATRICULADO);
                matriculaTurmaRepository.save(existente);
            }
        } catch (Exception e) {
        }
    }
}
