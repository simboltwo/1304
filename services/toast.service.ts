import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export type ToastType = 'success' | 'danger' | 'warning' | 'info';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private toastId = 0;
  private toastSubject = new BehaviorSubject<Toast[]>([]);
  public toasts$: Observable<Toast[]> = this.toastSubject.asObservable();
  private timeoutHandles = new Map<number, ReturnType<typeof setTimeout>>();

  show(message: string, type: ToastType = 'info', duration: number = 5000): void {
    const id = this.toastId++;
    const newToast: Toast = { id, message, type, duration };
    this.toastSubject.next([...this.toastSubject.getValue(), newToast]);
    if (duration > 0) {
      const handle = setTimeout(() => this.delete(id), duration);
      this.timeoutHandles.set(id, handle);
    }
  }

  showPersistent(message: string, type: ToastType = 'info'): number {
    const id = this.toastId++;
    const newToast: Toast = { id, message, type, duration: 0 };
    this.toastSubject.next([...this.toastSubject.getValue(), newToast]);
    return id;
  }

  delete(id: number): void {
    const handle = this.timeoutHandles.get(id);
    if (handle) {
      clearTimeout(handle);
      this.timeoutHandles.delete(id);
    }
    this.toastSubject.next(this.toastSubject.getValue().filter(t => t.id !== id));
  }
}
