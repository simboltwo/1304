import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Aluno } from '../models/aluno.model';
import { AlunoDTO } from '../dtos/AlunoDTO';
import { FichaAcompanhamento, FichaAcompanhamentoRequest } from '../models/ficha-acompanhamento.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AlunoService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/alunos`;

  findAll() {
    return this.http.get<AlunoDTO[]>(`${this.API_URL}/naapi`);
  }

  findAllPaginado(page: number, size: number) {
    return this.http.get<any>(`${this.API_URL}?page=${page}&size=${size}`);
  }

  findById(id: number): Observable<Aluno> {
    return this.http.get<Aluno>(`${this.API_URL}/${id}`);
  }

  create(record: Partial<Aluno>): Observable<Aluno> {
    return this.http.post<Aluno>(this.API_URL, record);
  }

  update(id: number, record: Partial<Aluno>): Observable<Aluno> {
    return this.http.put<Aluno>(`${this.API_URL}/${id}`, record);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }

  addDiagnostico(alunoId: number, diagnosticoId: number): Observable<void> {
    return this.http.post<void>(`${this.API_URL}/${alunoId}/diagnosticos`, diagnosticoId);
  }

  removeDiagnostico(alunoId: number, diagnosticoId: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${alunoId}/diagnosticos/${diagnosticoId}`);
  }

  search(termo: string): Observable<AlunoDTO[]> {
    return this.findAll().pipe(
      map(alunos => alunos.filter(a =>
        (a.nome && a.nome.toLowerCase().includes(termo.toLowerCase())) ||
        (a.matricula && a.matricula.includes(termo)) ||
        (a.cpf && a.cpf.includes(termo))
      ))
    );
  }

  uploadFoto(id: number, file: File): Observable<AlunoDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.patch<AlunoDTO>(`${this.API_URL}/${id}/foto`, formData);
  }

  getFichaAcompanhamento(alunoId: number): Observable<FichaAcompanhamento | null> {
    return this.http.get<FichaAcompanhamento | null>(`${this.API_URL}/${alunoId}/ficha-acompanhamento`);
  }

  getHistoricoFichaAcompanhamento(alunoId: number): Observable<FichaAcompanhamento[]> {
    return this.http.get<FichaAcompanhamento[]>(`${this.API_URL}/${alunoId}/ficha-acompanhamento/historico`);
  }

  salvarFichaAcompanhamento(alunoId: number, payload: FichaAcompanhamentoRequest): Observable<FichaAcompanhamento> {
    return this.http.post<FichaAcompanhamento>(`${this.API_URL}/${alunoId}/ficha-acompanhamento`, payload);
  }

  downloadFichaAcompanhamentoPdf(alunoId: number, fichaId?: number): Observable<Blob> {
    const url = fichaId
      ? `${this.API_URL}/${alunoId}/ficha-acompanhamento/pdf?fichaId=${fichaId}`
      : `${this.API_URL}/${alunoId}/ficha-acompanhamento/pdf`;
    return this.http.get(url, { responseType: 'blob' });
  }
}
