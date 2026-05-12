import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Curso } from '../models/curso.model';

@Injectable({
  providedIn: 'root'
})
export class CursoService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/cursos`;

  findAll(): Observable<Curso[]> {
    return this.http.get<Curso[]>(this.API_URL);
  }

  findById(id: number): Observable<Curso> {
    return this.http.get<Curso>(`${this.API_URL}/${id}`);
  }

  create(curso: Curso): Observable<Curso> {
    return this.http.post<Curso>(this.API_URL, curso);
  }

  insert(curso: Curso): Observable<Curso> {
      return this.http.post<Curso>(this.API_URL, curso);
    }

  update(id: number, curso: Curso): Observable<Curso> {
    return this.http.put<Curso>(`${this.API_URL}/${id}`, curso);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }
}
