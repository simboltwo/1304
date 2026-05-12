import { Component, inject, NgZone, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class LoginComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastService = inject(ToastService);
  private ngZone = inject(NgZone);

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
    rememberMe: [false]
  });

  isLoading = false;
  submitted = false;
  mouseX = 0;
  mouseY = 0;
  particles = Array.from({ length: 80 }, (_, i) => i + 1);
  private mouseMoveListener?: (e: MouseEvent) => void;

  ngOnInit() {
    this.setupMouseEffect();
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  ngOnDestroy() {
    if (this.mouseMoveListener) {
      window.removeEventListener('mousemove', this.mouseMoveListener);
    }
  }

  setupMouseEffect() {
    this.ngZone.runOutsideAngular(() => {
      this.mouseMoveListener = (e: MouseEvent) => {
        const x = (e.clientX - window.innerWidth / 2);
        const y = (e.clientY - window.innerHeight / 2);
        requestAnimationFrame(() => {
          document.documentElement.style.setProperty('--m-x', `${x}px`);
          document.documentElement.style.setProperty('--m-y', `${y}px`);
        });
      };
      window.addEventListener('mousemove', this.mouseMoveListener);
    });
  }

  get f() { return this.loginForm.controls; }

  onSubmit() {
    this.submitted = true;

    if (this.loginForm.invalid) {
      this.toastService.show('Verifique os campos destacados.', 'warning');
      return;
    }

    this.isLoading = true;
    const { email, senha, rememberMe } = this.loginForm.value;
    this.authService.login({ email, senha }, rememberMe).subscribe({
      next: () => {
        this.router.navigate(['/inicio']);
      },
      error: (err: any) => {
        this.isLoading = false;
        console.error('Detalhes do erro:', err);
        if (err.status === 401 || err.status === 403) {
          this.toastService.show('Credenciais incorretas.', 'danger');
        } else if (err.status === 0) {
          this.toastService.show('Não foi possível conectar ao servidor.', 'danger');
        } else {
          this.toastService.show('Ocorreu um erro inesperado. Tente novamente.', 'danger');
        }
      }
    });
  }
}
