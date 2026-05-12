import { Component, OnInit, OnDestroy, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DiagnosticoService } from '../../../core/services/diagnostico';
import { Diagnostico } from '../../../core/models/diagnostico.model';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-diagnostico-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './diagnostico-list.html',
  styleUrls: ['./diagnostico-list.scss']
})
export class DiagnosticoListComponent implements OnInit, OnDestroy {
  private diagnosticoService = inject(DiagnosticoService);
  private router = inject(Router);
  private toastService = inject(ToastService);

  allDiagnosticos: Diagnostico[] = [];
  filteredDiagnosticos: Diagnostico[] = [];
  visibleDiagnosticos: Diagnostico[] = [];

  diagnosticoToDelete: Diagnostico | null = null;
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
    this.diagnosticoService.findAll().subscribe({
      next: (data) => {
        this.allDiagnosticos = data.sort((a, b) => (a.cid || '').localeCompare(b.cid || ''));
        this.applyFilters();
      },
      error: (err) => {
        console.error('Erro ao carregar diagnósticos', err);
        this.toastService.show('Erro ao carregar a lista de diagnósticos.', 'danger');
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
    this.filteredDiagnosticos = this.allDiagnosticos.filter(item => {
      const cid = item.cid ? item.cid.toLowerCase() : '';
      const nome = item.nome ? item.nome.toLowerCase() : '';
      return cid.includes(term) || nome.includes(term);
    });
    this.currentLimit = this.itemsPerPage;
    this.updateView();
  }

  updateView() {
    this.visibleDiagnosticos = this.filteredDiagnosticos.slice(0, this.currentLimit);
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
    this.router.navigate(['/diagnosticos/novo']);
  }

  editDiagnostico(item: Diagnostico, event: Event) {
    event.stopPropagation();
    this.router.navigate(['/diagnosticos/editar', item.id]);
  }

  deleteDiagnostico(item: Diagnostico, event: Event) {
    event.stopPropagation();
    this.diagnosticoToDelete = item;
  }

  cancelDelete() {
    this.diagnosticoToDelete = null;
  }

  confirmDelete() {
    if (!this.diagnosticoToDelete) return;
    const item = this.diagnosticoToDelete;

    this.diagnosticoService.delete(item.id).subscribe({
      next: () => {
        this.toastService.show('Diagnóstico excluído com sucesso!', 'success');
        this.loadData();
        this.diagnosticoToDelete = null;
      },
      error: (err) => {
        console.error('Erro ao excluir:', err);
        let erroMsg = 'Erro ao tentar excluir o diagnóstico.';
        if (err.status === 400 || err.status === 409 || err.status === 500) {
          erroMsg = 'Não é possível excluir: Existem alunos ou registros vinculados a este diagnóstico.';
        } else if (err.error && err.error.message) {
          erroMsg = err.error.message;
        }
        this.toastService.show(erroMsg, 'danger');
        this.diagnosticoToDelete = null;
      }
    });
  }
}
