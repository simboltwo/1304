import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TipoAtendimentoService } from '../../../core/services/tipo-atendimento';
import { TipoAtendimento } from '../../../core/models/tipo-atendimento';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-tipo-atendimento-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './tipo-atendimento-list.html',
  styleUrls: ['./tipo-atendimento-list.scss']
})
export class TipoAtendimentoListComponent implements OnInit {
  private service = inject(TipoAtendimentoService);
  private router = inject(Router);
  private toastService = inject(ToastService);

  allTipos: TipoAtendimento[] = [];
  filteredTipos: TipoAtendimento[] = [];
  visibleTipos: TipoAtendimento[] = [];

  tipoToDelete: TipoAtendimento | null = null;
  mouseX = 0;
  mouseY = 0;

  searchControl = new FormControl('');

  ngOnInit() {
    this.loadData();
    this.setupSearch();
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  loadData() {
    this.service.findAll().subscribe({
      next: (data) => {
        this.allTipos = data.sort((a, b) => a.nome.localeCompare(b.nome));
        this.applyFilters();
      },
      error: (err) => {
        console.error('Erro ao carregar tipos', err);
        this.toastService.show('Erro ao carregar a lista de modalidades.', 'danger');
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
    this.filteredTipos = this.allTipos.filter(t => t.nome.toLowerCase().includes(term));
    this.visibleTipos = this.filteredTipos;
  }

  clearFilters() {
    this.searchControl.setValue('');
  }

  openFormModal() {
    this.router.navigate(['/tipos-atendimento/novo']);
  }

  editTipo(item: TipoAtendimento, event: Event) {
    event.stopPropagation();
    this.router.navigate(['/tipos-atendimento/editar', item.id]);
  }

  deleteTipo(item: TipoAtendimento, event: Event) {
    event.stopPropagation();
    this.tipoToDelete = item;
  }

  cancelDelete() {
    this.tipoToDelete = null;
  }

  confirmDelete() {
    if (!this.tipoToDelete) return;
    const item = this.tipoToDelete;

    this.service.delete(item.id).subscribe({
      next: () => {
        this.toastService.show('Modalidade excluída com sucesso!', 'success');
        this.loadData();
        this.tipoToDelete = null;
      },
      error: (err) => {
        console.error('Erro ao excluir:', err);
        let erroMsg = 'Erro ao tentar excluir a modalidade.';
        if (err.status === 400 || err.status === 409 || err.status === 500) {
          erroMsg = 'Não é possível excluir: Existem atendimentos vinculados a esta modalidade.';
        } else if (err.error && err.error.message) {
          erroMsg = err.error.message;
        }
        this.toastService.show(erroMsg, 'danger');
        this.tipoToDelete = null;
      }
    });
  }
}
