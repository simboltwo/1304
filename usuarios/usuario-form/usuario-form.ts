import { Component, OnInit, OnDestroy, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NgxMaskDirective } from 'ngx-mask';
import { UsuarioService } from '../../../core/services/usuario';
import { CursoService } from '../../../core/services/curso';
import { Usuario } from '../../../core/models/usuario.model';
import { RegisterDTO } from '../../../core/dtos/RegisterDTO';
import { ToastService } from '../../../core/services/toast.service';
import { ImageCropperComponent, ImageCroppedEvent } from 'ngx-image-cropper';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';

@Component({
  selector: 'app-usuario-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, NgxMaskDirective, ImageCropperComponent, CustomSelectComponent],
  templateUrl: './usuario-form.html',
  styleUrls: ['./usuario-form.scss']
})
export class UsuarioFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private usuarioService = inject(UsuarioService);
  private cursoService = inject(CursoService);
  private toastService = inject(ToastService);
  private sanitizer = inject(DomSanitizer);

  form!: FormGroup;
  isEditMode = false;
  submitting = false;
  userId: number | null = null;
  listaCursos: any[] = [];
  showPassword = false;
  photoPreview: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  mouseX = 0;
  mouseY = 0;
  imageChangedEvent: any = '';
  croppedImage: SafeUrl = '';
  blobImage: Blob | null = null;
  showCropper = false;
  private croppedObjectUrl: string | null = null;

  cargosDisponiveis = [
    { label: 'Administrador (NAAPI)', value: 'CARGO_COORDENADOR_NAAPI' },
    { label: 'Coordenador de Curso', value: 'CARGO_COORDENADOR_CURSO' },
    { label: 'Técnico Administrativo', value: 'CARGO_TECNICO' },
    { label: 'Professor', value: 'CARGO_PROFESSOR' },
    { label: 'Estagiário', value: 'CARGO_ESTAGIARIO' }
  ];

  ngOnInit() {
    this.initForm();
    this.carregarCursos();

    this.form.get('matriculaAtiva')?.valueChanges.subscribe((ativo) => {
      this.updateMatriculaState(!!ativo);
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.userId = Number(id);
      this.isEditMode = true;
      this.checkEditMode();
    } else {
      this.form.get('senha')?.addValidators(Validators.required);
      this.form.get('senha')?.updateValueAndValidity();
    }

    this.form.get('cargo')?.valueChanges.subscribe(cargo => {
      this.atualizarValidacaoCurso(cargo);
    });
  }

  ngOnDestroy() {
    this.revokeCroppedObjectUrl();
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  private initForm() {
    this.form = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      matriculaAtiva: [false],
      matricula: [{ value: '', disabled: true }],
      telefone: [''],
      cargo: [null, [Validators.required]],
      cursoId: [null],
      ativo: [true],
      senha: [''],
      confirmarSenha: ['']
    }, { validators: this.passwordMatchValidator });
  }

  private checkEditMode() {
    if (this.userId) {
      this.form.get('senha')?.clearValidators();
      this.form.get('senha')?.updateValueAndValidity();

      this.usuarioService.findById(this.userId).subscribe({
        next: (user) => this.patchForm(user),
        error: (err) => {
          console.error(err);
          this.toastService.show('Erro ao carregar dados do usuário.', 'danger');
          this.router.navigate(['/usuarios']);
        }
      });
    }
  }

  private patchForm(user: Usuario) {
    const hasMatricula = !!user.matricula;
    let cargoValue = user.cargo;
    if (cargoValue && !cargoValue.startsWith('CARGO_')) {
      if (cargoValue === 'ADMIN') cargoValue = 'CARGO_COORDENADOR_NAAPI';
      else if (cargoValue === 'COORDENADOR') cargoValue = 'CARGO_COORDENADOR_CURSO';
      else cargoValue = 'CARGO_' + cargoValue;
    }
    this.form.patchValue({
      nome: user.nome,
      email: user.email,
      matriculaAtiva: hasMatricula,
      matricula: user.matricula || '',
      telefone: user.telefone,
      cargo: cargoValue,
      ativo: user.ativo,
      cursoId: user.cursoCoordenado?.id
    }, { emitEvent: false });
    if (user.fotoUrl) {
      this.photoPreview = user.fotoUrl;
    }
    this.updateMatriculaState(hasMatricula);
    this.atualizarValidacaoCurso(cargoValue);
    this.form.markAsPristine();
  }

  private updateMatriculaState(isActive: boolean) {
    const matriculaControl = this.form.get('matricula');
    if (isActive) {
      matriculaControl?.enable({ emitEvent: false });
    } else {
      matriculaControl?.setValue('', { emitEvent: false });
      matriculaControl?.disable({ emitEvent: false });
    }
  }

  private atualizarValidacaoCurso(cargo: string) {
    const cursoControl = this.form.get('cursoId');
    if (cargo && cargo.includes('CURSO')) {
      cursoControl?.setValidators([Validators.required]);
    } else {
      cursoControl?.clearValidators();
      cursoControl?.setValue(null);
    }
    cursoControl?.updateValueAndValidity();
  }

  private passwordMatchValidator(control: AbstractControl) {
    const senha = control.get('senha')?.value;
    const confirmar = control.get('confirmarSenha')?.value;
    if (!senha && !confirmar) return null;
    return senha === confirmar ? null : { mismatch: true };
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  goBack() {
    window.history.back();
  }

  getInitials(nome: string): string {
    if (!nome) return '';
    const parts = nome.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  getLabelCargo(valor: string): string {
    const cargo = this.cargosDisponiveis.find(c => c.value === valor);
    return cargo ? cargo.label : 'Cargo';
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  private carregarCursos() {
    this.cursoService.findAll().subscribe(res => this.listaCursos = res);
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        this.toastService.show('A imagem deve ter no máximo 10MB.', 'danger');
        return;
      }
      this.imageChangedEvent = event;
      this.showCropper = true;
    }
  }

  imageCropped(event: ImageCroppedEvent) {
    if (event.objectUrl && event.blob) {
      this.revokeCroppedObjectUrl();
      this.croppedObjectUrl = event.objectUrl;
      this.croppedImage = this.sanitizer.bypassSecurityTrustUrl(event.objectUrl);
      this.blobImage = event.blob;
    }
  }

  confirmUpload() {
    if (this.isEditMode && this.userId && this.blobImage) {
      const file = new File([this.blobImage], "perfil_ajustado.png", { type: "image/png" });
      this.usuarioService.uploadFoto(this.userId, file).subscribe({
        next: (usuarioAtualizado) => {
          this.toastService.show('Foto atualizada com sucesso!', 'success');
          const timestamp = new Date().getTime();
          this.photoPreview = `${usuarioAtualizado.fotoUrl}?t=${timestamp}`;
          this.cancelCropper();
        },
        error: (err) => {
          console.error('Erro ao enviar foto:', err);
          this.toastService.show('Erro ao atualizar a foto.', 'danger');
        }
      });
    } else if (!this.isEditMode && this.blobImage) {
      this.selectedFile = new File([this.blobImage], "perfil_ajustado.png", { type: "image/png" });
      const reader = new FileReader();
      reader.onload = () => this.photoPreview = reader.result;
      reader.readAsDataURL(this.selectedFile);
      this.toastService.show('Foto recortada! Será salva ao finalizar o cadastro.', 'info');
      this.cancelCropper();
    }
  }

  cancelCropper() {
    this.showCropper = false;
    this.imageChangedEvent = '';
    this.croppedImage = '';
    this.revokeCroppedObjectUrl();
  }

  private revokeCroppedObjectUrl() {
    if (this.croppedObjectUrl) {
      URL.revokeObjectURL(this.croppedObjectUrl);
      this.croppedObjectUrl = null;
    }
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting = true;
    if (this.isEditMode && this.userId) {
      this.updateUser();
    } else {
      this.createUser();
    }
  }

  private createUser() {
    const formValues = this.form.getRawValue();
    const newUser: RegisterDTO = {
      nome: (formValues.nome || '').toString().toUpperCase(),
      email: formValues.email,
      matricula: formValues.matriculaAtiva ? formValues.matricula : undefined,
      telefone: formValues.telefone,
      cargo: formValues.cargo,
      ativo: true,
      senha: formValues.senha,
      cursoId: formValues.cursoId
    };
    if (!newUser.matricula) delete newUser.matricula;
    if (!newUser.cursoId) delete newUser.cursoId;
    this.usuarioService.save(newUser).subscribe({
      next: (res: any) => {
        if (this.selectedFile && res.id) {
          this.usuarioService.uploadFoto(res.id, this.selectedFile).subscribe({
            next: () => {
              this.submitting = false;
              this.finalizarComSucesso();
            },
            error: (err: any) => {
              console.error(err);
              this.toastService.show('Usuário criado, mas houve erro ao salvar a foto.', 'warning');
              this.router.navigate(['/usuarios']);
            }
          });
        } else {
          this.submitting = false;
          this.finalizarComSucesso();
        }
      },
      error: (err: any) => {
        console.error(err);
        this.submitting = false;
        const msg = err.error?.message || 'Erro ao criar usuário.';
        this.toastService.show(msg, 'danger');
      }
    });
  }

  private updateUser() {
    if (!this.userId) return;
    const formValues = this.form.getRawValue();
    const updateData: any = {
      nome: (formValues.nome || '').toString().toUpperCase(),
      matricula: formValues.matriculaAtiva ? formValues.matricula : undefined,
      telefone: formValues.telefone,
      cargo: formValues.cargo,
      email: formValues.email
    };
    if (!updateData.matricula) delete updateData.matricula;
    if (formValues.cursoId) {
      updateData.cursoId = formValues.cursoId;
    }
    if (formValues.senha) {
      updateData.senha = formValues.senha;
      updateData.password = formValues.senha;
    }

    this.usuarioService.update(this.userId, updateData).subscribe({
      next: () => {
        this.submitting = false;
        this.finalizarComSucesso();
      },
      error: (err: any) => {
        console.error(err);
        this.submitting = false;
        const msg = err.error?.message || 'Erro ao atualizar usuário.';
        this.toastService.show(msg, 'danger');
      }
    });
  }

  private finalizarComSucesso() {
    this.toastService.show('Usuário salvo com sucesso!', 'success');
    this.router.navigate(['/usuarios']);
  }
}
