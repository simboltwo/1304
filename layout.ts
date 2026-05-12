import { Component, inject, AfterViewInit, ViewChild, OnDestroy, OnInit, ElementRef, HostListener } from '@angular/core';
import { RouterOutlet, RouterModule, Router, NavigationEnd } from '@angular/router';
import { CommonModule, NgIf } from '@angular/common';
import * as bootstrap from 'bootstrap';
import { filter } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { AuthService } from '../core/services/auth';
import { SystemNotificationService } from '../core/services/system-notification';
import { SigaaSyncModalComponent } from '../shared/components/sigaa-sync-modal/sigaa-sync-modal';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, NgIf, RouterOutlet, RouterModule, SigaaSyncModalComponent],
  templateUrl: './layout.html',
  styleUrls: ['./layout.scss']
})
export class LayoutComponent implements OnInit, AfterViewInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);
  private notificationService = inject(SystemNotificationService);

  @ViewChild(SigaaSyncModalComponent) sigaaModal!: SigaaSyncModalComponent;
  @ViewChild('profileDropdownContainer') profileDropdownContainer!: ElementRef;

  public showProfileMenu = false;
  private offcanvasInstance: bootstrap.Offcanvas | null = null;
  private offcanvasElement: HTMLElement | null = null;
  private dropdownInstances: bootstrap.Dropdown[] = [];
  public notifications$: Observable<string[]> = this.notificationService.notifications$;
  private closeOffcanvasTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private touchStartX = 0;
  private touchStartY = 0;
  private touchCurrentX = 0;
  private touchCurrentY = 0;
  private isSwiping = false;
  private isEdgeSwipe = false;

  readonly ROLE_NAAPI = 'CARGO_COORDENADOR_NAAPI';
  readonly ROLE_ADMIN = 'CARGO_ADMIN';
  readonly ROLE_TECNICO = 'CARGO_TECNICO';
  readonly ROLE_COORD_CURSO = 'CARGO_COORDENADOR_CURSO';
  readonly ROLE_PROFESSOR = 'CARGO_PROFESSOR';
  readonly ROLE_ESTAGIARIO = 'CARGO_ESTAGIARIO';

  constructor() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.closeOffcanvas();
      this.showProfileMenu = false;
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.showProfileMenu && this.profileDropdownContainer) {
      const clickedInside = this.profileDropdownContainer.nativeElement.contains(event.target);
      if (!clickedInside) {
        this.showProfileMenu = false;
      }
    }
  }

  toggleProfileMenu(event: Event) {
    event.stopPropagation();
    this.showProfileMenu = !this.showProfileMenu;
  }

  ngOnInit() { }

  ngAfterViewInit() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(el => new bootstrap.Tooltip(el));

    const menuElement = document.getElementById('naapiOffcanvasMenu');
    if (menuElement) {
      this.offcanvasElement = menuElement;
      this.offcanvasInstance = new bootstrap.Offcanvas(menuElement);

      menuElement.addEventListener('hidden.bs.offcanvas', () => {
        this.removeBackdropManually();
      });

      menuElement.addEventListener('touchstart', this.onTouchStart, { passive: true });
      menuElement.addEventListener('touchmove', this.onTouchMove, { passive: true });
      menuElement.addEventListener('touchend', this.onTouchEnd);
    }

    document.addEventListener('touchstart', this.onEdgeTouchStart, { passive: true });
    document.addEventListener('touchmove', this.onEdgeTouchMove, { passive: true });
    document.addEventListener('touchend', this.onEdgeTouchEnd);
  }

  ngOnDestroy() {
    if (this.closeOffcanvasTimeoutId) {
      clearTimeout(this.closeOffcanvasTimeoutId);
      this.closeOffcanvasTimeoutId = null;
    }
    this.dropdownInstances.forEach(d => d.dispose());
    if (this.offcanvasInstance) {
      this.offcanvasInstance.dispose();
    }
    if (this.offcanvasElement) {
      this.offcanvasElement.removeEventListener('touchstart', this.onTouchStart);
      this.offcanvasElement.removeEventListener('touchmove', this.onTouchMove);
      this.offcanvasElement.removeEventListener('touchend', this.onTouchEnd);
    }
    document.removeEventListener('touchstart', this.onEdgeTouchStart);
    document.removeEventListener('touchmove', this.onEdgeTouchMove);
    document.removeEventListener('touchend', this.onEdgeTouchEnd);
  }

  get usuarioLogado() {
    return this.authService.getUser();
  }

  get canViewDashboard() {
    return this.authService.hasAnyRole([
      this.ROLE_NAAPI,
      this.ROLE_TECNICO,
      this.ROLE_ESTAGIARIO,
      this.ROLE_COORD_CURSO,
      this.ROLE_PROFESSOR
    ]);
  }

  get canViewAlunos() {
    return true;
  }

  get canViewAtendimentos() {
    return this.authService.hasAnyRole([
      this.ROLE_NAAPI,
      this.ROLE_TECNICO,
      this.ROLE_ESTAGIARIO,
      this.ROLE_COORD_CURSO
    ]);
  }

  get canViewTurmas() {
    return true;
  }

  get canManageSystem() {
    return this.authService.hasAnyRole([
      this.ROLE_NAAPI,
      this.ROLE_ADMIN,
      this.ROLE_TECNICO,
      this.ROLE_ESTAGIARIO
    ]);
  }

  get canManageUsuarios() {
    return this.authService.hasRole('COORDENADOR_NAAPI');
  }

  get canManageTiposAtendimento() {
    return this.authService.hasAnyRole([
      this.ROLE_NAAPI,
      this.ROLE_ADMIN,
      this.ROLE_TECNICO
    ]);
  }

  get canSyncSigaa() {
    return this.authService.hasRole('COORDENADOR_NAAPI');
  }

  formatarCargo(cargo: string): string {
    if (!cargo) return '';
    const nomeLimpo = cargo.replace('CARGO_', '').replace(/_/g, ' ');
    return nomeLimpo.toLowerCase().replace(/(^\w{1})|(\s+\w{1})/g, letter => letter.toUpperCase());
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  closeOffcanvas(): void {
    if (this.offcanvasInstance) {
      this.offcanvasInstance.hide();
    } else {
      const menuElement = document.getElementById('naapiOffcanvasMenu');
      if (menuElement) {
        const bsOffcanvas = bootstrap.Offcanvas.getInstance(menuElement);
        if (bsOffcanvas) {
          bsOffcanvas.hide();
        }
      }
    }

    if (this.closeOffcanvasTimeoutId) {
      clearTimeout(this.closeOffcanvasTimeoutId);
    }
    this.closeOffcanvasTimeoutId = setTimeout(() => {
      this.removeBackdropManually();
      this.closeOffcanvasTimeoutId = null;
    }, 150);
  }

  private removeBackdropManually() {
    const backdrops = document.querySelectorAll('.offcanvas-backdrop');
    backdrops.forEach(backdrop => {
        backdrop.remove();
    });
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  }

  logoutAndCloseOffcanvas(): void {
    this.closeOffcanvas();
    this.logout();
  }

  openSigaaModal() {
    if (this.sigaaModal) {
      this.sigaaModal.openModal();
    }
  }

  private onTouchStart = (event: TouchEvent) => {
    if (window.innerWidth > 991.98) return;
    if (this.offcanvasElement) {
      this.offcanvasElement.classList.add('is-swiping');
    }
    const touch = event.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    this.touchCurrentX = touch.clientX;
    this.touchCurrentY = touch.clientY;
    this.isSwiping = true;
  };

  private onTouchMove = (event: TouchEvent) => {
    if (!this.isSwiping || window.innerWidth > 991.98) return;
    const touch = event.touches[0];
    this.touchCurrentX = touch.clientX;
    this.touchCurrentY = touch.clientY;
  };

  private onTouchEnd = () => {
    if (!this.isSwiping || window.innerWidth > 991.98) return;
    const deltaX = this.touchCurrentX - this.touchStartX;
    const deltaY = Math.abs(this.touchCurrentY - this.touchStartY);
    this.isSwiping = false;
    if (this.offcanvasElement) {
      this.offcanvasElement.classList.remove('is-swiping');
    }

    if (deltaX > 70 && deltaY < 60) {
      this.closeOffcanvas();
    }
  };

  private onEdgeTouchStart = (event: TouchEvent) => {
    if (window.innerWidth > 991.98) return;
    if (this.offcanvasElement?.classList.contains('show')) return;
    const touch = event.touches[0];
    this.isEdgeSwipe = true;
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
    this.touchCurrentX = touch.clientX;
    this.touchCurrentY = touch.clientY;
  };

  private onEdgeTouchMove = (event: TouchEvent) => {
    if (!this.isEdgeSwipe || window.innerWidth > 991.98) return;
    const touch = event.touches[0];
    this.touchCurrentX = touch.clientX;
    this.touchCurrentY = touch.clientY;
  };

  private onEdgeTouchEnd = () => {
    if (!this.isEdgeSwipe || window.innerWidth > 991.98) return;
    const deltaX = this.touchCurrentX - this.touchStartX;
    const deltaY = Math.abs(this.touchCurrentY - this.touchStartY);
    this.isEdgeSwipe = false;

    if (deltaX < -70 && deltaY < 60) {
      this.offcanvasInstance?.show();
    }
  };
}
