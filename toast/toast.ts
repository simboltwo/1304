import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { Toast, ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast.html',
  styleUrls: ['./toast.scss']
})
export class ToastComponent {
  private toastService = inject(ToastService);
  toasts$: Observable<Toast[]> = this.toastService.toasts$;

  removeToast(id: number): void {
    this.toastService.delete(id);
  }

  getTitle(type: string): string {
    switch(type) {
      case 'success': return 'Sucesso';
      case 'danger': return 'Erro';
      case 'warning': return 'Atenção';
      default: return 'Informação';
    }
  }
}
