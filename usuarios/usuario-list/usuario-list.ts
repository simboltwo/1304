import { Component, OnInit, OnDestroy, inject, HostListener, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { UsuarioService } from '../../../core/services/usuario';
import { Usuario } from '../../../core/models/usuario.model';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-usuario-list',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './usuario-list.html',
  styleUrls: ['./usuario-list.scss']
})
export class UsuarioListComponent implements OnInit, OnDestroy {
  private usuarioService = inject(UsuarioService);
  private toastService = inject(ToastService);
  private authService = inject(AuthService);

  @ViewChild('dropdownRef') dropdownRef!: ElementRef;

  allUsuarios: Usuario[] = [];
  filteredUsuarios: Usuario[] = [];
  visibleUsuarios: Usuario[] = [];
  userToDelete: Usuario | null = null;

  cargosDisponiveis = [
    'CARGO_COORDENADOR_NAAPI',
    'CARGO_COORDENADOR_CURSO',
    'CARGO_TECNICO',
    'CARGO_PROFESSOR',
    'CARGO_ESTAGIARIO'
  ];

  selectedCargos: Set<string> = new Set();
  selectedStatus: string = 'TODOS';

  itemsPerPage = 12;
  currentLimit = 12;
  isLoadingMore = false;
  private loadMoreTimeoutId: ReturnType<typeof setTimeout> | null = null;
  dropdownOpen = false;

  mouseX = 0;
  mouseY = 0;

  searchControl = new FormControl('');

  ngOnInit() {
    this.carregarUsuarios();
    this.setupSearch();
  }

  ngOnDestroy() {
    if (this.loadMoreTimeoutId) {
      clearTimeout(this.loadMoreTimeoutId);
      this.loadMoreTimeoutId = null;
    }
  }

  get canEditUsers() {
    return this.authService.hasRole('CARGO_COORDENADOR_NAAPI');
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  @HostListener('document:click', ['$event'])
  clickout(event: Event) {
    if (this.dropdownOpen && this.dropdownRef && !this.dropdownRef.nativeElement.contains(event.target)) {
      this.dropdownOpen = false;
    }
  }

  carregarUsuarios() {
    this.usuarioService.findAll().subscribe({
      next: (dados) => {
        const currentUser = this.authService.getUser();
        this.allUsuarios = dados
          .filter(user => user.email !== currentUser?.email)
          .sort((a, b) => a.nome.localeCompare(b.nome));

        this.applyFilters();
      },
      error: (err) => {
        console.error('Erro ao carregar usuários', err);
        this.toastService.show('Erro ao carregar a lista de usuários.', 'danger');
      }
    });
  }

  setupSearch() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => this.applyFilters());
  }

  applyFilters() {
    const term = (this.searchControl.value || '').toLowerCase().trim();
    const currentUser = this.authService.getUser();

    this.filteredUsuarios = this.allUsuarios.filter(user => {
      if (user.email === currentUser?.email) return false;

      const matchesSearch = user.nome.toLowerCase().includes(term) ||
                            user.email.toLowerCase().includes(term);

      const matchesCargo = this.selectedCargos.size === 0 ||
                          (user.cargo && this.selectedCargos.has(user.cargo));

      let matchesStatus = true;
      if (this.selectedStatus === 'ATIVO') matchesStatus = user.ativo === true;
      if (this.selectedStatus === 'INATIVO') matchesStatus = user.ativo === false;

      return matchesSearch && matchesCargo && matchesStatus;
    });

    this.currentLimit = this.itemsPerPage;
    this.updateView();
  }

  updateView() {
    this.visibleUsuarios = this.filteredUsuarios.slice(0, this.currentLimit);
  }

  loadMore() {
    if (this.isLoadingMore) return;
    this.isLoadingMore = true;
    this.loadMoreTimeoutId = setTimeout(() => {
      this.currentLimit += this.itemsPerPage;
      this.updateView();
      this.isLoadingMore = false;
      this.loadMoreTimeoutId = null;
    }, 500);
  }

  toggleDropdown() { this.dropdownOpen = !this.dropdownOpen; }

  toggleFilterCargo(cargo: string) {
    if (this.selectedCargos.has(cargo)) this.selectedCargos.delete(cargo);
    else this.selectedCargos.add(cargo);
    this.applyFilters();
  }

  toggleAllCargos() {
    this.selectedCargos.clear();
    this.applyFilters();
  }

  setFilterStatus(status: string) {
    this.selectedStatus = status;
    this.applyFilters();
  }

  clearFilters() {
    this.searchControl.setValue('');
    this.selectedCargos.clear();
    this.selectedStatus = 'TODOS';
    this.applyFilters();
  }

  hasActiveFilters(): boolean {
    return !!this.searchControl.value || this.selectedCargos.size > 0 || this.selectedStatus !== 'TODOS';
  }

  getInitials(nome: string): string {
    if (!nome) return '??';
    const parts = nome.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  getRoleClass(cargo: string): string {
    if (!cargo) return 'role-default';
    if (cargo.includes('NAAPI') || cargo.includes('ADMIN')) return 'role-naapi';
    if (cargo.includes('COORDENADOR')) return 'role-admin';
    if (cargo.includes('PROFESSOR')) return 'role-professor';
    if (cargo.includes('TECNICO')) return 'role-tecnico';
    return 'role-default';
  }

  getRoleIcon(cargo: string): string {
    if (!cargo) return 'bi bi-person-badge';
    if (cargo.includes('NAAPI') || cargo.includes('ADMIN')) return 'bi bi-shield-lock-fill';
    if (cargo.includes('PROFESSOR')) return 'bi bi-mortarboard-fill';
    if (cargo.includes('TECNICO')) return 'bi bi-tools';
    if (cargo.includes('COORDENADOR')) return 'bi bi-kanban';
    if (cargo.includes('ESTAGIARIO')) return 'bi bi-backpack';
    return 'bi bi-person-badge';
  }

  formatarCargo(cargo: string): string {
    if (!cargo) return 'Colaborador';
    const mapa: any = {
      'CARGO_COORDENADOR_NAAPI': 'Administrador (NAAPI)',
      'CARGO_COORDENADOR_CURSO': 'Coordenador de Curso',
      'CARGO_TECNICO': 'Técnico Administrativo',
      'CARGO_PROFESSOR': 'Professor',
      'CARGO_ESTAGIARIO': 'Estagiário',
      'ADMIN': 'Administrador',
      'NAAPI': 'Administrador (NAAPI)'
    };
    return mapa[cargo] || 'Colaborador';
  }

  confirmDelete(user: Usuario, event: Event) {
    event.stopPropagation();
    if(!this.canEditUsers) return;
    this.userToDelete = user;
  }

  cancelDelete() {
    this.userToDelete = null;
  }

  confirmDeleteAction() {
    if (!this.userToDelete || !this.canEditUsers) return;
    const user = this.userToDelete;

    this.usuarioService.delete(user.id).subscribe({
      next: () => {
        this.toastService.show('Acesso do usuário desativado com sucesso!', 'success');
        this.carregarUsuarios();
        this.userToDelete = null;
      },
      error: (err) => {
        console.error('Erro ao desativar usuário', err);
        let msg = 'Erro ao tentar desativar o usuário.';
        if (err.error && err.error.message) {
            msg = err.error.message;
        }
        this.toastService.show(msg, 'danger');
        this.userToDelete = null;
      }
    });
  }
}
