import { Component, ElementRef, EventEmitter, Output, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SigaaService, CsvImportResult } from '../../../core/services/sigaa';
import { ToastService } from '../../../core/services/toast.service';

declare var bootstrap: any;

@Component({
  selector: 'app-sigaa-sync-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sigaa-sync-modal.html',
  styleUrls: ['./sigaa-sync-modal.scss']
})
export class SigaaSyncModalComponent {

  @Output() syncFinished = new EventEmitter<void>();
  @ViewChild('modalRef') modalRef!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  selectedFile: File | null = null;
  tipoAluno: string = '';
  loading = false;
  result: CsvImportResult | null = null;

  private modalInstance: any;
  private toastService = inject(ToastService);
  private importandoToastId: number | null = null;

  constructor(private sigaaService: SigaaService) {}

  openModal() {
    this.selectedFile = null;
    this.tipoAluno = '';
    this.loading = false;
    this.result = null;

    if (this.modalRef) {
      this.modalInstance = new bootstrap.Modal(this.modalRef.nativeElement);
      this.modalInstance.show();
    }
  }

  fecharModal() {
    if (this.modalInstance) {
      this.modalInstance.hide();
    }
    const el = document.getElementById('modalSigaa');
    if (el) {
      const instance = bootstrap.Modal.getInstance(el);
      if (instance) instance.hide();
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      if (!file.name.toLowerCase().endsWith('.csv')) {
        this.toastService.show('Selecione um arquivo .csv válido.', 'danger');
        this.selectedFile = null;
        return;
      }
      this.selectedFile = file;
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      const file = event.dataTransfer.files[0];
      if (!file.name.toLowerCase().endsWith('.csv')) {
        this.toastService.show('Selecione um arquivo .csv válido.', 'danger');
        return;
      }
      this.selectedFile = file;
    }
  }

  removerArquivo() {
    this.selectedFile = null;
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  selecionarTipo(tipo: string) {
    this.tipoAluno = tipo;
  }

  confirmarImportacao() {
    if (!this.selectedFile || !this.tipoAluno) return;

    this.loading = true;
    this.result = null;

    // Fecha o modal e mostra toast persistente
    this.fecharModal();
    this.importandoToastId = this.toastService.showPersistent(
      'Importando alunos do CSV... Aguarde, você pode continuar navegando.',
      'info'
    );

    this.sigaaService.importarCsv(this.selectedFile, this.tipoAluno).subscribe({
      next: (res) => {
        this.loading = false;
        this.result = res;
        this.dismissImportandoToast();
        this.toastService.show(
          `Importação concluída: ${res.importados} novos, ${res.atualizados} atualizados` +
          (res.erros > 0 ? `, ${res.erros} erros` : ''),
          res.erros > 0 ? 'warning' : 'success',
          8000
        );
        this.syncFinished.emit();
      },
      error: (err) => {
        this.loading = false;
        this.dismissImportandoToast();
        console.error(err);
        const msg = err?.error?.message || err?.message || 'Erro ao importar o arquivo CSV.';
        this.toastService.show(msg, 'danger', 8000);
      }
    });
  }

  private dismissImportandoToast() {
    if (this.importandoToastId !== null) {
      this.toastService.delete(this.importandoToastId);
      this.importandoToastId = null;
    }
  }
}
