import { Component, OnInit, OnDestroy, inject, HostListener, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AlunoService } from '../../../core/services/aluno';
import { CursoService } from '../../../core/services/curso';
import { AuthService } from '../../../core/services/auth';
import { Curso } from '../../../core/models/curso.model';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { buildIdSlug } from '../../../core/utils/route-slug';

@Component({
  selector: 'app-aluno-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './aluno-list.html',
  styleUrls: ['./aluno-list.scss']
})
export class AlunoListComponent implements OnInit, OnDestroy {
  private alunoService = inject(AlunoService);
  private cursoService = inject(CursoService);
  private authService = inject(AuthService);

  @ViewChild('dropdownRef') dropdownRef!: ElementRef;
  @ViewChild('tipoDropdownRef') tipoDropdownRef!: ElementRef;
  @ViewChild('estruturaDropdownRef') estruturaDropdownRef!: ElementRef;

  allAlunos: any[] = [];
  filteredAlunos: any[] = [];
  visibleAlunos: any[] = [];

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
  tipoAlunoControl = new FormControl('');
  estruturaControl = new FormControl('');

  tipoAlunoOptions = [
    { value: '', label: 'Todos os tipos' },
    { value: 'GRADUACAO', label: 'Graduação' },
    { value: 'TECNICO', label: 'Técnico' }
  ];
  estruturaOptions: Array<{ value: string; label: string }> = [];

  selectedCursos: Set<string> = new Set();
  selectedStatus: Set<string> = new Set();
  selectedPrioridades: Set<string> = new Set();

  dropdownOpen = false;
  tipoDropdownOpen = false;
  estruturaDropdownOpen = false;
  isProfessor = false;

  ngOnInit() {
    this.checkPermissions();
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
    const isCoordNaapi = this.authService.hasRole('CARGO_COORDENADOR_NAAPI');
    const isCoordCurso = this.authService.hasRole('CARGO_COORDENADOR_CURSO');
    return !this.isProfessor && (isCoordNaapi || !isCoordCurso);
  }

  loadData() {
    if (this.canFilterCursos) {
      this.cursoService.findAll().subscribe(c => {
        this.cursos = c;
        this.filteredDropdownCursos = c;
      });
    }

    this.alunoService.findAll().subscribe((a: any[]) => {
      this.allAlunos = a;
      this.updateEstruturaOptions();
      this.applyFilters();
    });
  }

