import { Component, OnInit, OnDestroy, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { UsuarioService } from '../../core/services/usuario';
import { Usuario } from '../../core/models/usuario.model';
import { ToastService } from '../../core/services/toast.service';
import { ImageCropperComponent, ImageCroppedEvent } from 'ngx-image-cropper';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ImageCropperComponent],
  templateUrl: './perfil.html',
  styleUrls: ['./perfil.scss']
})
export class PerfilComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private toastService = inject(ToastService);
  private sanitizer = inject(DomSanitizer);

  perfilForm!: FormGroup;
  usuario?: Usuario;
  loading = true;
  submitting = false;
  showPassword = false;
  mouseX = 0;
  mouseY = 0;
  imageChangedEvent: any = '';
  croppedImage: SafeUrl = '';
  blobImage: Blob | null = null;
  showCropper = false;
  private croppedObjectUrl: string | null = null;

  ngOnInit() {
    this.initForm();
    this.carregarMeuPerfil();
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
    this.perfilForm = this.fb.group({
      nome: ['', [Validators.required, Validators.minLength(3)]],
      matricula: [''],
      email: [{ value: '', disabled: true }],
      cargo: [{ value: '', disabled: true }],
      telefone: [''],
      senha: [''],
      confirmarSenha: [''],
    }, { validators: this.passwordMatchValidator });
  }

  private passwordMatchValidator(control: AbstractControl) {
    const senha = control.get('senha')?.value;
    const confirmar = control.get('confirmarSenha')?.value;
    if (!senha && !confirmar) return null;
    return senha === confirmar ? null : { mismatch: true };
  }

  private carregarMeuPerfil() {
    this.loading = true;
    this.usuarioService.getMe().subscribe({
      next: (user) => {
        this.usuario = user;
        this.perfilForm.patchValue({
          nome: user.nome,
          email: user.email,
          matricula: user.matricula,
          cargo: this.formatarCargo(user.cargo),
          telefone: user.telefone
        });
        this.loading = false;
      },
      error: (err) => {
        console.error('Erro ao carregar perfil', err);
        this.loading = false;
      }
    });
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
    if (!this.blobImage || !this.usuario) return;
    const file = new File([this.blobImage], "perfil_ajustado.png", { type: "image/png" });
    this.usuarioService.uploadFoto(this.usuario.id, file).subscribe({
      next: (usuarioAtualizado) => {
        this.toastService.show('Foto atualizada com sucesso!', 'success');
        const timestamp = new Date().getTime();
        this.usuario = { ...this.usuario!, fotoUrl: `${usuarioAtualizado.fotoUrl}?t=${timestamp}` };
        this.cancelCropper();
      },
      error: (err) => {
        console.error('Erro ao enviar foto:', err);
        this.toastService.show('Erro ao atualizar a foto.', 'danger');
      }
    });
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
    const user = this.usuario;
    if (this.perfilForm.invalid || !user) {
      this.perfilForm.markAllAsTouched();
      return;
    }

    this.submitting = true;

    const dadosParaAtualizar: any = {
      nome: this.perfilForm.get('nome')?.value,
      matricula: this.perfilForm.get('matricula')?.value,
      telefone: this.perfilForm.get('telefone')?.value
    };

    const novaSenha = this.perfilForm.get('senha')?.value;

    if (novaSenha) {
      dadosParaAtualizar.senha = novaSenha;
    }

    this.usuarioService.update(user.id, dadosParaAtualizar).subscribe({
      next: (usuarioAtualizado) => {
        this.toastService.show('Perfil atualizado com sucesso!', 'success');
        this.submitting = false;
        this.perfilForm.patchValue({ senha: '', confirmarSenha: '' });
        this.perfilForm.markAsPristine();
        this.usuario = {
            ...this.usuario,
            ...dadosParaAtualizar,
            fotoUrl: this.usuario?.fotoUrl
        };
      },
      error: (err) => {
        console.error(err);
        if (err.status === 403) {
            this.toastService.show('Permissão negada. Você não pode alterar estes dados.', 'danger');
        } else if (err.error?.message) {
            this.toastService.show(err.error.message, 'danger');
        } else {
            this.toastService.show('Erro ao atualizar perfil.', 'danger');
        }
        this.submitting = false;
      }
    });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  formatarCargo(cargo: string): string {
    if (!cargo) return 'Colaborador';
    const normalized = cargo.replace('CARGO_', '').replace('ROLE_', '');
    const map: Record<string, string> = {
      'COORDENADOR_NAAPI': 'Coordenação NAAPI',
      'COORDENADOR_CURSO': 'Coordenação de Curso',
      'TECNICO': 'Técnico Administrativo',
      'PROFESSOR': 'Professor',
      'ESTAGIARIO': 'Estagiário',
      'ADMIN': 'Administrador'
    };
    return map[normalized] || normalized.replace(/_/g, ' ');
  }

  getInitials(nome: string): string {
    if (!nome) return '';
    const parts = nome.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.perfilForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  resetForm() {
    if (this.usuario) {
      this.perfilForm.patchValue({
        nome: this.usuario.nome,
        matricula: this.usuario.matricula,
        telefone: this.usuario.telefone,
        email: this.usuario.email,
        cargo: this.formatarCargo(this.usuario.cargo)
      });
    }
  }

  goBack() {
    window.history.back();
  }
}
