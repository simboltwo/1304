import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DiagnosticoService } from '../../../core/services/diagnostico';
import { Diagnostico } from '../../../core/models/diagnostico.model';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-diagnostico-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './diagnostico-form.html',
  styleUrls: ['./diagnostico-form.scss']
})
export class DiagnosticoFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private diagnosticoService = inject(DiagnosticoService);
  private toastService = inject(ToastService);

  form!: FormGroup;
  isEditMode = false;
  submitting = false;
  diagnosticoId: number | null = null;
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
      nome: ['', [Validators.required, Validators.minLength(3)]],
      cid: ['', [Validators.required]],
      sigla: ['', [Validators.maxLength(10)]],
    });
  }

  private checkEditMode() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.diagnosticoId = Number(id);
      this.isEditMode = true;
      this.diagnosticoService.findById(this.diagnosticoId).subscribe({
        next: (dados) => this.patchForm(dados),
        error: (err) => {
          console.error(err);
          this.toastService.show('Erro ao carregar os dados do diagnóstico.', 'danger');
          this.router.navigate(['/diagnosticos']);
        }
      });
    }
  }

  private patchForm(diagnostico: Diagnostico) {
    this.form.patchValue({
      nome: diagnostico.nome,
      sigla: diagnostico.sigla,
      cid: diagnostico.cid
    });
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
    const diagnostico: Diagnostico = { ...this.form.value, id: this.diagnosticoId || 0 };
    let request;

    if (this.isEditMode && this.diagnosticoId) {
      request = this.diagnosticoService.update(this.diagnosticoId, diagnostico);
    } else {
      request = this.diagnosticoService.insert(diagnostico);
    }

    request.subscribe({
      next: () => {
        this.toastService.show('Diagnóstico salvo com sucesso!', 'success');
        this.router.navigate(['/diagnosticos']);
      },
      error: (err) => {
        console.error('Erro ao salvar:', err);
        this.submitting = false;
        if (err.status === 409) {
          this.toastService.show('Erro: Já existe um diagnóstico com este CID ou Nome cadastrado.', 'danger');
        } else {
          this.toastService.show('Erro ao salvar o diagnóstico. Tente novamente.', 'danger');
        }
      }
    });
  }

  goBack() {
    window.history.back();
  }
}
