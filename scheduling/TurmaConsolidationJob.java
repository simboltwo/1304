package com.naapi.api.scheduling;

import com.naapi.api.entities.Turma;
import com.naapi.api.enums.SituacaoTurma;
import com.naapi.api.repositories.TurmaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Component
public class TurmaConsolidationJob {

    @Autowired
    private TurmaRepository turmaRepository;

    // Executa diariamente à meia-noite
    @Scheduled(cron = "0 0 0 * * ?")
    @Transactional
    public void consolidateFinishedTurmas() {
        LocalDate today = LocalDate.now();
        List<Turma> turmas = turmaRepository.findByAtivoTrue();
        for (Turma t : turmas) {
            try {
                if (t.getPeriodoFim() != null && t.getPeriodoFim().isBefore(today)) {
                    if (t.getSituacao() == null || t.getSituacao() != SituacaoTurma.CONSOLIDADA) {
                        t.setSituacao(SituacaoTurma.CONSOLIDADA);
                        turmaRepository.save(t);
                    }
                }
            } catch (Exception ex) {
                // ignore individual errors
            }
        }
    }
}
