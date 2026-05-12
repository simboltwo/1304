import { Component, OnInit, OnDestroy, inject, ElementRef, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { AtendimentoService } from '../../../core/services/atendimento';
import { Atendimento } from '../../../core/models/atendimento.model';
import { AuthService } from '../../../core/services/auth';
import { buildIdSlug } from '../../../core/utils/route-slug';

@Component({
  selector: 'app-atendimento-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './atendimento-list.html',
  styleUrls: ['./atendimento-list.scss']
})
export class AtendimentoListComponent implements OnInit, OnDestroy {
  private atendimentoService = inject(AtendimentoService);
  private authService = inject(AuthService);

  @ViewChild('dropdownRef') dropdownRef!: ElementRef;

  allAtendimentos: any[] = [];
  filteredAtendimentos: any[] = [];
  visibleAtendimentos: any[] = [];

  allStatusOptions = ['AGENDADO', 'REALIZADO', 'CANCELADO'];
  filteredStatusOptions = [...this.allStatusOptions];

  itemsPerPage = 12;
  currentLimit = 12;
  isLoadingMore = false;
  private loadMoreTimeoutId: ReturnType<typeof setTimeout> | null = null;

  mouseX = 0;
  mouseY = 0;

  searchControl = new FormControl('');
  statusSearchControl = new FormControl('');

  selectedStatus: Set<string> = new Set();
  filterPeriodo: string = 'TODOS';

  dropdownOpen = false;

  ngOnInit() {
    this.loadData();
    this.setupSearch();
  }

  ngOnDestroy() {
    if (this.loadMoreTimeoutId) {
      clearTimeout(this.loadMoreTimeoutId);
      this.loadMoreTimeoutId = null;
    }
  }

  loadData() {
    this.atendimentoService.findAll().subscribe((data: any[]) => {
      this.allAtendimentos = data.sort((a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime());
      this.applyFilters();
    });
  }

  setupSearch() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => this.applyFilters());

    this.statusSearchControl.valueChanges.pipe(
      debounceTime(200),
      distinctUntilChanged()
    ).subscribe(term => {
      const search = (term || '').toUpperCase();
      this.filteredStatusOptions = this.allStatusOptions.filter(s => s.includes(search));
    });
  }

  toggleDropdown() { this.dropdownOpen = !this.dropdownOpen; }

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
    const today = new Date().toISOString().split('T')[0];

    this.filteredAtendimentos = this.allAtendimentos.filter(item => {
      const nomeAluno = item.nomeAluno || item.aluno?.nome || '';
      const nomeProf = item.nomeProfissional || item.profissional?.nome || '';
      const matchesSearch = nomeAluno.toLowerCase().includes(term) || nomeProf.toLowerCase().includes(term);

      const matchesStatus = this.selectedStatus.size === 0 || (item.status && this.selectedStatus.has(item.status));

      let matchesPeriodo = true;
      if (this.filterPeriodo === 'HOJE') {
        const itemDate = new Date(item.dataHora).toISOString().split('T')[0];
        matchesPeriodo = itemDate === today;
      }

      return matchesSearch && matchesStatus && matchesPeriodo;
    });

    this.currentLimit = this.itemsPerPage;
    this.updateView();
  }

  updateView() {
    this.visibleAtendimentos = this.filteredAtendimentos.slice(0, this.currentLimit);
  }

  loadMore() {
    if (this.isLoadingMore) return;
    this.isLoadingMore = true;
    this.loadMoreTimeoutId = setTimeout(() => {
      this.currentLimit += this.itemsPerPage;
      this.updateView();
      this.isLoadingMore = false;
      this.loadMoreTimeoutId = null;
    }, 500);
  }

  toggleFilterStatus(status: string) {
    if (this.selectedStatus.has(status)) this.selectedStatus.delete(status);
    else this.selectedStatus.add(status);
    this.applyFilters();
  }

  toggleAllStatus() {
    this.selectedStatus.clear();
    this.applyFilters();
  }

  setPeriodo(periodo: string) {
    this.filterPeriodo = periodo;
    this.applyFilters();
  }

  clearFilters() {
    this.searchControl.setValue('');
    this.selectedStatus.clear();
    this.filterPeriodo = 'TODOS';
    this.applyFilters();
  }

  hasActiveFilters(): boolean {
    return this.selectedStatus.size > 0 || !!this.searchControl.value || this.filterPeriodo !== 'TODOS';
  }

  isAtrasado(item: any): boolean {
    const statusAtual = (item.status || '').toUpperCase();
    if (statusAtual !== 'AGENDADO') { return false; }

    let dataAtendimento: Date;
    if (Array.isArray(item.dataHora)) {
      const ano = item.dataHora[0];
      const mes = item.dataHora[1] - 1;
      const dia = item.dataHora[2];
      const hora = item.dataHora[3] || 0;
      const min = item.dataHora[4] || 0;
      dataAtendimento = new Date(ano, mes, dia, hora, min);
    } else {
      dataAtendimento = new Date(item.dataHora);
    }
    const agora = new Date();
    return dataAtendimento.getTime() < agora.getTime();
  }

  getStatusClass(item: any): string {
    if (this.isAtrasado(item)) return 'atrasado';
    return (item.status || '').toLowerCase();
  }

  getStatusLabel(item: any): string {
    if (this.isAtrasado(item)) return 'ATRASADO';
    return item.status;
  }

  get isCoordenadorCurso(): boolean {
    return this.authService.hasRole('CARGO_COORDENADOR_CURSO');
  }

  get isCoordenadorNaapi(): boolean {
    return this.authService.hasRole('CARGO_COORDENADOR_NAAPI');
  }

  debugDate(item: any): Date {
    if (Array.isArray(item.dataHora)) {
      const [ano, mes, dia, hora, min] = item.dataHora;
      return new Date(ano, mes - 1, dia, hora || 0, min || 0);
    }
    return new Date(item.dataHora);
  }

  getResponsaveisLista(item: any): string[] {
    if (!item) return [];

    if (Array.isArray(item.responsaveis)) {
      return item.responsaveis
        .map((r: any) => r?.nome || r?.nomeCompleto || r?.email || r?.id)
        .filter((v: any) => typeof v === 'string' && v.trim().length > 0);
    }

    if (Array.isArray(item.nomesResponsaveis)) {
      return item.nomesResponsaveis.filter((v: any) => typeof v === 'string' && v.trim().length > 0);
    }

    if (typeof item.nomeProfissional === 'string' && item.nomeProfissional.trim().length > 0) {
      return [item.nomeProfissional];
    }

    return [];
  }

  getResponsaveisResumo(item: any): string {
    const lista = this.getResponsaveisLista(item);
    if (lista.length === 0) return 'Profissional';
    return lista.join(', ');
  }

  getAtendimentoSlug(item: any): string {
    const label = [item?.nomeAluno, item?.nomeTipoAtendimento].filter(Boolean).join(' ');
    return buildIdSlug(item.id, label);
  }
}
