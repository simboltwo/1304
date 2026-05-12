import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DashboardStats {
  atendimentosHoje: number;
  alunosEmAcompanhamento: number;
  atendimentosRealizados: number;
  atendimentosPendentes: number;
}

export interface GraficoDados {
  nome: string;
  valor: number;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  getStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.apiUrl}/stats`);
  }

  getGraficoDiagnosticos(): Observable<GraficoDados[]> {
    return this.http.get<GraficoDados[]>(`${this.apiUrl}/graficos/diagnosticos`);
  }

  getGraficoCursosEmAcompanhamento(): Observable<GraficoDados[]> {
    return this.http.get<GraficoDados[]>(`${this.apiUrl}/graficos/cursos-acompanhamento`);
  }
}
