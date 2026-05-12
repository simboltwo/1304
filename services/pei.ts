import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pei } from '../models/pei.model';

@Injectable({
  providedIn: 'root'
})
export class PeiService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/peis`;

  listarPorAluno(alunoId: number): Observable<Pei[]> {
    return this.http.get<Pei[]>(`${this.apiUrl}/aluno/${alunoId}`);
  }

  buscarPorId(id: number): Observable<Pei> {
    return this.http.get<Pei>(`${this.apiUrl}/${id}`);
  }

  salvar(alunoId: number, dados: any, arquivo?: File): Observable<Pei> {
    const formData = new FormData();
    formData.append('alunoId', alunoId.toString());

    if (dados.habilidades) formData.append('habilidades', dados.habilidades);
    if (dados.dificuldades) formData.append('dificuldades', dados.dificuldades);
    if (dados.objetivosCurtoPrazo) formData.append('objetivosCurto', dados.objetivosCurtoPrazo);
    if (dados.objetivosLongoPrazo) formData.append('objetivosLongo', dados.objetivosLongoPrazo);
    if (dados.metodologias) formData.append('metodologias', dados.metodologias);
    if (dados.recursos) formData.append('recursos', dados.recursos);
    if (dados.avaliacao) formData.append('avaliacao', dados.avaliacao);

    formData.append('status', dados.status || 'EM_ANDAMENTO');

    if (arquivo) {
      formData.append('arquivo', arquivo);
    }

    return this.http.post<Pei>(this.apiUrl, formData);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  downloadArquivo(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/download`, { responseType: 'blob' });
  }

  generatePdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, { responseType: 'blob' });
  }
}
