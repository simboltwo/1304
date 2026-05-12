package com.naapi.api.services;

import com.naapi.api.dtos.DashboardStatsDTO;
import com.naapi.api.dtos.GraficoDadosDTO;
import com.naapi.api.entities.Aluno;
import com.naapi.api.entities.Turma;
import com.naapi.api.entities.Usuario;
import com.naapi.api.enums.StatusAtendimento;
import com.naapi.api.repositories.AlunoRepository;
import com.naapi.api.repositories.AtendimentoRepository;
import com.naapi.api.repositories.TurmaRepository;
import com.naapi.api.repositories.UsuarioRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class DashboardService {

    @Autowired
    private AlunoRepository alunoRepository;

    @Autowired
    private AtendimentoRepository atendimentoRepository;
    
    @Autowired
    private TurmaRepository turmaRepository; 
    
    @Autowired
    private UsuarioRepository usuarioRepository;

    @Transactional(readOnly = true)
    public DashboardStatsDTO getStats(String emailUsuario) {
        
        Usuario usuario = usuarioRepository.findByEmail(emailUsuario)
                .orElseThrow(() -> new EntityNotFoundException("Usuário não encontrado"));

        boolean isGlobal = hasGlobalAccess(usuario);
        
        boolean isProfessor = !isGlobal && usuario.getCargos().stream().anyMatch(c -> c.getAuthority().equals("CARGO_PROFESSOR"));
        
        boolean isCoordCurso = !isGlobal && !isProfessor && usuario.getCargos().stream().anyMatch(c -> c.getAuthority().equals("CARGO_COORDENADOR_CURSO"));

        
        long atendimentosHoje = 0;
        long alunosEmAcompanhamento = 0;
        long realizados = 0; 
        long pendentes = 0;

        LocalDateTime inicioDia = LocalDate.now().atStartOfDay();
        LocalDateTime fimDia = LocalDate.now().atTime(LocalTime.MAX);

        
        if (isProfessor) {
            
            alunosEmAcompanhamento = alunoRepository.countByEmAcompanhamentoTrue();
            
            
            
            List<Turma> turmasDoProf = turmaRepository.findByProfessorEmail(emailUsuario);
            realizados = turmasDoProf.size(); 
            
            
            atendimentosHoje = 0;
            pendentes = 0;
        } else if (isCoordCurso && usuario.getCursoCoordenado() != null) {
            
            Long cursoId = usuario.getCursoCoordenado().getId();
            
            atendimentosHoje = atendimentoRepository.countByDataHoraBetweenAndAlunoCursoId(inicioDia, fimDia, cursoId);
            alunosEmAcompanhamento = alunoRepository.countByEmAcompanhamentoTrueAndCursoId(cursoId);
            realizados = atendimentoRepository.countByStatusAndAlunoCursoId(StatusAtendimento.REALIZADO, cursoId);
            pendentes = atendimentoRepository.countByStatusAndAlunoCursoId(StatusAtendimento.AGENDADO, cursoId);
            
        } else {
            
            atendimentosHoje = atendimentoRepository.countByDataHoraBetween(inicioDia, fimDia);
            alunosEmAcompanhamento = alunoRepository.countByEmAcompanhamentoTrue();
            realizados = atendimentoRepository.countByStatus(StatusAtendimento.REALIZADO);
            pendentes = atendimentoRepository.countByStatus(StatusAtendimento.AGENDADO);
        }

        return new DashboardStatsDTO(atendimentosHoje, alunosEmAcompanhamento, realizados, pendentes);
    }

    @Transactional(readOnly = true)
    public List<GraficoDadosDTO> getGraficoCursos() {
        return alunoRepository.countAlunosPorCurso();
    }

    @Transactional(readOnly = true)
    public List<GraficoDadosDTO> getGraficoDiagnosticos() {
        Usuario usuario = getUsuarioLogado();
        
        if (isApenasProfessor(usuario)) {
            
            return new ArrayList<>(); 
        }
        
        if (isCoordCursoRestrito(usuario)) {
            return alunoRepository.countAlunosPorDiagnosticoAndCursoId(usuario.getCursoCoordenado().getId());
        }
        
        return alunoRepository.countAlunosPorDiagnostico();
    }

    @Transactional(readOnly = true)
    public List<GraficoDadosDTO> getEvolucaoAtendimentos() {
        
        Usuario usuario = getUsuarioLogado();
        if (isApenasProfessor(usuario)) {
            return new ArrayList<>();
        }

        LocalDateTime seisMesesAtras = LocalDateTime.now().minusMonths(6);
        List<Object[]> resultados = atendimentoRepository.findEvolucaoMensal(seisMesesAtras);
        List<GraficoDadosDTO> grafico = new ArrayList<>();

        for (Object[] obj : resultados) {
            String mes = (String) obj[0];
            Number qtd = (Number) obj[1];
            grafico.add(new GraficoDadosDTO(mes, qtd.longValue()));
        }

        return grafico;
    }

    @Transactional(readOnly = true)
    public List<GraficoDadosDTO> getGraficoCursosEmAcompanhamento() {
        Usuario usuario = getUsuarioLogado();

        if (isApenasProfessor(usuario)) {
            
            return new ArrayList<>();
        }

        if (isCoordCursoRestrito(usuario)) {
            return alunoRepository.countAlunosEmAcompanhamentoPorCursoId(usuario.getCursoCoordenado().getId());
        }
        return alunoRepository.countAlunosEmAcompanhamentoPorCurso();
    }
    
    
    
    private Usuario getUsuarioLogado() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("Usuário logado não encontrado"));
    }
    
    private boolean hasGlobalAccess(Usuario u) {
        return u.getCargos().stream().anyMatch(c -> 
            c.getAuthority().equals("CARGO_COORDENADOR_NAAPI") || 
            c.getAuthority().equals("CARGO_TECNICO") ||
            c.getAuthority().equals("CARGO_ESTAGIARIO")
        );
    }
    
    private boolean isApenasProfessor(Usuario u) {
        boolean global = hasGlobalAccess(u);
        boolean prof = u.getCargos().stream().anyMatch(c -> c.getAuthority().equals("CARGO_PROFESSOR"));
        return prof && !global;
    }
    
    private boolean isCoordCursoRestrito(Usuario u) {
        boolean global = hasGlobalAccess(u);
        boolean coord = u.getCargos().stream().anyMatch(c -> c.getAuthority().equals("CARGO_COORDENADOR_CURSO"));
        return coord && !global && u.getCursoCoordenado() != null;
    }
}
