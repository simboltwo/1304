import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TurmaService } from '../../../core/services/turma';
import { CursoService } from '../../../core/services/curso';
import { UsuarioService } from '../../../core/services/usuario';
import { AuthService } from '../../../core/services/auth';
import { Curso } from '../../../core/models/curso.model';
import { ToastService } from '../../../core/services/toast.service';
import { parseIdFromSlug } from '../../../core/utils/route-slug';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';
import { ModalidadeTurma, SituacaoTurma, TipoTurma } from '../../../core/dtos/TurmaDto';

@Component({
  selector: 'app-turma-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, CustomSelectComponent],
  templateUrl: './turma-form.html',
  styleUrls: ['./turma-form.scss']
})
export class TurmaFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private turmaService = inject(TurmaService);
  private cursoService = inject(CursoService);
  private usuarioService = inject(UsuarioService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  form!: FormGroup;
  cursos: Curso[] = [];
  availableCursos: Curso[] = [];
  professores: any[] = [];
  isEditMode = false;
  turmaId: number | null = null;
  submitting = false;
  mouseX = 0;
  mouseY = 0;
  isCoordenadorRestrito = false;
  cursoCoordenadoNome = '';
  semestreOptions = [
    { label: '1o Semestre', value: '1' },
    { label: '2o Semestre', value: '2' }
  ];
  tipoTurmaOptions = [
    { label: 'Graduação', value: 'GRADUACAO' },
    { label: 'Técnico', value: 'TECNICO' }
  ];
  modalidadeOptions = [
    { label: 'Presencial', value: 'PRESENCIAL' },
    { label: 'Remoto', value: 'REMOTO' },
    { label: 'A Distância', value: 'A_DISTANCIA' },
    { label: 'Semi-Presencial', value: 'SEMI_PRESENCIAL' }
  ];
  situacaoOptions = [
    { label: 'A DEFINIR DOCENTE', value: 'A_DEFINIR_DOCENTE' },
    { label: 'ABERTA', value: 'ABERTA' },
    { label: 'AGUARDANDO HOMOLOGAÇÃO', value: 'AGUARDANDO_HOMOLOGACAO' },
    { label: 'CONSOLIDADA', value: 'CONSOLIDADA' }
  ];
  turnoOptions = [
    { label: 'Matutino', value: 'MATUTINO' },
    { label: 'Vespertino', value: 'VESPERTINO' },
    { label: 'Noturno', value: 'NOTURNO' },
    { label: 'Integral', value: 'INTEGRAL' }
  ];

  ngOnInit() {
    this.initForm();
    this.loadCursos();
    this.loadProfessores();
    this.checkUserPermissions();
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
      codigo: [''],
      cursoId: [null, [Validators.required]],
      professorId: [null],
      tipoTurma: ['GRADUACAO' as TipoTurma, [Validators.required]],
      modalidade: ['PRESENCIAL' as ModalidadeTurma, [Validators.required]],
      situacao: ['ABERTA' as SituacaoTurma, [Validators.required]],
      horario: [''],
      local: [''],
      ano: [new Date().getFullYear(), [Validators.required]],
      semestre: ['1', [Validators.required]],
      periodoInicio: [''],
      periodoFim: [''],
      turno: [null as string | null]
    });

    this.form.get('tipoTurma')?.valueChanges.subscribe((tipo) => {
      const semestreControl = this.form.get('semestre');
      const turnoControl = this.form.get('turno');
      if (!semestreControl || !turnoControl) return;

      if (tipo === 'TECNICO') {
        semestreControl.clearValidators();
        semestreControl.setValue(null, { emitEvent: false });
        turnoControl.clearValidators();
      } else {
        semestreControl.setValidators([Validators.required]);
        semestreControl.setValue(semestreControl.value || '1', { emitEvent: false });
        turnoControl.clearValidators();
        turnoControl.setValue(null, { emitEvent: false });
      }

      semestreControl.updateValueAndValidity({ emitEvent: false });
      turnoControl.updateValueAndValidity({ emitEvent: false });
      this.filterAvailableCursos(tipo);
    });
  }

  private checkUserPermissions() {
    const isCoordCurso = this.authService.hasRole('CARGO_COORDENADOR_CURSO');
    const isGlobal = this.authService.hasAnyRole(['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO']);

    if (isCoordCurso && !isGlobal) {
      this.isCoordenadorRestrito = true;
      const user = this.authService.getUser();
      if (user && user.cursoCoordenado) {
        this.cursoCoordenadoNome = user.cursoCoordenado.nome;
        this.form.patchValue({ cursoId: user.cursoCoordenado.id });
      }
    }
  }

  private loadCursos() {
    this.cursoService.findAll().subscribe(res => { this.cursos = res; this.availableCursos = res; });
  }

  private loadProfessores() {
    this.usuarioService.findAll().subscribe(users => {
      this.professores = users.filter((u: any) =>
        u.cargo === 'CARGO_PROFESSOR' ||
        (u.roles && u.roles.includes('CARGO_PROFESSOR')) ||
        (u.cargos && u.cargos.some((c: any) => c.authority === 'CARGO_PROFESSOR'))
      ).sort((a: any, b: any) => a.nome.localeCompare(b.nome));
    });
  }

  private checkEditMode() {
    const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.turmaId = id;
      this.isEditMode = true;
      this.turmaService.findById(this.turmaId).subscribe({
        next: (turma) => this.patchForm(turma),
        error: (err) => {
          console.error(err);
          this.toastService.show('Erro ao carregar turma.', 'danger');
          this.onCancel();
        }
      });
    }
  }

  private patchForm(turma: any) {
    this.form.patchValue({
      nome: turma.nome,
      cursoId: turma.curso ? turma.curso.id : turma.cursoId,
      codigo: turma.codigo || turma.codigoTurma || '',
      professorId: turma.professor ? turma.professor.id : (turma.professores && turma.professores.length > 0 ? turma.professores[0].id : null),
      tipoTurma: turma.tipoTurma || 'GRADUACAO',
      modalidade: turma.modalidade || 'PRESENCIAL',
      situacao: turma.situacao || 'ABERTA',
      horario: turma.horario || '',
      local: turma.local || '',
      ano: turma.anoLetivo || turma.ano,
      semestre: turma.tipoTurma === 'TECNICO' ? null : String(turma.semestre || turma.periodo || '1'),
      periodoInicio: turma.periodoInicio || turma.dataInicio || '',
      periodoFim: turma.periodoFim || turma.dataFim || '',
      turno: turma.tipoTurma === 'TECNICO' ? (turma.turno || null) : null
    });

    if (this.isCoordenadorRestrito) {
      const user = this.authService.getUser();
      if (user && user.cursoCoordenado) {
        this.form.patchValue({ cursoId: user.cursoCoordenado.id });
      }
    }
  }

  private filterAvailableCursos(tipo: string) {
    if (!this.cursos || this.cursos.length === 0) { this.availableCursos = []; return; }
    if (!tipo) { this.availableCursos = this.cursos; return; }
    this.availableCursos = this.cursos.filter(c => {
      if (!c.tipoCurso) return true;
      return tipo === 'TECNICO' ? c.tipoCurso === 'TECNICO' : c.tipoCurso === 'GRADUACAO';
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  onCancel() {
    this.router.navigate(['/turmas']);
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    const formValue = this.form.getRawValue();

    const payload = {
      ...formValue,
      semestre: formValue.tipoTurma === 'TECNICO' ? null : Number(formValue.semestre),
      turno: formValue.tipoTurma === 'TECNICO' ? formValue.turno : null,
      ano: Number(formValue.ano),
      curso: formValue.cursoId ? { id: Number(formValue.cursoId) } : null,
      codigo: formValue.codigo || null,
      periodoInicio: formValue.periodoInicio || null,
      periodoFim: formValue.periodoFim || null,
      professor: formValue.professorId ? { id: Number(formValue.professorId) } : null
    };

    delete payload.cursoId;
    delete payload.professorId;

    let request;
    if (this.isEditMode && this.turmaId) {
      payload.id = this.turmaId;
      request = this.turmaService.update(this.turmaId, payload);
    } else {
      request = this.turmaService.save(payload);
    }

    request.subscribe({
      next: () => {
        const msg = this.isEditMode ? 'Turma atualizada com sucesso!' : 'Turma criada com sucesso!';
        this.toastService.show(msg, 'success');
        this.onCancel();
      },
      error: (err) => {
        console.error(err);
        this.submitting = false;
        this.toastService.show('Erro ao salvar os dados da turma.', 'danger');
      }
    });
  }

  goBack() {
    window.history.back();
  }

  get isTecnico(): boolean {
    return this.form.get('tipoTurma')?.value === 'TECNICO';
  }
}
