import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CursoService } from '../../../core/services/curso';
import { Curso } from '../../../core/models/curso.model';
import { ToastService } from '../../../core/services/toast.service';
import { parseIdFromSlug } from '../../../core/utils/route-slug';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';

@Component({
  selector: 'app-curso-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, CustomSelectComponent],
  templateUrl: './curso-form.html',
  styleUrls: ['./curso-form.scss']
})
export class CursoFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private service = inject(CursoService);
  private toastService = inject(ToastService);

  form!: FormGroup;
  isEditMode = false;
  submitting = false;
  cursoId: number | null = null;
  mouseX = 0;
  mouseY = 0;
  tipoCursoOptions = [
    { label: 'Graduação', value: 'GRADUACAO' },
    { label: 'Ensino Técnico', value: 'TECNICO' }
  ];

  modalidadeOptions = [
    { label: 'Presencial', value: 'PRESENCIAL' },
    { label: 'Remoto', value: 'REMOTO' },
    { label: 'A Distância', value: 'A_DISTANCIA' },
    { label: 'Semi-Presencial', value: 'SEMI_PRESENCIAL' }
  ];

  seriesOptions = [
    { label: '1ª Série', value: 1 },
    { label: '2ª Série', value: 2 },
    { label: '3ª Série', value: 3 },
    { label: '4ª Série', value: 4 },
    { label: '5ª Série', value: 5 }
  ];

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
      descricao: [''],
      tipoCurso: ['GRADUACAO'],
      codigoInep: [''],
      codigoCefet: [''],
      modalidade: ['PRESENCIAL'],
      series: [[]]
    });
    this.form.get('tipoCurso')?.valueChanges.subscribe(() => this.applyTipoCursoRules());
    this.applyTipoCursoRules();
  }

  private applyTipoCursoRules() {
    const tipo = this.form.get('tipoCurso')?.value;
    const codigoInep = this.form.get('codigoInep');
    const codigoCEFET = this.form.get('codigoCefet');

    if (!codigoInep || !codigoCEFET) return;

    if (tipo === 'GRADUACAO') {
      codigoInep.setValidators([]);
      codigoCEFET.setValidators([]);
    } else {
      codigoInep.setValidators([]);
      codigoCEFET.setValidators([]);
    }

    codigoInep.updateValueAndValidity({ emitEvent: false });
    codigoCEFET.updateValueAndValidity({ emitEvent: false });
  }

  private checkEditMode() {
    const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.cursoId = id;
      this.isEditMode = true;
      this.service.findById(this.cursoId).subscribe({
        next: (dados) => this.form.patchValue(dados),
        error: (err) => {
          console.error(err);
          this.toastService.show('Erro ao carregar dados do curso.', 'danger');
          this.goBack();
        }
      });
    }
  }

  goBack() {
    window.history.back();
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
    const curso: Curso = { ...this.form.value, id: this.cursoId || 0 };
    let request;

    if (this.isEditMode && this.cursoId) {
      request = this.service.update(this.cursoId, curso);
    } else {
      request = this.service.insert(curso);
    }

    request.subscribe({
      next: () => {
        this.toastService.show('Curso salvo com sucesso!', 'success');
        this.goBack();
      },
      error: (err) => {
        console.error(err);
        this.submitting = false;
        this.toastService.show('Erro ao salvar o curso.', 'danger');
      }
    });
  }
}
