import { Component, OnInit, OnDestroy, inject, HostListener } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NgxMaskDirective } from 'ngx-mask';
import { AlunoService } from '../../../core/services/aluno';
import { CursoService } from '../../../core/services/curso';
import { AuthService } from '../../../core/services/auth';
import { Curso } from '../../../core/models/curso.model';
import { Aluno } from '../../../core/models/aluno.model';
import { ImageCropperComponent, ImageCroppedEvent } from 'ngx-image-cropper';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ToastService } from '../../../core/services/toast.service';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';
@Component({ selector: 'app-aluno-form', standalone: true, imports: [CommonModule, NgIf, ReactiveFormsModule, RouterModule, NgxMaskDirective, ImageCropperComponent, CustomSelectComponent], templateUrl: './aluno-form.html', styleUrls: ['./aluno-form.scss'] })
export class AlunoFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private alunoService = inject(AlunoService);
  private cursoService = inject(CursoService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toastService = inject(ToastService);
  private sanitizer = inject(DomSanitizer);
  alunoForm!: FormGroup;
  isEditMode = false;
  submitting = false;
  alunoId: number | null = null;
  cursos: Curso[] = [];
  showResponsaveis = false;
  isCoordenadorRestrito = false;
  cursoCoordenadoNome = '';
  photoPreview: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  imageChangedEvent: any = '';
  croppedImage: SafeUrl = '';
  blobImage: Blob | null = null;
  showCropper = false;
  mouseX = 0;
  mouseY = 0;
  private croppedObjectUrl: string | null = null;
  statusOptions = [
    { label: 'Ativo', value: 'ATIVO' },
    { label: 'Egresso', value: 'EGRESSO' },
    { label: 'Trancado', value: 'TRANCADO' },
    { label: 'Cancelado', value: 'CANCELADO' }
  ];
  parentescoOptions = [
    { label: 'Pai', value: 'Pai' },
    { label: 'Mãe', value: 'Mãe' },
    { label: 'Tio(a)', value: 'Tio(a)' },
    { label: 'Avô(ó)', value: 'Avô(ó)' },
    { label: 'Irmão(ã)', value: 'Irmão(ã)' },
    { label: 'Outro', value: 'Outro' }
  ];
  tipoAlunoOptions = [
    { label: 'Graduação', value: 'GRADUACAO' },
    { label: 'Ensino Técnico', value: 'TECNICO' }
  ];
  turnoOptions = [
    { label: 'Manhã', value: 'MANHA' },
    { label: 'Tarde', value: 'TARDE' },
    { label: 'Noite', value: 'NOITE' },
    { label: 'Integral', value: 'INTEGRAL' }
  ];
  serieOptions = [
    { label: '1ª Série', value: '1' },
    { label: '2ª Série', value: '2' },
    { label: '3ª Série', value: '3' }
  ];
  semestreOptions: Array<{label: string, value: string}> = [
    { label: 'SEM', value: 'SEM' }
  ];

  ngOnInit() { this.initForm(); this.loadCursos(); this.checkUserPermissions(); this.checkEditMode();
    this.alunoForm.get('tipoAluno')?.valueChanges.subscribe(() => this.aplicarRegrasTipoAluno());
    this.alunoForm.get('paisAutorizadosBuscar')?.valueChanges.subscribe(val => { this.showResponsaveis = val;
      if (val && this.responsaveis.length === 0) { this.addResponsavel(); }
      if (!val) { this.responsaveis.clear(); } }); }

  ngOnDestroy() {
    this.revokeCroppedObjectUrl();
  }
  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) { this.mouseX = event.clientX; this.mouseY = event.clientY; }
  private initForm() {
    this.alunoForm = this.fb.group({  nome: ['', [Validators.required, Validators.minLength(3)]], matricula: ['', [Validators.required]], cpf: [''], dataNascimento: [''], email: ['', [Validators.email]], telefone: [''], cursoId: [null, [Validators.required]], cursoSecundarioId: [null],
      enderecoResidencialCompleto: [''],
      tipoAluno: ['GRADUACAO', [Validators.required]],
      anoIngresso: [null],
      semestre: ['SEM'],
      turno: [''],
      serieAtual: [''],
      status: ['ATIVO'], paisAutorizadosBuscar: [false], listaResponsaveis: this.fb.array([]) });
    this.aplicarRegrasTipoAluno();
  }

  get isTecnico(): boolean {
    return this.alunoForm?.get('tipoAluno')?.value === 'TECNICO';
  }

  private aplicarRegrasTipoAluno() {
    const tipoAluno = this.alunoForm.get('tipoAluno')?.value;
    const semestreCtrl = this.alunoForm.get('semestre');
    const serieAtual = this.alunoForm.get('serieAtual');
    const turno = this.alunoForm.get('turno');
    const cursoSecundarioId = this.alunoForm.get('cursoSecundarioId');

    if (tipoAluno === 'TECNICO') {
      this.semestreOptions = [
        { label: 'SEM', value: 'SEM' },
        { label: '1° Semestre', value: '1°SEM' },
        { label: '2° Semestre', value: '2°SEM' },
        { label: '3° Semestre', value: '3°SEM' }
      ];
      semestreCtrl?.clearValidators();
      semestreCtrl?.setValue(semestreCtrl?.value || 'SEM');
      serieAtual?.setValidators([Validators.required]);
      cursoSecundarioId?.setValue(null);
    } else {
      this.semestreOptions = [ { label: 'SEM', value: 'SEM' } ];
      semestreCtrl?.setValue('SEM');
      serieAtual?.clearValidators();
      serieAtual?.setValue('');
      turno?.setValue('');
    }

    semestreCtrl?.updateValueAndValidity({ emitEvent: false });
    serieAtual?.updateValueAndValidity({ emitEvent: false });
    turno?.updateValueAndValidity({ emitEvent: false });
    cursoSecundarioId?.updateValueAndValidity({ emitEvent: false });
  }
  private checkUserPermissions() {
    const isCoordCurso = this.authService.hasRole('CARGO_COORDENADOR_CURSO');
    const isGlobalAdmin = this.authService.hasAnyRole(['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO']);
    if (isCoordCurso && !isGlobalAdmin) { this.isCoordenadorRestrito = true;
      const user = this.authService.getUser();
      if (user && user.cursoCoordenado) { this.cursoCoordenadoNome = user.cursoCoordenado.nome; this.alunoForm.patchValue({ cursoId: user.cursoCoordenado.id }); } }
  }
  get responsaveis(): FormArray { return this.alunoForm.get('listaResponsaveis') as FormArray; }
  addResponsavel() { const respGroup = this.fb.group({ nome: ['', Validators.required], parentesco: ['', Validators.required], parentescoOutro: [''], telefone: ['', Validators.required], email: [''] }); this.responsaveis.push(respGroup); }
  removeResponsavel(index: number) { this.responsaveis.removeAt(index); }
  private patchForm(aluno: Aluno) {
    this.responsaveis.clear();
    if (aluno.listaResponsaveis && aluno.listaResponsaveis.length > 0) {
      aluno.listaResponsaveis.forEach(r => {
        const g = this.fb.group({ nome: [r.nome, Validators.required], parentesco: [r.parentesco, Validators.required], parentescoOutro: [''], telefone: [r.telefone, Validators.required], email: [r.email] }); this.responsaveis.push(g);
      });
    }
    this.alunoForm.patchValue({ nome: aluno.nome, matricula: aluno.matricula, cpf: aluno.cpf, dataNascimento: aluno.dataNascimento, email: aluno.email, telefone: aluno.telefone, enderecoResidencialCompleto: aluno.enderecoResidencialCompleto, cursoId: aluno.curso ? aluno.curso.id : (aluno as any).cursoId, cursoSecundarioId: aluno.cursoSecundario ? aluno.cursoSecundario.id : (aluno as any).cursoSecundarioId, status: aluno.status, tipoAluno: (aluno as any).tipoAluno || 'GRADUACAO', anoIngresso: (aluno as any).anoIngresso, semestre: (aluno as any).semestre || (aluno as any).periodoAtual || 'SEM', turno: (aluno as any).turno, serieAtual: (aluno as any).serieAtual });
    this.aplicarRegrasTipoAluno();
    this.alunoForm.get('paisAutorizadosBuscar')?.setValue(aluno.paisAutorizadosBuscar, { emitEvent: false });
    this.showResponsaveis = !!aluno.paisAutorizadosBuscar;
    const foto = (aluno as any).fotoUrl || aluno.foto;
    if (foto) { this.photoPreview = foto; }
    if (this.isCoordenadorRestrito) { const user = this.authService.getUser(); if (user && user.cursoCoordenado) { this.alunoForm.patchValue({ cursoId: user.cursoCoordenado.id }); } }
    this.alunoForm.markAsPristine();
  }
  private loadCursos() { this.cursoService.findAll().subscribe(data => this.cursos = data); }
  private checkEditMode() {
    const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    if (id) { this.isEditMode = true; this.alunoId = id; this.alunoService.findById(this.alunoId).subscribe({ next: (aluno) => this.patchForm(aluno), error: (err) => { console.error('Erro', err); this.toastService.show('Erro ao carregar aluno.', 'danger'); } }); }
  }
  isFieldInvalid(fieldName: string): boolean { const field = this.alunoForm.get(fieldName); return !!(field && field.invalid && (field.dirty || field.touched)); }
  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) { if (file.size > 10 * 1024 * 1024) { this.toastService.show('A imagem deve ter no máximo 10MB.', 'danger'); return; } this.imageChangedEvent = event; this.showCropper = true; }
  }
  imageCropped(event: ImageCroppedEvent) { if (event.objectUrl && event.blob) { this.revokeCroppedObjectUrl(); this.croppedObjectUrl = event.objectUrl; this.croppedImage = this.sanitizer.bypassSecurityTrustUrl(event.objectUrl); this.blobImage = event.blob; } }
  confirmUpload() {
    if (this.isEditMode && this.alunoId && this.blobImage) { const file = new File([this.blobImage], "aluno_perfil.png", { type: "image/png" }); this.alunoService.uploadFoto(this.alunoId, file).subscribe({
        next: (alunoAtualizado: any) => { this.toastService.show('Foto atualizada com sucesso!', 'success'); const timestamp = new Date().getTime(); this.photoPreview = `${alunoAtualizado.fotoUrl}?t=${timestamp}`; this.cancelCropper(); },
        error: (err: any) => { console.error('Erro upload:', err); this.toastService.show('Erro ao atualizar a foto.', 'danger'); } }); }
    else if (!this.isEditMode && this.blobImage) { this.selectedFile = new File([this.blobImage], "aluno_perfil.png", { type: "image/png" });
      const reader = new FileReader(); reader.onload = () => this.photoPreview = reader.result; reader.readAsDataURL(this.selectedFile); this.toastService.show('Foto recortada! Será salva ao cadastrar o aluno.', 'info'); this.cancelCropper(); }
  }
  cancelCropper() { this.showCropper = false; this.imageChangedEvent = ''; this.croppedImage = ''; this.revokeCroppedObjectUrl(); }
  private revokeCroppedObjectUrl() { if (this.croppedObjectUrl) { URL.revokeObjectURL(this.croppedObjectUrl); this.croppedObjectUrl = null; } }
  getInitials(nome: string): string { if (!nome) return ''; const parts = nome.trim().split(/\s+/); if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase(); return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase(); }
  private normalizePhoneDigits(value: string | null | undefined): string {
    return (value || '').replace(/\D/g, '').slice(0, 11);
  }
  onSubmit() { if (this.alunoForm.invalid) { this.alunoForm.markAllAsTouched(); return; } this.submitting = true; const formValue = this.alunoForm.value; formValue.cursoId = Number(formValue.cursoId);
    formValue.telefone = this.normalizePhoneDigits(formValue.telefone);
    if (Array.isArray(formValue.listaResponsaveis)) {
      formValue.listaResponsaveis = formValue.listaResponsaveis.map((resp: any) => ({
        ...resp,
        telefone: this.normalizePhoneDigits(resp?.telefone)
      }));
    }
    if (formValue.anoIngresso) { formValue.anoIngresso = Number(formValue.anoIngresso); }
    if (formValue.cursoSecundarioId) { formValue.cursoSecundarioId = Number(formValue.cursoSecundarioId); } else { formValue.cursoSecundarioId = null; }
    // manter compatibilidade com backend: mapear 'semestre' para 'periodoAtual'
    formValue.periodoAtual = formValue.semestre;
    if (formValue.tipoAluno === 'TECNICO') {
      formValue.cursoSecundarioId = null;
    } else {
      formValue.serieAtual = null;
      formValue.turno = null;
    }
    if (!formValue.paisAutorizadosBuscar) { formValue.listaResponsaveis = []; }
    const request = (this.isEditMode && this.alunoId) ? this.alunoService.update(this.alunoId, formValue) : this.alunoService.create(formValue);
    request.subscribe({ next: (alunoSalvo: any) => { if (!this.isEditMode && this.selectedFile && alunoSalvo.id) { this.alunoService.uploadFoto(alunoSalvo.id, this.selectedFile).subscribe({ next: () => { this.submitting = false; this.finalizarComSucesso(); },
              error: (err) => { console.error(err); this.toastService.show('Aluno salvo, mas houve erro ao enviar foto.', 'warning'); this.finalizarComSucesso();
              } }); } else { this.submitting = false; this.finalizarComSucesso(); } },
        error: (err) => { this.submitting = false; this.toastService.show('Erro ao salvar aluno.', 'danger'); console.error(err); } }); }
  private finalizarComSucesso() { const msg = this.isEditMode ? 'Aluno atualizado!' : 'Aluno cadastrado com sucesso!'; this.toastService.show(msg, 'success');
    if (this.isEditMode && this.alunoId) { const slug = buildIdSlug(this.alunoId, this.alunoForm.get('nome')?.value); this.router.navigate(['/alunos', slug]); } else { this.router.navigate(['/alunos']); } }
  onCancel() { if (this.isEditMode && this.alunoId) { const slug = buildIdSlug(this.alunoId, this.alunoForm.get('nome')?.value); this.router.navigate(['/alunos', slug]); } else { this.router.navigate(['/alunos']); } }
  goBack() { window.history.back(); } }
