import { Component, inject, OnInit, HostListener } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-gestao',
  standalone: true,
  imports: [CommonModule, NgIf, RouterModule],
  templateUrl: './gestao.html',
  styleUrls: ['./gestao.scss']
})
export class GestaoComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);

  mouseX = 0;
  mouseY = 0;

  ngOnInit() { }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    this.mouseX = e.clientX - window.innerWidth / 2;
    this.mouseY = e.clientY - window.innerHeight / 2;
  }

  get canManageUsuarios() {
    return this.authService.hasRole('CARGO_COORDENADOR_NAAPI');
  }

  get canManageSystem() {
    return this.authService.hasAnyRole([
      'CARGO_COORDENADOR_NAAPI',
      'CARGO_TECNICO',
      'CARGO_ESTAGIARIO'
    ]);
  }

  navegar(rota: string) {
    if (rota === 'usuarios' && !this.canManageUsuarios) return;
    if (rota !== 'usuarios' && !this.canManageSystem) return;

    const rotasAtivas = ['usuarios', 'diagnosticos', 'tipos-atendimento', 'cursos'];
    if (rotasAtivas.includes(rota)) {
      this.router.navigate([`/${rota}`]);
    }
  }
}
