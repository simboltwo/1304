import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Laudo {
  id: number;
  nomeArquivo: string;
  titulo: string;
  descricao: string;
  dataEmissao: string;
  ativo?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class LaudoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/laudos`;

  upload(arquivo: File, dados: any): Observable<any> {
    const formData = new FormData();

    formData.append('arquivo', arquivo);
    formData.append('alunoId', dados.alunoId);
    formData.append('titulo', dados.titulo);

    const descricaoParaEnviar = dados.observacoes || dados.descricao || '';
    formData.append('descricao', descricaoParaEnviar);

    if (dados.dataApresentacao) {
        formData.append('dataEmissao', dados.dataApresentacao);
    } else if (dados.dataEmissao) {
        formData.append('dataEmissao', dados.dataEmissao);
    }

    return this.http.post(this.apiUrl, formData);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  download(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/download`, { responseType: 'blob' });
  }
}
