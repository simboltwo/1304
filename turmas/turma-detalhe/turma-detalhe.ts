import { Component, OnInit, inject, HostListener, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TurmaService, MatriculaStatus, TurmaMatriculaDTO } from '../../../core/services/turma';
import { TurmaDTO } from '../../../core/dtos/TurmaDto';
import { AuthService } from '../../../core/services/auth';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';
import { AlunoService } from '../../../core/services/aluno';
import { ToastService } from '../../../core/services/toast.service';
import { AlunoDTO } from '../../../core/dtos/AlunoDTO';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';

@Component({
  selector: 'app-turma-detalhe',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, CustomSelectComponent],
  templateUrl: './turma-detalhe.html',
  styleUrls: ['./turma-detalhe.scss']
})
export class TurmaDetalheComponent implements OnInit {
  @ViewChild('alunoDropdownRef') alunoDropdownRef!: ElementRef;
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private turmaService = inject(TurmaService);
  private alunoService = inject(AlunoService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  turma: TurmaDTO | null = null;
  turmaId: number | null = null;
  matriculas: TurmaMatriculaDTO[] = [];
  alunos: AlunoDTO[] = [];
  loading = true;
  activeTab = 'alunos';
  mouseX = 0;
  mouseY = 0;
  showAddAluno = false;
  selectedAlunoId: number | null = null;
  selectedStatus: MatriculaStatus = 'MATRICULADO';
  selectedEmDependencia = false;
  savingMatricula = false;
  statusUpdatingId: number | null = null;
  searchAlunoTerm = '';
  alunoDropdownOpen = false;
  alunoDropdownOpenUp = false;
  readonly searchThreshold = 5;

  statusOptions: { value: MatriculaStatus; label: string }[] = [
    { value: 'MATRICULADO', label: 'Matriculado' },
    { value: 'TRANCADO', label: 'Trancado' },
    { value: 'APROVADO', label: 'Aprovado' },
    { value: 'REPROVADO', label: 'Reprovado' }
  ];

  ngOnInit() {
    const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.turmaId = id;
      this.carregarTurma(id);
      this.carregarMatriculas(id);
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.alunoDropdownOpen || !this.alunoDropdownRef) return;
    if (!this.alunoDropdownRef.nativeElement.contains(event.target)) {
      this.alunoDropdownOpen = false;
      this.alunoDropdownOpenUp = false;
    }
  }

  @HostListener('window:resize')
  onWindowResize() {
    if (this.alunoDropdownOpen) {
      this.updateAlunoDropdownDirection();
    }
  }

  carregarTurma(id: number) {
    this.loading = true;
    this.turmaService.findById(id).subscribe({
      next: (dados) => {
        this.turma = dados;
        this.loading = false;
        if (!this.matriculas.length && this.turma?.alunos?.length) {
          this.matriculas = this.turma.alunos
            .filter(aluno => aluno && aluno.id)
            .map(aluno => ({ alunoId: aluno.id, nomeAluno: aluno.nome, matricula: aluno.matricula, status: 'MATRICULADO' as MatriculaStatus, emDependencia: false }));
        }
      },
      error: (err) => {
        console.error(err);
        this.loading = false;
        alert('Erro ao carregar turma.');
        this.router.navigate(['/turmas']);
      }
    });
  }

  carregarMatriculas(id: number, showSuccess: boolean = false) {
    this.turmaService.getMatriculas(id).subscribe({
      next: (dados) => {
        this.matriculas = this.normalizeMatriculas(dados as any[]);
        if (!this.matriculas.length && this.turma?.alunos?.length) {
          this.matriculas = this.turma.alunos
            .filter(aluno => aluno && aluno.id)
            .map(aluno => ({ alunoId: aluno.id, nomeAluno: aluno.nome, matricula: aluno.matricula, status: 'MATRICULADO' as MatriculaStatus, emDependencia: false }));
        }
        if (showSuccess) {
          this.toastService.show('Lista de matriculas atualizada.', 'success');
        }
      },
      error: (err) => {
        console.error(err);
        const msg = err.error?.message || 'Erro ao carregar matrículas.';
        this.toastService.show(msg, 'danger');
      }
    });
  }

  goBack() {
    this.router.navigate(['/turmas']);
  }

  onEdit() {
    if (this.turma) {
      this.router.navigate(['/turmas', buildIdSlug(this.turma.id, this.turma.nome), 'editar']);
    }
  }

  openAddAluno() {
    this.showAddAluno = true;
    if (!this.alunos.length) {
      this.carregarAlunos();
    }
  }

