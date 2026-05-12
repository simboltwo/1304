import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TipoAtendimento } from '../models/tipo-atendimento';

@Injectable({
  providedIn: 'root'
})
export class TipoAtendimentoService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/tipos-atendimento`;

  findAll(): Observable<TipoAtendimento[]> {
    return this.http.get<TipoAtendimento[]>(this.API_URL);
  }

  findById(id: number): Observable<TipoAtendimento> {
    return this.http.get<TipoAtendimento>(`${this.API_URL}/${id}`);
  }

  insert(tipo: TipoAtendimento): Observable<TipoAtendimento> {
    return this.http.post<TipoAtendimento>(this.API_URL, tipo);
  }

  update(id: number, tipo: TipoAtendimento): Observable<TipoAtendimento> {
    return this.http.put<TipoAtendimento>(`${this.API_URL}/${id}`, tipo);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }
}
