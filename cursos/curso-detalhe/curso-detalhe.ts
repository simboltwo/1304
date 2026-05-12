import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CursoService } from '../../../core/services/curso';
import { Curso } from '../../../core/models/curso.model';
import { ToastService } from '../../../core/services/toast.service';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';

@Component({
  selector: 'app-curso-detalhe',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './curso-detalhe.html',
  styleUrls: ['./curso-detalhe.scss']
})
export class CursoDetalheComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cursoService = inject(CursoService);
  private toastService = inject(ToastService);

  curso: Curso | null = null;
  loading = true;
  cursoToDelete: Curso | null = null;
  mouseX = 0;
  mouseY = 0;

  ngOnInit() {
    const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadCurso(id);
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  loadCurso(id: number) {
    this.loading = true;
    this.cursoService.findById(id).subscribe({
      next: (data) => {
        this.curso = data;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.toastService.show('Erro ao carregar curso.', 'danger');
        this.goBack();
      }
    });
  }

  goBack() {
    window.history.back();
  }

  verTurmas() {
    if(this.curso) {
      this.router.navigate(['/cursos', buildIdSlug(this.curso.id, this.curso.nome), 'turmas']);
    }
  }

  editarCurso() {
    if(this.curso) {
      this.router.navigate(['/cursos/editar', buildIdSlug(this.curso.id, this.curso.nome)]);
    }
  }

  onDelete() {
    this.cursoToDelete = this.curso;
  }

  cancelDelete() {
    this.cursoToDelete = null;
  }

  confirmDelete() {
    if (!this.cursoToDelete) return;
    this.cursoService.delete(this.cursoToDelete.id).subscribe({
      next: () => {
        this.toastService.show('Curso excluído com sucesso!', 'success');
        this.router.navigate(['/cursos']);
      },
      error: (err) => {
        console.error('Erro ao excluir:', err);
        let msg = 'Erro ao tentar excluir o curso.';
        if (err.status === 400 || err.status === 500 || err.status === 409) {
          msg = 'Não é possível excluir: Existem turmas vinculadas a este curso.';
        } else if (err.error && err.error.message) {
          msg = err.error.message;
        }
        this.toastService.show(msg, 'danger');
        this.cursoToDelete = null;
      }
    });
  }
}