  closeAddAluno() {
    this.showAddAluno = false;
    this.selectedAlunoId = null;
    this.selectedStatus = 'MATRICULADO';
    this.selectedEmDependencia = false;
    this.savingMatricula = false;
    this.searchAlunoTerm = '';
    this.alunoDropdownOpen = false;
  }

  carregarAlunos() {
    this.alunoService.findAll().subscribe({
      next: (dados) => {
        this.alunos = dados || [];
      },
      error: (err) => {
        console.error(err);
        const msg = err.error?.message || 'Erro ao carregar alunos.';
        this.toastService.show(msg, 'danger');
      }
    });
  }

  get alunosDisponiveis(): AlunoDTO[] {
    const idsMatriculados = new Set(this.matriculas.map(m => m.alunoId));
    return this.alunos.filter(a => !idsMatriculados.has(a.id));
  }

  get alunosDisponiveisFiltrados(): AlunoDTO[] {
    const term = this.normalizeSearch(this.searchAlunoTerm);
    let list = this.alunosDisponiveis;
    if (term.length >= 2) {
      list = list.filter(a => {
        const nome = this.normalizeSearch(a.nome || '');
        const matricula = (a.matricula || '').toString();
        return nome.includes(term) || matricula.includes(term);
      });
    } else {
      list = list.slice(0, 50);
    }
    return list.slice(0, 200);
  }

  get alunosDisponiveisTotal(): number {
    return this.alunosDisponiveis.length;
  }

