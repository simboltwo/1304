import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, map, catchError } from 'rxjs/operators';
import { AtendimentoService } from '../../../core/services/atendimento';
import { AlunoService } from '../../../core/services/aluno';
import { TipoAtendimentoService } from '../../../core/services/tipo-atendimento';
import { UsuarioService } from '../../../core/services/usuario';
import { AuthService } from '../../../core/services/auth';
import { ToastService } from '../../../core/services/toast.service';
import { TipoAtendimento } from '../../../core/models/tipo-atendimento';
import { Aluno } from '../../../core/models/aluno.model';
import { Usuario } from '../../../core/models/usuario.model';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';

@Component({
  selector: 'app-atendimento-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, CustomSelectComponent],
  templateUrl: './atendimento-form.html',
  styleUrls: ['./atendimento-form.scss']
})
export class AtendimentoFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private atendimentoService = inject(AtendimentoService);
  private alunoService = inject(AlunoService);
  private tipoService = inject(TipoAtendimentoService);
  private usuarioService = inject(UsuarioService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  form: FormGroup;
  tipos: TipoAtendimento[] = [];
  isEditMode = false;
  atendimentoId: number | null = null;
  criadorNome: string = '';
  minDate: string = '';
  mouseX = 0;
  mouseY = 0;

  alunoSelecionado: Aluno | null = null;
  responsaveisSelecionados: Partial<Usuario>[] = [];
  nomeArquivoExistente: string | null = null;

  termoBuscaAluno = new Subject<string>();
  alunosEncontrados: Aluno[] = [];
  termoBuscaUsuario = new Subject<string>();
  usuariosEncontrados: Usuario[] = [];
  arquivoSelecionado: File | null = null;
  submitting = false;

  constructor() {
    this.form = this.fb.group({
      tipoAtendimentoId: [null, [Validators.required]],
      data: ['', [Validators.required]],
      horario: ['', [Validators.required]],
      observacoes: ['', [Validators.maxLength(2000)]],
      descricao: [''],
      privado: [false],
      status: ['AGENDADO']
    });
  }

  ngOnInit() {
    this.minDate = new Date().toISOString().split('T')[0];
    this.loadCombos();
    this.setupBuscas();

    const idParam = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    const alunoIdQuery = parseIdFromSlug(this.route.snapshot.queryParamMap.get('alunoId'));

    if (idParam) {
      this.atendimentoId = idParam;
      this.isEditMode = true;
      this.carregarAtendimento(this.atendimentoId);
    } else {
      this.adicionarUsuarioLogadoComoResponsavel();
      if (alunoIdQuery) {
        this.carregarAlunoPreSelecionado(alunoIdQuery);
      }
    }
  }

  private carregarAlunoPreSelecionado(id: number) {
    this.alunoService.findById(id).subscribe({
      next: (aluno) => { this.alunoSelecionado = aluno; },
      error: (err) => console.error('Erro ao carregar aluno da URL', err)
    });
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  loadCombos() {
    this.tipoService.findAll().subscribe(res => this.tipos = res);
  }

  adicionarUsuarioLogadoComoResponsavel() {
    const user = this.authService.getUser();
    if (user) {
      if (!user.id) {
        this.toastService.show('Nao foi possivel identificar o usuario logado.', 'warning');
        return;
      }
      this.responsaveisSelecionados.push(user);
      this.criadorNome = user.nome;
    }
  }

  carregarAtendimento(id: number) {
    this.atendimentoService.findById(id).subscribe({
      next: (dto: any) => {
        const dt = new Date(dto.dataHora);
        this.form.patchValue({
          tipoAtendimentoId: dto.tipoAtendimentoId,
          data: dt.toISOString().split('T')[0],
          horario: dt.toTimeString().substring(0, 5),
          observacoes: dto.observacoes,
          descricao: dto.descricao,
          privado: dto.privado,
          status: dto.status
        });
        this.nomeArquivoExistente = dto.nomeArquivoOriginal;
        this.criadorNome = dto.nomeProfissional || 'Sistema';

        if (dto.alunoId && dto.nomeAluno) {
          this.alunoSelecionado = { id: dto.alunoId, nome: dto.nomeAluno, matricula: '' } as Aluno;
        } else if (dto.aluno) {
          this.alunoSelecionado = dto.aluno;
        }

        if (dto.responsaveis && Array.isArray(dto.responsaveis) && dto.responsaveis.length > 0) {
          this.responsaveisSelecionados = dto.responsaveis;
        } else if (dto.nomeProfissional) {
          this.responsaveisSelecionados = [{ id: 0, nome: dto.nomeProfissional, email: '' }];
        }
      },
      error: () => {
        this.toastService.show('Erro ao carregar dados do agendamento.', 'danger');
        this.goBack();
      }
    });
  }

  onSubmit() {
    if (this.form.invalid) {
      this.toastService.show('Preencha os campos obrigatorios do atendimento.', 'warning');
      return;
    }
    if (!this.alunoSelecionado) {
      this.toastService.show('Por favor, selecione um discente.', 'warning');
      return;
    }
    if (this.responsaveisSelecionados.length === 0) {
      this.toastService.show('Adicione pelo menos um responsável.', 'warning');
      return;
    }

    const val = this.form.getRawValue();

    if (!this.isEditMode) {
      const dataSelecionada = new Date(val.data + 'T00:00:00');
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      if (dataSelecionada < hoje) {
        this.toastService.show('Não é permitido agendar para datas passadas.', 'danger');
        return;
      }
    }

    const idsResponsaveis = Array.from(new Set(
      this.responsaveisSelecionados
        .map(u => Number(u.id))
        .filter(id => Number.isFinite(id) && id > 0)
    ));

    if (idsResponsaveis.length === 0) {
      this.toastService.show('Selecione um responsavel valido para o atendimento.', 'warning');
      return;
    }

    if (this.submitting) return;
    this.submitting = true;

    const alunoId = Number(this.alunoSelecionado.id);
    const tipoAtendimentoId = Number(val.tipoAtendimentoId);

    if (!Number.isFinite(alunoId) || alunoId <= 0) {
      this.toastService.show('Discente invalido. Selecione novamente.', 'warning');
      this.submitting = false;
      return;
    }

    if (!Number.isFinite(tipoAtendimentoId) || tipoAtendimentoId <= 0) {
      this.toastService.show('Selecione um tipo de atendimento valido.', 'warning');
      this.submitting = false;
      return;
    }

    const dadosEnvio = {
      alunoId: alunoId,
      tipoAtendimentoId: tipoAtendimentoId,
      data: val.data,
      horario: val.horario,
      observacoes: val.observacoes,
      descricao: val.descricao,
      privado: val.privado,
      status: this.isEditMode ? val.status : 'AGENDADO',
      responsaveisIds: idsResponsaveis
    };

    this.verificarConflitos(dadosEnvio).subscribe((mensagemErro) => {
      if (mensagemErro) {
        this.toastService.show(mensagemErro, 'danger');
        this.submitting = false;
      } else {
        this.salvarAtendimento(dadosEnvio);
      }
    });
  }

  verificarConflitos(novo: any): import('rxjs').Observable<string | null> {
    return this.atendimentoService.findAll().pipe(
      map(atendimentos => {
        const novoMinutos = this.horaParaMinutos(novo.horario);

        const conflitosPotenciais = atendimentos.filter(at => {
          if (this.isEditMode && at.id === this.atendimentoId) return false;
          const atAny = at as any;
          const dataExistente = atAny.dataHora ? new Date(atAny.dataHora).toISOString().split('T')[0] : '';
          return dataExistente === novo.data;
        });

        for (const existente of conflitosPotenciais) {
          const extAny = existente as any;
          let horaExistenteStr = '';
          if (extAny.dataHora) {
            const dt = new Date(extAny.dataHora);
            horaExistenteStr = dt.toTimeString().substring(0, 5);
          }
          const existenteMinutos = this.horaParaMinutos(horaExistenteStr);
          const diferenca = Math.abs(novoMinutos - existenteMinutos);

          if (diferenca < 30) {
            const existenteAlunoId = extAny.aluno?.id || extAny.alunoId;
            if (existenteAlunoId === novo.alunoId) {
              return `Conflito: O discente ${this.alunoSelecionado?.nome} já possui um agendamento às ${horaExistenteStr} (Janela de 30min).`;
            }
            const listaResponsaveis = extAny.responsaveis || [];
            if (Array.isArray(listaResponsaveis)) {
              for (const respNovoId of novo.responsaveisIds) {
                const respConflitante = listaResponsaveis.find((r: any) => r.id === respNovoId);
                if (respConflitante) {
                  const nomeTecnico = this.responsaveisSelecionados.find(r => r.id === respNovoId)?.nome || respConflitante.nome || 'Técnico';
                  return `Conflito: O responsável ${nomeTecnico} já está alocado em um atendimento às ${horaExistenteStr} (Janela de 30min).`;
                }
              }
            }
          }
        }
        return null;
      }),
      catchError(err => {
        console.error('Erro na verificação de conflitos', err);
        return of(null);
      })
    );
  }

  horaParaMinutos(hora: string): number {
    if (!hora) return 0;
    const [h, m] = hora.split(':').map(Number);
    return (h * 60) + m;
  }

  salvarAtendimento(dadosEnvio: any) {
    this.atendimentoService.save(dadosEnvio, this.arquivoSelecionado || undefined, this.atendimentoId || undefined)
      .subscribe({
        next: () => {
          const msg = this.isEditMode ? 'Agendamento atualizado!' : 'Atendimento agendado com sucesso!';
          this.toastService.show(msg, 'success');
          if (this.isEditMode && this.atendimentoId) {
            const label = this.alunoSelecionado?.nome || '';
            this.router.navigate(['/atendimentos', buildIdSlug(this.atendimentoId, label)]);
          } else {
            if (this.alunoSelecionado && this.alunoSelecionado.id) {
              this.router.navigate(['/alunos', buildIdSlug(this.alunoSelecionado.id, this.alunoSelecionado.nome)]);
            } else {
              this.router.navigate(['/atendimentos']);
            }
          }
        },
        error: (err) => {
          console.error(err);
          this.submitting = false;
          const msgBackend = err.error?.message || (typeof err.error === 'string' ? err.error : null);
          this.toastService.show(msgBackend || 'Erro ao salvar o agendamento.', 'danger');
        }
      });
  }

  excluirAtendimento() {
    if (!this.atendimentoId) return;
    if (confirm('Tem certeza que deseja cancelar este atendimento? Ele ficará registrado como CANCELADO no histórico.')) {
      this.atendimentoService.cancelar(this.atendimentoId).subscribe({
        next: () => {
          this.toastService.show('Atendimento cancelado com sucesso.', 'success');
          if (this.alunoSelecionado && this.alunoSelecionado.id) {
            this.router.navigate(['/alunos', buildIdSlug(this.alunoSelecionado.id, this.alunoSelecionado.nome)]);
          } else {
            this.router.navigate(['/atendimentos']);
          }
        },
        error: (err) => {
          console.error(err);
          this.toastService.show('Erro ao cancelar atendimento.', 'danger');
        }
      });
    }
  }

  setupBuscas() {
    this.termoBuscaAluno.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(t => t.length > 2 ? this.alunoService.search(t) : [])
    ).subscribe(res => this.alunosEncontrados = res);

    this.termoBuscaUsuario.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(t => t.length > 1 ? this.usuarioService.search(t) : [])
    ).subscribe(res => {
      this.usuariosEncontrados = res.filter((u: Usuario) => !this.responsaveisSelecionados.some(sel => sel.id === u.id));
    });
  }

  onBuscaAlunoInput(e: any) { this.termoBuscaAluno.next(e.target.value); }
  selecionarAluno(a: Aluno) { this.alunoSelecionado = a; this.alunosEncontrados = []; }
  removerAlunoSelecionado() { this.alunoSelecionado = null; }

  onBuscaUsuarioInput(e: any) { this.termoBuscaUsuario.next(e.target.value); }
  adicionarResponsavel(u: Usuario, input: any) {
    this.responsaveisSelecionados.push(u);
    this.usuariosEncontrados = [];
    input.value = '';
  }
  removerResponsavel(i: number) { this.responsaveisSelecionados.splice(i, 1); }

  onFileSelected(event: any) { this.arquivoSelecionado = event.target.files[0]; }

  goBack() { window.history.back(); }
}
