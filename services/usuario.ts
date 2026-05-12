import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Usuario } from '../models/usuario.model';
import { UsuarioUpdateDTO } from '../dtos/UsuarioUpdateDTO';
import { RegisterDTO } from '../dtos/RegisterDTO';
import { UsuarioResponseDTO } from '../dtos/UsuarioResponseDTO';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/usuarios`;

  constructor() {}

  listAll(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.API_URL);
  }

  findAll(): Observable<Usuario[]> {
    return this.listAll();
  }

  getMe(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.API_URL}/me`);
  }

  search(termo: string): Observable<Usuario[]> {
    return this.listAll().pipe(
      map(usuarios => usuarios.filter(u =>
        u.nome.toLowerCase().includes(termo.toLowerCase()) ||
        u.email.toLowerCase().includes(termo.toLowerCase())
      ))
    );
  }

  uploadFoto(id: number, file: File): Observable<Usuario> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.patch<Usuario>(`${this.API_URL}/${id}/foto`, formData);
  }

  findById(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.API_URL}/${id}`);
  }

  save(dados: RegisterDTO, arquivo?: File): Observable<Usuario> {
    return this.http.post<Usuario>(this.API_URL, dados);
  }

  update(id: number, dados: UsuarioUpdateDTO, arquivo?: File): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.API_URL}/${id}`, dados);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }

  private toFormData(dados: any, arquivo?: File): FormData {
    const formData = new FormData();

    Object.keys(dados).forEach(key => {
      const value = dados[key];
      if (value !== null && value !== undefined) {
        formData.append(key, value.toString());
      }
    });

    if (arquivo) {
      formData.append('arquivo', arquivo);
    }

    return formData;
  }
}