  private normalizeSearch(value: string): string {
    return (value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  toggleAlunoDropdown(event: Event) {
    event.stopPropagation();
    this.alunoDropdownOpen = !this.alunoDropdownOpen;
    if (this.alunoDropdownOpen) {
      this.scheduleAlunoDropdownDirectionUpdate();
    } else {
      this.alunoDropdownOpenUp = false;
    }
  }

  selectAluno(aluno: AlunoDTO) {
    this.selectedAlunoId = aluno.id;
    this.searchAlunoTerm = aluno.nome || '';
    this.alunoDropdownOpen = false;
    this.alunoDropdownOpenUp = false;
  }

  getSelectedAlunoLabel(): string {
    if (!this.selectedAlunoId) return 'Selecione o aluno';
    const aluno = this.alunos.find(a => a.id === this.selectedAlunoId);
    if (!aluno) return 'Selecione o aluno';
    const matricula = aluno.matricula || 'Sem matrícula';
    return `${aluno.nome} (${matricula})`;
  }

  private scheduleAlunoDropdownDirectionUpdate(): void {
    requestAnimationFrame(() => this.updateAlunoDropdownDirection());
  }

  private updateAlunoDropdownDirection(): void {
    const host = this.alunoDropdownRef?.nativeElement as HTMLElement | undefined;
    if (!host) return;
    const trigger = host.querySelector('.dropdown-trigger') as HTMLElement | null;
    const menu = host.querySelector('.dropdown-menu-custom') as HTMLElement | null;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const menuHeight = menu.offsetHeight || Math.min(menu.scrollHeight, 360);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    this.alunoDropdownOpenUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;
  }

  salvarMatricula() {
    if (!this.turmaId || !this.selectedAlunoId || this.savingMatricula) return;
    this.savingMatricula = true;
    this.turmaService.addAluno(this.turmaId, this.selectedAlunoId, this.selectedStatus, this.selectedEmDependencia).subscribe({
      next: () => {
        const statusLabel = this.getStatusLabel(this.selectedStatus);
        this.toastService.show(`Aluno matriculado com status ${statusLabel}`, 'success');
        this.closeAddAluno();
        this.carregarMatriculas(this.turmaId as number, true);
      },
      error: (err) => {
        console.error(err);
        this.savingMatricula = false;
        const msg = err.error?.message || 'Erro ao matricular aluno.';
        this.toastService.show(msg, 'danger');
      }
    });
  }

  onChangeStatus(alunoId: number, status: string) {
    if (!this.turmaId) return;
    const novoStatus = status as MatriculaStatus;
    const matriculaAtual = this.matriculas.find(item => item.alunoId === alunoId);
    if (this.statusUpdatingId === alunoId) return;
    this.statusUpdatingId = alunoId;
    this.turmaService.updateAlunoStatus(this.turmaId, alunoId, novoStatus, matriculaAtual?.emDependencia).subscribe({
      next: () => {
        this.statusUpdatingId = null;
        const statusLabel = this.getStatusLabel(novoStatus);
        this.toastService.show(`Status atualizado para ${statusLabel}`, 'success');
        this.carregarMatriculas(this.turmaId as number, true);
      },
      error: (err) => {
        console.error(err);
        this.statusUpdatingId = null;
        const msg = err.error?.message || 'Erro ao atualizar status.';
        this.toastService.show(msg, 'danger');
      }
    });
  }

  onToggleDependencia(alunoId: number, event: Event) {
    if (!this.turmaId) return;
    const checked = (event.target as HTMLInputElement).checked;
    const matriculaAtual = this.matriculas.find(item => item.alunoId === alunoId);
    if (!matriculaAtual || this.statusUpdatingId === alunoId) return;
    this.statusUpdatingId = alunoId;
    this.turmaService.updateAlunoStatus(this.turmaId, alunoId, matriculaAtual.status, checked).subscribe({
      next: () => {
        this.statusUpdatingId = null;
        this.toastService.show(checked ? 'Dependência marcada.' : 'Dependência removida.', 'success');
        this.carregarMatriculas(this.turmaId as number);
      },
      error: (err) => {
        console.error(err);
        this.statusUpdatingId = null;
        const msg = err.error?.message || 'Erro ao atualizar dependência.';
        this.toastService.show(msg, 'danger');
      }
    });
  }

  getStatusLabel(status: MatriculaStatus | string | undefined): string {
    const item = this.statusOptions.find(opt => opt.value === status);
    return item ? item.label : 'Matriculado';
  }

  getStatusClass(status: MatriculaStatus | string | undefined): string {
    switch (status) {
      case 'APROVADO':
        return 'status-aprovado';
      case 'REPROVADO':
        return 'status-reprovado';
      case 'TRANCADO':
        return 'status-trancado';
      case 'MATRICULADO':
      default:
        return 'status-matriculado';
    }
  }

  private normalizeMatriculas(dados: any[]): TurmaMatriculaDTO[] {
    return (dados || [])
      .map((item) => {
        if (item.alunoId && item.nomeAluno) {
          return {
            alunoId: item.alunoId,
            nomeAluno: item.nomeAluno,
            matricula: item.matricula,
            status: (item.status || 'MATRICULADO') as MatriculaStatus,
            emDependencia: !!item.emDependencia
          } as TurmaMatriculaDTO;
        }

        const aluno = item.aluno ? item.aluno : item;
        return {
          alunoId: aluno.id,
          nomeAluno: aluno.nome,
          matricula: aluno.matricula,
          status: (item.status || aluno.status || 'MATRICULADO') as MatriculaStatus,
          emDependencia: !!item.emDependencia
        } as TurmaMatriculaDTO;
      })
      .filter(m => m.alunoId);
  }

  getPeriodoLabel(): string {
    if (!this.turma) return '---';
    if (this.turma.tipoTurma === 'TECNICO') {
      return this.turma.ano ? `${this.turma.ano}º ano` : 'Ano';
    }
    return this.turma.semestre ? `${this.turma.semestre}º semestre` : 'Semestre';
  }

  getSituacaoTurmaLabel(): string {
    switch (this.turma?.situacao) {
      case 'A_DEFINIR_DOCENTE': return 'A definir (docente)';
      case 'AGUARDANDO_HOMOLOGACAO': return 'Aguardando homologação';
      case 'CONSOLIDADA': return 'Consolidada';
      case 'ABERTA':
      default:
        return 'Aberta';
    }
  }

  getModalidadeTurmaLabel(): string {
    switch (this.turma?.modalidade) {
      case 'SEMI_PRESENCIAL': return 'Semi-Presencial';
      case 'A_DISTANCIA': return 'A Distância';
      case 'REMOTO': return 'Remoto';
      case 'PRESENCIAL':
      default:
        return 'Presencial';
    }
  }

  getMatriculaAlunoSlug(item: TurmaMatriculaDTO): string {
    return buildIdSlug(item.alunoId, item.nomeAluno);
  }

  get isProfessor(): boolean {
    return this.authService.hasRole('CARGO_PROFESSOR') &&
          !this.authService.hasAnyRole(['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO', 'CARGO_COORDENADOR_CURSO']);
  }

  getInitials(nome: string): string {
    if (!nome) return 'T';
    return nome.substring(0, 2).toUpperCase();
  }

  getAlunoSlug(aluno: any): string {
    return buildIdSlug(aluno.id, aluno.nome);
  }
}
