import { Component, OnInit, OnDestroy, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { CursoService } from '../../../core/services/curso';
import { Curso } from '../../../core/models/curso.model';
import { ToastService } from '../../../core/services/toast.service';
import { buildIdSlug } from '../../../core/utils/route-slug';

@Component({
  selector: 'app-curso-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './curso-list.html',
  styleUrls: ['./curso-list.scss']
})
export class CursoListComponent implements OnInit, OnDestroy {
  private cursoService = inject(CursoService);
  private router = inject(Router);
  private toastService = inject(ToastService);

  allCursos: Curso[] = [];
  filteredCursos: Curso[] = [];
  visibleCursos: Curso[] = [];

  cursoToDelete: Curso | null = null;
  itemsPerPage = 12;
  currentLimit = 12;
  isLoadingMore = false;
  private loadMoreTimeoutId: ReturnType<typeof setTimeout> | null = null;
  mouseX = 0;
  mouseY = 0;

  searchControl = new FormControl('');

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

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  loadData() {
    this.cursoService.findAll().subscribe({
      next: (data) => {
        this.allCursos = data.sort((a, b) => a.nome.localeCompare(b.nome));
        this.applyFilters();
      },
      error: (err) => {
        console.error('Erro ao carregar cursos', err);
        this.toastService.show('Erro ao carregar a lista de cursos.', 'danger');
      }
    });
  }

  setupSearch() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => this.applyFilters());
  }

  applyFilters() {
    const term = (this.searchControl.value || '').toLowerCase().trim();
    this.filteredCursos = this.allCursos.filter(c =>
      c.nome.toLowerCase().includes(term) ||
      (c.descricao && c.descricao.toLowerCase().includes(term)) ||
      (c.codigoCefet && c.codigoCefet.toLowerCase().includes(term)) ||
      (c.codigoInep && c.codigoInep.toLowerCase().includes(term))
    );
    this.currentLimit = this.itemsPerPage;
    this.updateView();
  }

  updateView() {
    this.visibleCursos = this.filteredCursos.slice(0, this.currentLimit);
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

  clearFilters() {
    this.searchControl.setValue('');
  }

  openFormModal() {
    this.router.navigate(['/cursos/novo']);
  }

  openDetails(item: Curso, event?: Event) {
    if (event) event.stopPropagation();
    this.router.navigate(['/cursos', buildIdSlug(item.id, item.nome)]);
  }

  deleteCurso(item: Curso, event: Event) {
    event.stopPropagation();
    this.cursoToDelete = item;
  }

  cancelDelete() {
    this.cursoToDelete = null;
  }

  confirmDelete() {
    if (!this.cursoToDelete) return;
    const item = this.cursoToDelete;

    this.cursoService.delete(item.id).subscribe({
      next: () => {
        this.toastService.show('Curso excluído com sucesso!', 'success');
        this.loadData();
        this.cursoToDelete = null;
      },
      error: (err) => {
        console.error('Erro ao excluir:', err);
        let erroMsg = 'Erro ao tentar excluir o curso.';
        if (err.status === 400) {
          erroMsg = 'Não é possível excluir: Existem turmas ou alunos vinculados a este curso.';
        } else if (err.error && err.error.message) {
          erroMsg = err.error.message;
        }
        this.toastService.show(erroMsg, 'danger');
        this.cursoToDelete = null;
      }
    });
  }

  verTurmas(item: Curso, event: Event) {
    event.stopPropagation();
    this.router.navigate(['/cursos', buildIdSlug(item.id, item.nome), 'turmas']);
  }
}
