import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TipoAtendimentoService } from '../../../core/services/tipo-atendimento';
import { TipoAtendimento } from '../../../core/models/tipo-atendimento';

@Component({
  selector: 'app-tipo-atendimento-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './tipo-atendimento-form.html',
  styleUrls: ['./tipo-atendimento-form.scss']
})
export class TipoAtendimentoFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private service = inject(TipoAtendimentoService);

  form!: FormGroup;
  isEditMode = false;
  submitting = false;
  tipoId: number | null = null;
  mouseX = 0;
  mouseY = 0;

  ngOnInit() {
    this.initForm();
    this.checkEditMode();
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  private initForm() {
    this.form = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(3)]]
    });
  }

  private checkEditMode() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.tipoId = Number(id);
      this.isEditMode = true;
      this.service.findById(this.tipoId).subscribe({
        next: (dados) => this.form.patchValue(dados),
        error: (err) => {
          console.error(err);
          this.router.navigate(['/tipos-atendimento']);
        }
      });
    }
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    const tipo: TipoAtendimento = { ...this.form.value, id: this.tipoId || 0 };
    let request;

    if (this.isEditMode && this.tipoId) {
      request = this.service.update(this.tipoId, tipo);
    } else {
      request = this.service.insert(tipo);
    }

    request.subscribe({
      next: () => {
        this.router.navigate(['/tipos-atendimento']);
      },
      error: (err) => {
        console.error(err);
        this.submitting = false;
        alert('Erro ao salvar. Verifique se o nome já existe.');
      }
    });
  }

  goBack() {
    window.history.back();
  }
}
