import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { LoginResponseDTO } from '../dtos/LoginResponseDTO';
import { AuthenticationDTO } from '../dtos/AuthenticationDTO';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private currentUserSubject = new BehaviorSubject<any | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private sessionExpiredNotified = false;
  private storage: Storage = sessionStorage;

  private userKey = 'naapi_user';

  constructor() {
    this.loadUserFromStorage();
  }

  login(credentials: AuthenticationDTO, rememberMe: boolean = false): Observable<LoginResponseDTO> {
    this.storage = rememberMe ? localStorage : sessionStorage;
    return this.http.post<LoginResponseDTO>('/api/auth/login', credentials).pipe(
      tap(response => {
        this.processAndSaveSession(response.token);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.userKey);
    sessionStorage.removeItem(this.userKey);
    this.currentUserSubject.next(null);
    this.sessionExpiredNotified = false;
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    const token = this.currentUserSubject.value?.token || null;
    if (!token) return null;
    if (this.isTokenExpired(token)) {
      this.logout();
      return null;
    }
    return token;
  }

  getUser(): any {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    if (this.isTokenExpired(token)) {
      this.logout();
      return false;
    }
    return true;
  }

  private isTokenExpired(token: string): boolean {
    try {
      const decoded: any = jwtDecode(token);
      if (!decoded?.exp) return false;
      const now = Math.floor(Date.now() / 1000);
      return decoded.exp <= now;
    } catch {
      return true;
    }
  }

  hasRole(roleRequired: string): boolean {
    const user = this.getUser();

    if (user?.email === 'admin@naapi.com') return true;

    if (!user || !user.roles) return false;

    const roleReq = roleRequired.toUpperCase();

    if (Array.isArray(user.roles)) {
      return user.roles.some((r: string) => {
        const rUpper = r.toUpperCase();
        return rUpper === roleReq ||
              rUpper === `CARGO_${roleReq}` ||
              rUpper === `ROLE_${roleReq}`;
      });
    }

    return user.roles === roleReq;
  }

  hasAnyRole(roles: string[]): boolean {
    return roles.some(role => this.hasRole(role));
  }

  private processAndSaveSession(token: string): void {
    try {
      this.sessionExpiredNotified = false;
      const decoded: any = jwtDecode(token);
      let roles: string[] = [];

      if (decoded.cargo) {
        roles = [decoded.cargo];
      }
      else if (decoded.role) {
        roles = Array.isArray(decoded.role) ? decoded.role : [decoded.role];
      }
      else if (decoded.roles) {
        roles = decoded.roles;
      }

      if (decoded.sub === 'admin@naapi.com' || decoded.email === 'admin@naapi.com') {
        if (!roles.includes('CARGO_COORDENADOR_NAAPI')) {
          roles.push('CARGO_COORDENADOR_NAAPI');
        }
      }

      const user = {
        id: decoded.id,
        token: token,
        email: decoded.sub,
        nome: decoded.nome || decoded.sub || 'Usuário',
        roles: roles,
        cursoCoordenado: decoded.cursoCoordenado || null
      };

      localStorage.removeItem(this.userKey);
      sessionStorage.removeItem(this.userKey);
      this.storage.setItem(this.userKey, JSON.stringify(user));
      this.currentUserSubject.next(user);

    } catch (error) {
      console.error('Erro ao processar token:', error);
    }
  }

  markSessionExpiredNotified(): boolean {
    if (this.sessionExpiredNotified) return false;
    this.sessionExpiredNotified = true;
    return true;
  }

  private loadUserFromStorage(): void {
    const sessionUser = sessionStorage.getItem(this.userKey);
    const localUser = localStorage.getItem(this.userKey);
    const userJson = sessionUser || localUser;
    if (userJson) {
      try {
        const user = JSON.parse(userJson);
        if (!user?.token || this.isTokenExpired(user.token)) {
          this.logout();
          return;
        }
        this.storage = sessionUser ? sessionStorage : localStorage;
        this.currentUserSubject.next(user);
      } catch (e) {
        this.logout();
      }
    }
  }
}
