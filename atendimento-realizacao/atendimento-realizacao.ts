import { Component, OnInit, inject, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AtendimentoService } from '../../../core/services/atendimento';
import { ToastService } from '../../../core/services/toast.service';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';

@Component({
  selector: 'app-atendimento-realizacao',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, CustomSelectComponent],
  templateUrl: './atendimento-realizacao.html',
  styleUrls: ['./atendimento-realizacao.scss']
})
export class AtendimentoRealizacaoComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private atendimentoService = inject(AtendimentoService);
  private toastService = inject(ToastService);

  form: FormGroup;
  atendimento: any | null = null;
  loading = true;
  submitting = false;
  arquivoSelecionado: File | null = null;
  mouseX = 0;
  mouseY = 0;
  statusOptions = [
    { label: 'Realizado (Concluído com sucesso)', value: 'REALIZADO' },
    { label: 'Falta justificada (Aluno não compareceu)', value: 'FALTA_JUSTIFICADA' },
    { label: 'Falta injustificada (Aluno não compareceu)', value: 'FALTA_INJUSTIFICADA' },
    { label: 'Cancelado (Não ocorreu)', value: 'CANCELADO' }
  ];

  constructor() {
    this.form = this.fb.group({
      status: ['REALIZADO', [Validators.required]],
      descricao: ['', [Validators.required, Validators.minLength(10)]],
      privado: [false]
    });
  }

  ngOnInit() {
    const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.carregarAtendimento(id);
    } else {
      this.goBack();
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
  }

  carregarAtendimento(id: number) {
    this.loading = true;
    this.atendimentoService.findById(id).subscribe({
      next: (data) => {
        this.atendimento = data;
        this.loading = false;
        if (data.status !== 'AGENDADO') {
            this.form.patchValue({
                status: data.status,
                descricao: data.descricao,
                privado: data.privado
            });
        }
      },
      error: () => {
        this.toastService.show('Erro ao carregar atendimento.', 'danger');
        this.goBack();
      }
    });
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.arquivoSelecionado = file;
    }
  }

  removerArquivo() {
    this.arquivoSelecionado = null;
  }

  onSubmit() {
    if (this.form.invalid || !this.atendimento) {
      this.form.markAllAsTouched();
      this.toastService.show('Preencha todos os campos obrigatórios.', 'warning');
      return;
    }

    this.submitting = true;
    const val = this.form.value;

    let dataFormatada = '';
    let horarioFormatado = '';

    if (this.atendimento.dataHora) {
        const dataObj = new Date(this.atendimento.dataHora);
        dataFormatada = dataObj.toISOString().split('T')[0];
        horarioFormatado = dataObj.toTimeString().substring(0, 5);
    }

    const responsaveisIds = this.atendimento.responsaveis ? this.atendimento.responsaveis.map((r: any) => r.id) : [];

    const payload = {
      alunoId: this.atendimento.alunoId || this.atendimento.aluno?.id,
      tipoAtendimentoId: this.atendimento.tipoAtendimentoId || this.atendimento.tipoAtendimento?.id,
        data: dataFormatada,
        horario: horarioFormatado,
        observacoes: this.atendimento.observacoes,
        status: val.status,
        descricao: val.descricao,
        privado: val.privado,
        responsaveisIds: responsaveisIds
    };

    this.atendimentoService.save(payload, this.arquivoSelecionado || undefined, this.atendimento.id)
        .subscribe({
            next: () => {
                this.toastService.show('Atendimento finalizado com sucesso!', 'success');
              const label = this.atendimento?.nomeAluno || '';
              this.router.navigate(['/atendimentos', buildIdSlug(this.atendimento.id, label)]);
            },
            error: (err) => {
                console.error('Erro no upload:', err);
                this.submitting = false;
                this.toastService.show('Erro ao finalizar atendimento. Verifique os dados.', 'danger');
            }
        });
  }

  goBack() {
    window.history.back();
  }

  get isStatusRealizado() {
    return this.form.get('status')?.value === 'REALIZADO';
  }
}
