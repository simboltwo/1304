import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TurmaDTO } from '../dtos/TurmaDto';
import { AlunoDTO } from '../dtos/AlunoDTO';

export type MatriculaStatus = 'MATRICULADO' | 'TRANCADO' | 'APROVADO' | 'REPROVADO';

export interface TurmaMatriculaDTO {
  alunoId: number;
  nomeAluno: string;
  matricula?: string;
  status: MatriculaStatus;
  emDependencia: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TurmaService {
  private http = inject(HttpClient);
  private API_URL = `${environment.apiUrl}/turmas`;

  findAll(): Observable<TurmaDTO[]> {
    return this.http.get<TurmaDTO[]>(this.API_URL);
  }

  findById(id: number): Observable<TurmaDTO> {
    return this.http.get<TurmaDTO>(`${this.API_URL}/${id}`);
  }

  save(record: Partial<TurmaDTO>): Observable<TurmaDTO> {
    if (record.id) {
      return this.update(record.id, record);
    }
    return this.create(record);
  }

  create(record: Partial<TurmaDTO>): Observable<TurmaDTO> {
    return this.http.post<TurmaDTO>(this.API_URL, record);
  }

  update(id: number, record: Partial<TurmaDTO>): Observable<TurmaDTO> {
    return this.http.put<TurmaDTO>(`${this.API_URL}/${id}`, record);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }

  findByCurso(cursoId: number): Observable<TurmaDTO[]> {
    return this.http.get<TurmaDTO[]>(`${environment.apiUrl}/turmas/curso/${cursoId}`);
  }

  getMatriculas(turmaId: number): Observable<TurmaMatriculaDTO[]> {
    return this.http.get<TurmaMatriculaDTO[]>(`${this.API_URL}/${turmaId}/matriculas`);
  }

  addAluno(turmaId: number, alunoId: number, status: MatriculaStatus, emDependencia: boolean = false): Observable<TurmaMatriculaDTO> {
    return this.http.post<TurmaMatriculaDTO>(`${this.API_URL}/${turmaId}/alunos`, { alunoId, status, emDependencia });
  }

  updateAlunoStatus(turmaId: number, alunoId: number, status: MatriculaStatus, emDependencia?: boolean): Observable<TurmaMatriculaDTO> {
    return this.http.put<TurmaMatriculaDTO>(`${this.API_URL}/${turmaId}/alunos/${alunoId}/status`, { status, emDependencia });
  }
}
