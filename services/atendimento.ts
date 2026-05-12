import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Atendimento } from '../models/atendimento.model';

@Injectable({
  providedIn: 'root'
})
export class AtendimentoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/atendimentos`;

  findAll(): Observable<Atendimento[]> {
    return this.http.get<Atendimento[]>(this.apiUrl);
  }

  findById(id: number): Observable<Atendimento> {
    return this.http.get<Atendimento>(`${this.apiUrl}/${id}`);
  }

  getByAluno(alunoId: number): Observable<Atendimento[]> {
    return this.http.get<Atendimento[]>(`${this.apiUrl}/aluno/${alunoId}`).pipe(
      catchError(error => {
        console.warn('Rota específica /aluno/:id falhou, usando filtro manual (findAll).', error);
        return this.findAll().pipe(
          map(lista => lista.filter(at => {
            const a: any = at;
            return a.alunoId === alunoId || (a.aluno && a.aluno.id === alunoId);
          }))
        );
      })
    );
  }

  save(dados: any, arquivo?: File, id?: number): Observable<Atendimento> {
    if (!arquivo) {
      if (id) {
        return this.http.put<Atendimento>(`${this.apiUrl}/${id}`, dados);
      }
      return this.http.post<Atendimento>(this.apiUrl, dados);
    }

    const formData = new FormData();

    Object.keys(dados).forEach(key => {
      if (dados[key] !== null && dados[key] !== undefined && key !== 'responsaveisIds') {
        formData.append(key, String(dados[key]));
      }
    });

    if (dados.responsaveisIds && Array.isArray(dados.responsaveisIds)) {
      dados.responsaveisIds.forEach((respId: number) => {
        formData.append('responsaveisIds', respId.toString());
      });
    }

    formData.append('arquivo', arquivo);

    if (id) {
      return this.http.put<Atendimento>(`${this.apiUrl}/${id}`, formData);
    }
    return this.http.post<Atendimento>(this.apiUrl, formData);
  }

  downloadArquivo(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/download`, { responseType: 'blob' });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  cancelar(id: number): Observable<Atendimento> {
    return this.http.patch<Atendimento>(`${this.apiUrl}/${id}/status`, { status: 'CANCELADO' })
      .pipe(
        catchError(() => {
          return this.http.get<Atendimento>(`${this.apiUrl}/${id}`).pipe(
            switchMap((entity: any) => {
              const cleanData: any = {
                status: 'CANCELADO',
                alunoId: entity.aluno?.id || entity.alunoId,
                tipoAtendimentoId: entity.tipoAtendimento?.id || entity.tipoAtendimentoId,
                data: entity.data || (entity.dataHora ? entity.dataHora.split('T')[0] : null),
                horario: entity.horario || (entity.dataHora ? entity.dataHora.split('T')[1]?.substring(0, 5) : null),
                observacoes: entity.observacoes,
                descricao: entity.descricao,
                privado: entity.privado,
                responsaveisIds: entity.responsaveis?.map((r: any) => r.id) || []
              };

              return this.save(cleanData, undefined, id);
            })
          );
        })
      );
  }
}
