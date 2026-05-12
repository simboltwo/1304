import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AtendimentoService } from '../../../core/services/atendimento';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';

@Component({
  selector: 'app-atendimento-detalhe',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './atendimento-detalhe.html',
  styleUrls: ['./atendimento-detalhe.scss']
})
export class AtendimentoDetalheComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);
  private atendimentoService = inject(AtendimentoService);
  private toastService = inject(ToastService);
  private authService = inject(AuthService);

  atendimento: any | null = null;
  dataAtual: Date = new Date();
  censurarDados = false;
  loading = true;
  processing = false;
  showDeleteModal = false;
  mouseX = 0;
  mouseY = 0;

  imprimir() {
    window.print();
  }

  ngOnInit() {
    const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.loadAtendimento(id);
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  loadAtendimento(id: number) {
    this.loading = true;
    this.atendimentoService.findById(id).subscribe({
      next: (data) => {
        this.atendimento = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erro ao carregar', err);
        this.toastService.show('Erro ao carregar os detalhes do atendimento.', 'danger');
        this.loading = false;
        this.goBack();
      }
    });
  }

  goBack() {
    window.history.back();
  }

  downloadArquivo() {
    if (!this.atendimento) return;
    this.atendimentoService.downloadArquivo(this.atendimento.id).subscribe({
      next: (blob) => {
        const nomeArquivo = this.atendimento.nomeArquivo || this.atendimento.nomeArquivoOriginal || 'arquivo';
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nomeArquivo;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.toastService.show('Erro ao baixar o arquivo.', 'danger')
    });
  }

  onEdit() {
    if (this.atendimento) {
      this.router.navigate(['/atendimentos', this.getAtendimentoSlug(), 'editar']);
    }
  }

  onRealizar() {
    if (this.atendimento) {
      this.router.navigate(['/atendimentos', this.getAtendimentoSlug(), 'realizar']);
    }
  }

  onDelete() {
    if (!this.atendimento) return;
    this.showDeleteModal = true;
  }

  cancelDelete() {
    this.showDeleteModal = false;
  }

  confirmDelete() {
    if (!this.atendimento) return;
    this.processing = true;
    this.atendimentoService.delete(this.atendimento.id).subscribe({
      next: () => {
        this.toastService.show('Atendimento excluído com sucesso!', 'success');
        this.router.navigate(['/atendimentos']);
      },
      error: (err) => {
        console.error('Erro ao excluir:', err);
        this.toastService.show('Erro ao tentar excluir o atendimento.', 'danger');
        this.processing = false;
        this.showDeleteModal = false;
      }
    });
  }

  isAtrasado(): boolean {
    if (!this.atendimento || this.atendimento.status !== 'AGENDADO') return false;
    let dataAtendimento: Date;
    if (Array.isArray(this.atendimento.dataHora)) {
      const [ano, mes, dia, hora, min] = this.atendimento.dataHora;
      dataAtendimento = new Date(ano, mes - 1, dia, hora || 0, min || 0);
    } else {
      dataAtendimento = new Date(this.atendimento.dataHora);
    }
    const agora = new Date();
    return dataAtendimento < agora;
  }

  getStatusLabel(status: string): string {
    if (this.isAtrasado()) return 'ATRASADO';
    const map: Record<string, string> = {
      'AGENDADO': 'Agendado',
      'REALIZADO': 'Realizado',
      'CANCELADO': 'Cancelado',
      'FALTA_JUSTIFICADA': 'Falta Justif.',
      'FALTA_INJUSTIFICADA': 'Falta Injust.'
    };
    return map[status] || status;
  }

  getStatusClass(status: string): string {
    if (this.isAtrasado()) return 'status-warning';
    const map: Record<string, string> = {
      'AGENDADO': 'status-primary',
      'REALIZADO': 'status-success',
      'CANCELADO': 'status-danger',
      'FALTA_JUSTIFICADA': 'status-warning',
      'FALTA_INJUSTIFICADA': 'status-danger'
    };
    return map[status] || 'status-default';
  }

  get isCoordenadorCurso(): boolean {
    return this.authService.hasRole('CARGO_COORDENADOR_CURSO');
  }

  get canEditarAgendamento(): boolean {
    return this.authService.hasAnyRole([
      'CARGO_COORDENADOR_NAAPI',
      'CARGO_TECNICO',
      'CARGO_ESTAGIARIO',
      'CARGO_COORDENADOR_CURSO'
    ]);
  }

  mascararNome(nome: string | undefined): string {
    if (!nome) return '';
    const partes = nome.trim().split(/\s+/);
    return partes.map(parte => {
      if (parte.length <= 2) return parte.charAt(0) + '*';
      return parte.charAt(0) + '*'.repeat(parte.length - 1);
    }).join(' ');
  }

  get responsaveisLista(): string[] {
    const at: any = this.atendimento;
    if (!at) return [];

    if (Array.isArray(at.responsaveis)) {
      return at.responsaveis
        .map((r: any) => r?.nome || r?.nomeCompleto || r?.email || r?.id)
        .filter((v: any) => typeof v === 'string' && v.trim().length > 0);
    }

    if (Array.isArray(at.nomesResponsaveis)) {
      return at.nomesResponsaveis.filter((v: any) => typeof v === 'string' && v.trim().length > 0);
    }

    if (typeof at.nomeProfissional === 'string' && at.nomeProfissional.trim().length > 0) {
      return [at.nomeProfissional];
    }

    return [];
  }

  get responsaveisResumo(): string {
    const lista = this.responsaveisLista;
    if (lista.length === 0) return 'Não informado';
    return lista.join(', ');
  }

  private getAtendimentoSlug(): string {
    if (!this.atendimento) return '';
    const label = [this.atendimento?.nomeAluno, this.atendimento?.nomeTipoAtendimento].filter(Boolean).join(' ');
    return buildIdSlug(this.atendimento.id, label);
  }
}
