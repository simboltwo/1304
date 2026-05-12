import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Diagnostico } from '../models/diagnostico.model';

@Injectable({
  providedIn: 'root'
})
export class DiagnosticoService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/diagnosticos`;

  findAll(): Observable<Diagnostico[]> {
    return this.http.get<Diagnostico[]>(this.API_URL);
  }

  findById(id: number): Observable<Diagnostico> {
    return this.http.get<Diagnostico>(`${this.API_URL}/${id}`);
  }

  insert(diagnostico: Diagnostico): Observable<Diagnostico> {
    return this.http.post<Diagnostico>(this.API_URL, diagnostico);
  }

  update(id: number, diagnostico: Diagnostico): Observable<Diagnostico> {
    return this.http.put<Diagnostico>(`${this.API_URL}/${id}`, diagnostico);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }
}