  setupSearch() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => this.applyFilters());

    this.tipoAlunoControl.valueChanges.pipe(
      distinctUntilChanged()
    ).subscribe(() => {
      this.updateEstruturaOptions();
      this.applyFilters();
    });

    this.estruturaControl.valueChanges.pipe(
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

  toggleDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
    if (this.dropdownOpen) {
      this.tipoDropdownOpen = false;
      this.estruturaDropdownOpen = false;
    }
  }

  toggleTipoDropdown() {
    this.tipoDropdownOpen = !this.tipoDropdownOpen;
    if (this.tipoDropdownOpen) {
      this.dropdownOpen = false;
      this.estruturaDropdownOpen = false;
    }
  }

  toggleEstruturaDropdown() {
    this.estruturaDropdownOpen = !this.estruturaDropdownOpen;
    if (this.estruturaDropdownOpen) {
      this.dropdownOpen = false;
      this.tipoDropdownOpen = false;
    }
  }

  toggleFilterCurso(nomeCurso: string) {
    if (this.selectedCursos.has(nomeCurso)) this.selectedCursos.delete(nomeCurso);
    else this.selectedCursos.add(nomeCurso);
    this.applyFilters();
  }

  toggleAllCursos() {
    this.selectedCursos.clear();
    this.applyFilters();
  }

  toggleFilterStatus(status: string) {
    if (this.selectedStatus.has(status)) this.selectedStatus.delete(status);
    else {
      this.selectedStatus.clear();
      this.selectedStatus.add(status);
    }
    this.applyFilters();
  }

  resetStatusFilters() {
    this.selectedStatus.clear();
    this.selectedPrioridades.clear();
    this.applyFilters();
  }

  toggleFilterPrioridade(prio: string) {
    if (this.selectedPrioridades.has(prio)) this.selectedPrioridades.delete(prio);
    else this.selectedPrioridades.add(prio);
    this.applyFilters();
  }

  selectTipoAluno(tipo: '' | 'GRADUACAO' | 'TECNICO') {
    this.tipoAlunoControl.setValue(tipo);
    this.tipoDropdownOpen = false;
  }

  selectEstrutura(estrutura: string) {
    this.estruturaControl.setValue(estrutura);
    this.estruturaDropdownOpen = false;
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  @HostListener('document:click', ['$event'])
  clickout(event: Event) {
    const target = event.target as Node;
    if (this.dropdownOpen && this.dropdownRef && !this.dropdownRef.nativeElement.contains(target)) {
      this.dropdownOpen = false;
    }
    if (this.tipoDropdownOpen && this.tipoDropdownRef && !this.tipoDropdownRef.nativeElement.contains(target)) {
      this.tipoDropdownOpen = false;
    }
    if (this.estruturaDropdownOpen && this.estruturaDropdownRef && !this.estruturaDropdownRef.nativeElement.contains(target)) {
      this.estruturaDropdownOpen = false;
    }
  }

  applyFilters() {
    const term = (this.searchControl.value || '').toLowerCase();
    const tipoSelecionado = this.tipoAlunoControl.value || '';
    const estruturaSelecionada = this.estruturaControl.value || '';

    this.filteredAlunos = this.allAlunos.filter(aluno => {
      const matchesSearch = (aluno.nome && aluno.nome.toLowerCase().includes(term)) ||
                            (aluno.matricula && aluno.matricula.includes(term));

      const nomeCurso = aluno.curso?.nome || aluno.nomeCurso || '';
      const matchesCurso = this.selectedCursos.size === 0 || this.selectedCursos.has(nomeCurso);

      let matchesStatus = true;
      if (this.selectedStatus.size > 0) {
        if (this.selectedStatus.has('ATIVO')) matchesStatus = aluno.status === 'ATIVO';
        if (this.selectedStatus.has('ACOMPANHAMENTO')) matchesStatus = aluno.emAcompanhamento === true;
      }

      const matchesPrioridade = this.selectedPrioridades.size === 0 ||
                                (aluno.prioridade && this.selectedPrioridades.has(aluno.prioridade));

      const tipoAluno = this.getTipoAlunoValue(aluno);
      const matchesTipo = !tipoSelecionado || tipoSelecionado === tipoAluno;

      const estruturaAluno = this.getEstruturaAcademicaFilterValue(aluno);
      const matchesEstrutura = !estruturaSelecionada || estruturaSelecionada === estruturaAluno;

      return matchesSearch && matchesCurso && matchesStatus && matchesPrioridade && matchesTipo && matchesEstrutura;
    });

    this.currentLimit = this.itemsPerPage;
    this.updateView();
  }

  updateView() {
    this.visibleAlunos = this.filteredAlunos.slice(0, this.currentLimit);
  }

  loadMore() {
    if (this.isLoadingMore) return;
    this.isLoadingMore = true;
    this.loadMoreTimeoutId = setTimeout(() => {
      this.currentLimit += this.itemsPerPage;
      this.visibleAlunos = this.filteredAlunos.slice(0, this.currentLimit);
      this.isLoadingMore = false;
      this.loadMoreTimeoutId = null;
    }, 500);
  }

  clearFilters() {
    this.searchControl.setValue('');
    this.tipoAlunoControl.setValue('');
    this.estruturaControl.setValue('');
    this.selectedCursos.clear();
    this.selectedStatus.clear();
    this.selectedPrioridades.clear();
    this.applyFilters();
  }

  hasActiveFilters(): boolean {
    return !!this.searchControl.value || !!this.tipoAlunoControl.value || !!this.estruturaControl.value || this.selectedCursos.size > 0 || this.selectedStatus.size > 0 || this.selectedPrioridades.size > 0;
  }

  private getTipoAlunoValue(aluno: any): 'GRADUACAO' | 'TECNICO' {
    return aluno?.tipoAluno === 'TECNICO' ? 'TECNICO' : 'GRADUACAO';
  }

  private getEstruturaAcademicaFilterValue(aluno: any): string {
    const tipo = this.getTipoAlunoValue(aluno);
    if (tipo === 'TECNICO') {
      return `TECNICO|${aluno?.serieAtual || 'SEM_SERIE'}`;
    }
    return `GRADUACAO|${aluno?.periodoAtual || 'SEM_PERIODO'}`;
  }

  private getEstruturaAcademicaOptionLabel(value: string): string {
    const [tipo, info] = value.split('|');
    if (tipo === 'TECNICO') {
      return info === 'SEM_SERIE' ? 'Técnico • Série não informada' : `Técnico • ${info}ª Série`;
    }
    return info === 'SEM_PERIODO' ? 'Graduação • Período não informado' : `Graduação • ${info}º Período`;
  }

  private updateEstruturaOptions(): void {
    const tipoSelecionado = this.tipoAlunoControl.value || '';
    const values = new Set<string>();

    this.allAlunos.forEach(aluno => {
      const tipo = this.getTipoAlunoValue(aluno);
      if (!tipoSelecionado || tipoSelecionado === tipo) {
        values.add(this.getEstruturaAcademicaFilterValue(aluno));
      }
    });

    this.estruturaOptions = Array.from(values)
      .sort((a, b) => this.getEstruturaAcademicaOptionLabel(a).localeCompare(this.getEstruturaAcademicaOptionLabel(b), 'pt-BR'))
      .map(value => ({ value, label: this.getEstruturaAcademicaOptionLabel(value) }));

    const selected = this.estruturaControl.value;
    if (selected && !values.has(selected)) {
      this.estruturaControl.setValue('');
    }
  }

  getInitials(nome: string): string {
    if (!nome) return '??';
    const parts = nome.trim().split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getSiglasDiagnosticos(aluno: any): string {
    if (!aluno.diagnosticos || aluno.diagnosticos.length === 0) return '';
    return aluno.diagnosticos.map((d: any) => d.sigla || d.nome.substring(0, 3).toUpperCase()).join(', ');
  }

  getAlunoSlug(aluno: any): string {
    return buildIdSlug(aluno.id, aluno.nome);
  }

  getTipoAlunoLabel(aluno: any): string {
    return aluno?.tipoAluno === 'TECNICO' ? 'Técnico' : 'Graduação';
  }

  getEstruturaAcademicaLabel(aluno: any): string {
    if (aluno?.tipoAluno === 'TECNICO') {
      const serie = aluno?.serieAtual ? `${aluno.serieAtual}ª Série` : 'Série não informada';
      const turno = aluno?.turno ? ` • ${aluno.turno}` : '';
      return `${serie}${turno}`;
    }
    const periodo = aluno?.periodoAtual ? `${aluno.periodoAtual}º Período` : 'Período não informado';
    const ano = aluno?.anoIngresso ? ` • Ingresso ${aluno.anoIngresso}` : '';
    return `${periodo}${ano}`;
  }

  getTipoFiltroLabel(): string {
    if (!this.tipoAlunoControl.value) return 'Tipo';
    return this.tipoAlunoControl.value === 'TECNICO' ? 'Técnico' : 'Graduação';
  }

  getEstruturaFiltroLabel(): string {
    if (!this.estruturaControl.value) return 'Período/Série';
    const selected = this.estruturaOptions.find(opt => opt.value === this.estruturaControl.value);
    return selected?.label || 'Período/Série';
  }
}
