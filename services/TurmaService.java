package com.naapi.api.services;

import com.naapi.api.dtos.AlunoDTO;
import com.naapi.api.dtos.MatriculaTurmaDTO;
import com.naapi.api.dtos.MatriculaTurmaRequestDTO;
import com.naapi.api.dtos.TurmaDTO;
import com.naapi.api.entities.Curso;
import com.naapi.api.entities.MatriculaTurma;
import com.naapi.api.entities.Turma;
import com.naapi.api.entities.Usuario;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.repositories.CursoRepository;
import com.naapi.api.repositories.MatriculaTurmaRepository;
import com.naapi.api.repositories.TurmaRepository;
import com.naapi.api.repositories.UsuarioRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class TurmaService {

    @Autowired
    private TurmaRepository turmaRepository;
    
    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private CursoRepository cursoRepository;

    @Autowired
    private AlunoRepository alunoRepository;

    @Autowired
    private MatriculaTurmaRepository matriculaTurmaRepository;

    @Transactional(readOnly = true)
    public List<TurmaDTO> findAll() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Usuário não encontrado"));

        List<Turma> list;

        boolean hasGlobalAccess = usuario.getCargos().stream()
                .anyMatch(c -> c.getAuthority().equals("CARGO_COORDENADOR_NAAPI") || 
                               c.getAuthority().equals("CARGO_TECNICO") ||
                               c.getAuthority().equals("CARGO_ESTAGIARIO"));

        if (hasGlobalAccess) {
            list = turmaRepository.findByAtivoTrue();
        } else {
            boolean isCoordCurso = usuario.getCargos().stream().anyMatch(c -> c.getAuthority().equals("CARGO_COORDENADOR_CURSO"));
            boolean isProfessor = usuario.getCargos().stream().anyMatch(c -> c.getAuthority().equals("CARGO_PROFESSOR"));

            if (isCoordCurso) {
                Curso curso = usuario.getCursoCoordenado();
                if (curso != null) {
                    list = turmaRepository.findByCursosIdAndAtivoTrue(curso.getId());
                } else {
                    list = List.of();
                }
            } else if (isProfessor) {
                list = turmaRepository.findByProfessorEmail(email);
            } else {
                list = List.of();
            }
        }

        return list.stream().map(TurmaDTO::new).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<TurmaDTO> findAllPaginado(Pageable pageable) {
        return turmaRepository.findByAtivoTrue(pageable).map(TurmaDTO::new);
    }

    @Transactional(readOnly = true)
    public Page<TurmaDTO> findHistoricoPaginado(Pageable pageable) {
        return turmaRepository.findAll(pageable).map(TurmaDTO::new);
    }

    @Transactional(readOnly = true)
    public List<TurmaDTO> findByProfessor(String email) {
        Usuario professor = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
        
        return professor.getTurmas().stream()
                .filter(Turma::isAtivo) 
                .map(TurmaDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TurmaDTO findById(Long id) {
        Turma entity = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada com ID: " + id));
        
        return new TurmaDTO(entity);
    }

    @Transactional
    public TurmaDTO insert(TurmaDTO dto) {
        Turma entity = new Turma();
        copyDtoToEntity(dto, entity);
        entity = turmaRepository.save(entity);
        return new TurmaDTO(entity);
    }

    @Transactional
    public TurmaDTO update(Long id, TurmaDTO dto) {
        Turma entity = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada com ID: " + id));
        
        copyDtoToEntity(dto, entity);
        
        entity = turmaRepository.save(entity);
        return new TurmaDTO(entity);
    }

    private void copyDtoToEntity(TurmaDTO dto, Turma entity) {
        if (dto.getNome() != null) {
            entity.setNome(dto.getNome().toUpperCase());
        }

        entity.setHorario(dto.getHorario());
        entity.setAno(dto.getAno());
        entity.setTurno(dto.getTurno());

            if (dto.getCodigo() != null) {
                entity.setCodigo(dto.getCodigo());
            }

            try {
                if (dto.getPeriodoInicio() != null) {
                    entity.setPeriodoInicio(java.time.LocalDate.parse(dto.getPeriodoInicio()));
                } else {
                    entity.setPeriodoInicio(null);
                }

                if (dto.getPeriodoFim() != null) {
                    entity.setPeriodoFim(java.time.LocalDate.parse(dto.getPeriodoFim()));
                } else {
                    entity.setPeriodoFim(null);
                }
            } catch (Exception ex) {
            }

        if (dto.getTipoTurma() != null) entity.setTipoTurma(dto.getTipoTurma());
        if (dto.getModalidade() != null) entity.setModalidade(dto.getModalidade());
        if (dto.getSituacao() != null) entity.setSituacao(dto.getSituacao());
        entity.setLocal(dto.getLocal());

        
        if (dto.getCursos() != null) {
            if (entity.getCursos() == null) {
                entity.setCursos(new HashSet<>());
            } else {
                entity.getCursos().clear();
            }
            for (var c : dto.getCursos()) {
                if (c != null && c.getId() != null) {
                    Curso curso = cursoRepository.findById(c.getId())
                            .orElseThrow(() -> new EntityNotFoundException("Curso não encontrado com ID: " + c.getId()));
                    entity.getCursos().add(curso);
                }
            }
        }

        
        
        
        if (dto.getProfessor() != null && dto.getProfessor().getId() != null) {
            Usuario professor = usuarioRepository.findById(dto.getProfessor().getId())
                    .orElseThrow(() -> new EntityNotFoundException("Professor não encontrado com ID: " + dto.getProfessor().getId()));
            
            if (entity.getProfessores() == null) {
                entity.setProfessores(new HashSet<>());
            } else {
                entity.getProfessores().clear(); 
            }
            entity.getProfessores().add(professor);
        } else if (dto.getProfessor() == null) {
            
            
             if (entity.getProfessores() != null) {
                 entity.getProfessores().clear();
             }
        }
    }

    public Turma findByIdEntity(Long id) {
        return turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada com ID: " + id));


    }

    @Transactional
    public void delete(Long id) {
        Turma turma = turmaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada"));
        
        turma.setAtivo(false); 
        turmaRepository.save(turma);
    }

    @Transactional(readOnly = true)
    public List<TurmaDTO> findByCurso(Long cursoId) {
        List<Turma> list = turmaRepository.findByCursosId(cursoId);
        return list.stream()
                .filter(Turma::isAtivo)
                .map(TurmaDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public MatriculaTurmaDTO adicionarAlunoComStatus(Long turmaId, MatriculaTurmaRequestDTO dto) {
        if (dto == null || dto.alunoId() == null || dto.status() == null) {
            throw new RuntimeException("Dados de matricula invalidos");
        }

        Turma turma = turmaRepository.findById(turmaId)
            .orElseThrow(() -> new RuntimeException("Turma não encontrada"));

        boolean podeTerDependencia = turma.getTipoTurma() != null && turma.getTipoTurma().name().equals("TECNICO");

        var aluno = alunoRepository.findById(dto.alunoId())
            .orElseThrow(() -> new RuntimeException("Aluno não encontrado"));

        MatriculaTurma existente = matriculaTurmaRepository.findByTurmaIdAndAlunoId(turmaId, dto.alunoId()).orElse(null);
        if (existente != null) {
            if (existente.getStatus() == dto.status()) {
                throw new RuntimeException("Aluno já está com esse status nesta turma");
            }
            existente.setStatus(dto.status());
            existente.setEmDependencia(Boolean.TRUE.equals(dto.emDependencia()) && podeTerDependencia);
            existente = matriculaTurmaRepository.save(existente);
            return new MatriculaTurmaDTO(existente);
        }

        if (aluno.getTurmas() == null) {
            aluno.setTurmas(new HashSet<>());
        }
        aluno.getTurmas().add(turma);
        alunoRepository.save(aluno);

        MatriculaTurma matricula = MatriculaTurma.builder()
                .aluno(aluno)
                .turma(turma)
                .build();

        matricula.setStatus(dto.status());
        matricula.setEmDependencia(Boolean.TRUE.equals(dto.emDependencia()) && podeTerDependencia);
        matricula = matriculaTurmaRepository.save(matricula);

        return new MatriculaTurmaDTO(matricula);
    }

    @Transactional
    public MatriculaTurmaDTO atualizarStatusMatricula(Long turmaId, Long alunoId, MatriculaTurmaRequestDTO dto) {
        if (dto == null || dto.status() == null) {
            throw new RuntimeException("Status invalido");
        }

        MatriculaTurma matricula = matriculaTurmaRepository.findByTurmaIdAndAlunoId(turmaId, alunoId)
            .orElseThrow(() -> new RuntimeException("Matricula não encontrada"));

        boolean podeTerDependencia = matricula.getTurma().getTipoTurma() != null && matricula.getTurma().getTipoTurma().name().equals("TECNICO");

        matricula.setStatus(dto.status());
        matricula.setEmDependencia(Boolean.TRUE.equals(dto.emDependencia()) && podeTerDependencia);
        matricula = matriculaTurmaRepository.save(matricula);
        return new MatriculaTurmaDTO(matricula);
    }

    @Transactional(readOnly = true)
    public List<MatriculaTurmaDTO> listarMatriculas(Long turmaId) {
        return matriculaTurmaRepository.findByTurmaId(turmaId).stream()
                .map(MatriculaTurmaDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Set<AlunoDTO> listarAlunosDaTurma(Long turmaId) {
        return matriculaTurmaRepository.findByTurmaId(turmaId).stream()
                .map(m -> new AlunoDTO(m.getAluno()))
                .collect(Collectors.toSet());
    }
}
