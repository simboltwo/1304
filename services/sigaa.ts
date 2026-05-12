import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CsvImportResult {
  importados: number;
  atualizados: number;
  erros: number;
  detalhesErros?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class SigaaService {
  private apiUrl = '/api';

  constructor(private http: HttpClient) {}

  importarCsv(file: File, tipoAluno: string): Observable<CsvImportResult> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('tipoAluno', tipoAluno);
    return this.http.post<CsvImportResult>(`${this.apiUrl}/alunos/import-csv`, formData);
  }
}
