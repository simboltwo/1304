import { Component, OnInit, OnDestroy, inject, ViewChild, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TurmaService } from '../../../core/services/turma';
import { CursoService } from '../../../core/services/curso';
import { AuthService } from '../../../core/services/auth';
import { Curso } from '../../../core/models/curso.model';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ToastService } from '../../../core/services/toast.service';
import { HttpErrorResponse } from '@angular/common/http';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';
import { TurmaDTO } from '../../../core/dtos/TurmaDto';

@Component({
  selector: 'app-turma-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './turma-list.html',
  styleUrls: ['./turma-list.scss']
})
export class TurmaListComponent implements OnInit, OnDestroy {
  private turmaService = inject(TurmaService);
  private cursoService = inject(CursoService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private toastService = inject(ToastService);

  @ViewChild('dropdownRef') dropdownRef!: ElementRef;

  allTurmas: TurmaDTO[] = [];
  filteredTurmas: TurmaDTO[] = [];
  visibleTurmas: TurmaDTO[] = [];

  cursos: Curso[] = [];
  filteredDropdownCursos: Curso[] = [];

  itemsPerPage = 12;
  currentLimit = 12;
  isLoadingMore = false;
  private loadMoreTimeoutId: ReturnType<typeof setTimeout> | null = null;

  mouseX = 0;
  mouseY = 0;

  searchControl = new FormControl('');
  cursoSearchControl = new FormControl('');

  selectedCursos: Set<string> = new Set();
  dropdownOpen = false;

  cursoIdFiltro: number | null = null;
  turmaParaExcluir: any = null;
  isDeleting = false;

  isProfessor = false;

  ngOnInit() {
    this.checkPermissions();
    const paramId = this.route.snapshot.paramMap.get('idCurso') || this.route.snapshot.paramMap.get('id');
    if (paramId) {
      this.cursoIdFiltro = parseIdFromSlug(paramId);
    }
    this.loadData();
    this.setupSearch();
  }

  ngOnDestroy() {
    if (this.loadMoreTimeoutId) {
      clearTimeout(this.loadMoreTimeoutId);
      this.loadMoreTimeoutId = null;
    }
  }

  checkPermissions() {
    const isProf = this.authService.hasRole('CARGO_PROFESSOR');
    const isAdmin = this.authService.hasAnyRole(['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO', 'CARGO_COORDENADOR_CURSO']);

    this.isProfessor = isProf && !isAdmin;
  }

  get canFilterCursos(): boolean {
    const isRestrito = this.isProfessor || this.authService.hasRole('CARGO_COORDENADOR_CURSO');
    return !isRestrito;
  }

  loadData() {
    this.cursoService.findAll().subscribe(c => {
      this.cursos = c;
      this.filteredDropdownCursos = c;
    });

    this.turmaService.findAll().subscribe((t: TurmaDTO[]) => {
      this.allTurmas = t;
      this.applyFilters();
    });
  }

  setupSearch() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => this.applyFilters());

