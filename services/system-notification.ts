import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, interval, of, forkJoin } from 'rxjs';
import { switchMap, startWith, catchError, map, filter } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

import { AlunoService } from './aluno';
import { AtendimentoService } from './atendimento';
import { UsuarioService } from './usuario';
import { DiagnosticoService } from './diagnostico';
import { AuthService } from './auth';
import { Aviso } from '../models/aviso.model';

@Injectable({
  providedIn: 'root'
})
export class SystemNotificationService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);

  private alunoService = inject(AlunoService);
  private atendimentoService = inject(AtendimentoService);
  private usuarioService = inject(UsuarioService);
  private diagnosticoService = inject(DiagnosticoService);

  private readonly API_URL = `${environment.apiUrl}/avisos`;

  private notificationsSubject = new BehaviorSubject<string[]>([
    "SISTEMA: Carregando atualizações do NAAPI..."
  ]);

  public notifications$ = this.notificationsSubject.asObservable();

  constructor() {
    this.iniciarPolling();
  }

  private iniciarPolling() {
    interval(60000)
      .pipe(
        startWith(0),
        filter(() => this.authService.isAuthenticated()),
        switchMap(() => this.fetchAllSystemEvents())
      )
      .subscribe((mensagens) => {
        if (mensagens.length > 0) {
          this.notificationsSubject.next(mensagens);
        } else {
          this.notificationsSubject.next(["SISTEMA: Tudo atualizado. Nenhuma pendência urgente."]);
        }
      });
  }

  private fetchAllSystemEvents() {
    const isProfessorRestrito = this.authService.hasRole('CARGO_PROFESSOR') &&
                                !this.authService.hasAnyRole(['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO', 'CARGO_ESTAGIARIO', 'CARGO_COORDENADOR_CURSO']);

    const atendimentosObs$ = isProfessorRestrito
      ? of([])
      : this.atendimentoService.findAll().pipe(catchError(() => of([])));

    return forkJoin({
      avisos: this.fetchAvisosBackend(),
      alunos: this.alunoService.findAll().pipe(catchError(() => of([]))),
      atendimentos: atendimentosObs$,
      usuarios: this.usuarioService.findAll().pipe(catchError(() => of([]))),
      diagnosticos: this.diagnosticoService.findAll().pipe(catchError(() => of([])))
    }).pipe(
      map(results => {
        let todasNotificacoes: string[] = [];

        if (results.avisos && results.avisos.length > 0) {
          todasNotificacoes = [...todasNotificacoes, ...results.avisos];
        }

        const hoje = new Date().toISOString().split('T')[0];
        const atendimentosHoje = results.atendimentos.filter((a: any) => a.dataHora && a.dataHora.startsWith(hoje) && a.status === 'AGENDADO');

        atendimentosHoje.forEach((at: any) => {
          todasNotificacoes.push(`AGENDA HOJE: Atendimento para ${at.nomeAluno || 'Estudante'} às ${at.dataHora.split('T')[1].substring(0, 5)}`);
        });

        const alunosPrioridade = results.alunos.filter((a: any) => a.prioridade === 'ALTA' || a.prioridade === 'Alta');
        if (alunosPrioridade.length > 0) {
          todasNotificacoes.push(`ATENÇÃO: Existem ${alunosPrioridade.length} alunos com Prioridade ALTA em acompanhamento.`);
        }

        const ultimosAlunos = [...results.alunos]
            .sort((a: any, b: any) => b.id - a.id)
            .slice(0, 2);

        ultimosAlunos.forEach((aluno: any) => {
          todasNotificacoes.push(`NOVO ALUNO: ${aluno.nome} foi adicionado ao sistema.`);
        });

        if (results.diagnosticos.length > 0) {
          const ultimoDiag = results.diagnosticos[results.diagnosticos.length - 1];
          if(ultimoDiag) {
            todasNotificacoes.push(`DIAGNÓSTICOS: ${ultimoDiag.nome} adicionado recentemente à base.`);
          }
        }

        const ultimosUsuarios = [...results.usuarios].sort((a: any, b: any) => b.id - a.id).slice(0, 1);
        ultimosUsuarios.forEach((u: any) => {
            todasNotificacoes.push(`EQUIPE: ${u.nome} juntou-se à equipe.`);
        });

        return todasNotificacoes;
      }),
      catchError(err => {
        console.error('Erro ao agregar notificações:', err);
        return of(["SISTEMA: Modo Offline ou Erro na conexão."]);
      })
    );
  }

  private fetchAvisosBackend() {
    return this.http.get<Aviso[]>(`${this.API_URL}/recentes`).pipe(
      map(avisos => avisos.map(aviso => this.formatarMensagem(aviso))),
      catchError(() => of([]))
    );
  }

  private formatarMensagem(aviso: Aviso): string {
    const autor = (aviso.autorNome && aviso.autorNome !== 'Sistema')
      ? ` (${aviso.autorNome})`
      : '';
    return `MURAL: ${aviso.titulo}${autor}: ${aviso.mensagem}`;
  }

  refresh() {
    this.fetchAllSystemEvents().subscribe(msgs => {
      if (msgs.length > 0) this.notificationsSubject.next(msgs);
    });
  }

  clearNotifications() {
    this.notificationsSubject.next(["SISTEMA: Bem-vindo ao Sistema NAAPI"]);
  }
}