    this.cursoSearchControl.valueChanges.pipe(
      debounceTime(200),
      distinctUntilChanged()
    ).subscribe(term => {
      const search = (term || '').toLowerCase();
      this.filteredDropdownCursos = this.cursos.filter(c => c.nome.toLowerCase().includes(search));
    });
  }

  toggleDropdown() { this.dropdownOpen = !this.dropdownOpen; }

  toggleFilterCurso(nomeCurso: string) {
    if (this.selectedCursos.has(nomeCurso)) this.selectedCursos.delete(nomeCurso);
    else this.selectedCursos.add(nomeCurso);
    this.applyFilters();
  }

  toggleAllCursos() {
    this.selectedCursos.clear();
    this.applyFilters();
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  @HostListener('document:click', ['$event'])
  clickout(event: Event) {
    if (this.dropdownOpen && this.dropdownRef && !this.dropdownRef.nativeElement.contains(event.target)) {
      this.dropdownOpen = false;
    }
  }

  applyFilters() {
    const term = (this.searchControl.value || '').toLowerCase();

    this.filteredTurmas = this.allTurmas.filter(t => {
      const nomeCurso = t.curso?.nome || '';
      const nomeProfessor = t.professor?.nome || '';
      const local = t.local || '';
      const horario = t.horario || '';

      const matchesSearch = (t.nome && t.nome.toLowerCase().includes(term)) ||
                (t.codigo && t.codigo.toLowerCase().includes(term)) ||
                nomeCurso.toLowerCase().includes(term) ||
                nomeProfessor.toLowerCase().includes(term) ||
                local.toLowerCase().includes(term) ||
                horario.toLowerCase().includes(term);

      const matchesCursoDropdown = this.selectedCursos.size === 0 || (nomeCurso && this.selectedCursos.has(nomeCurso));

      const matchesRota = this.cursoIdFiltro ? (t.curso?.id === this.cursoIdFiltro) : true;

      return matchesSearch && matchesCursoDropdown && matchesRota;
    });

    this.currentLimit = this.itemsPerPage;
    this.updateView();
  }

  updateView() {
    this.visibleTurmas = this.filteredTurmas.slice(0, this.currentLimit);
  }

  loadMore() {
    if (this.isLoadingMore) return;
    this.isLoadingMore = true;
    this.loadMoreTimeoutId = setTimeout(() => {
      this.currentLimit += this.itemsPerPage;
      this.visibleTurmas = this.filteredTurmas.slice(0, this.currentLimit);
      this.isLoadingMore = false;
      this.loadMoreTimeoutId = null;
    }, 500);
  }

  clearFilters() {
    this.searchControl.setValue('');
    this.cursoSearchControl.setValue('');
    this.selectedCursos.clear();
    this.applyFilters();
  }

  hasActiveFilters(): boolean {
    return this.selectedCursos.size > 0 || !!this.searchControl.value;
  }

  iniciarExclusao(turma: TurmaDTO, event: Event) {
    event.stopPropagation();
    event.preventDefault();

    if ((turma.quantidadeAlunos && turma.quantidadeAlunos > 0) ||
        (turma.alunos && turma.alunos.length > 0)) {
      this.toastService.show(
        `Não é possível excluir: A turma "${turma.nome}" possui alunos vinculados.`,
        'warning'
      );
      return;
    }

    this.turmaParaExcluir = turma;
  }

  fecharModalExclusao() {
    this.turmaParaExcluir = null;
    this.isDeleting = false;
  }

  confirmarExclusao() {
    if (!this.turmaParaExcluir) return;

    this.isDeleting = true;
    const id = this.turmaParaExcluir.id;

    this.turmaService.delete(id).subscribe({
      next: () => {
        this.toastService.show('Turma removida com sucesso.', 'success');
        this.allTurmas = this.allTurmas.filter(t => t.id !== id);
        this.applyFilters();
        this.fecharModalExclusao();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Erro na exclusão:', err);
        this.isDeleting = false;

        let msgErro = 'Erro ao tentar excluir a turma.';
        if (err.status === 500) {
            msgErro = 'Erro Interno do Servidor (500). Verifique dependências no banco.';
        } else if (err.error && err.error.message) {
            msgErro = err.error.message;
        }

        this.toastService.show(msgErro, 'danger');
        this.fecharModalExclusao();
      }
    });
  }

  getTurmaSlug(turma: TurmaDTO): string {
    return buildIdSlug(turma.id, turma.nome);
  }

  getTipoTurmaLabel(turma: TurmaDTO): string {
    return turma.tipoTurma === 'TECNICO' ? 'Técnico' : 'Graduação';
  }

  getEstruturaTurmaLabel(turma: TurmaDTO): string {
    if (turma.tipoTurma === 'TECNICO') {
      return turma.ano ? `${turma.ano}º ano` : 'Ano não informado';
    }
    return turma.semestre ? `${turma.semestre}º semestre` : 'Semestre não informado';
  }

  getSituacaoLabel(turma: TurmaDTO): string {
    switch (turma.situacao) {
      case 'ABERTA':
      default:
        return 'Aberta';
    }
  }

  getModalidadeLabel(turma: TurmaDTO): string {
    switch (turma.modalidade) {
      case 'SEMIPRESENCIAL':
        return 'Semipresencial';
      case 'EAD':
        return 'EAD';
      case 'PRESENCIAL':
      default:
        return 'Presencial';
    }
  }
}
