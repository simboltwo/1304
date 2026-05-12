import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PeiService } from '../../../core/services/pei';
import { AlunoService } from '../../../core/services/aluno';
import { ToastService } from '../../../core/services/toast.service';
import { Aluno } from '../../../core/models/aluno.model';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';
@Component({ selector: 'app-pei-form', standalone: true, imports: [CommonModule, NgIf, ReactiveFormsModule, RouterModule, CustomSelectComponent], templateUrl: './pei-form.html', styleUrls: ['./pei-form.scss'] })
export class PeiFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private peiService = inject(PeiService);
  private alunoService = inject(AlunoService);
  private toastService = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  peiForm!: FormGroup;
  alunoId!: number;
  peiId: number | null = null;
  aluno: Aluno | null = null;
  submitting = false;
  isEditMode = false;
  mostrarModalExclusao = false;
  arquivoSelecionado: File | null = null;
  dataAtual: Date = new Date();
  printMode = false;
  embedMode = false;
  private printTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private closeTimeoutId: ReturnType<typeof setTimeout> | null = null;
  statusOptions = [
    { label: 'Em elaboração', value: 'EM_ANDAMENTO' },
    { label: 'Aprovado / Execução', value: 'APROVADO' },
    { label: 'Concluído', value: 'CONCLUIDO' },
    { label: 'Em revisão', value: 'REVISAO' },
    { label: 'Cancelado / Excluído', value: 'CANCELADO' }
  ];
  ngOnInit() { this.alunoId = parseIdFromSlug(this.route.snapshot.paramMap.get('alunoId')) || 0;
    const peiIdParam = this.route.snapshot.paramMap.get('id');
    this.printMode = this.route.snapshot.queryParamMap.get('print') === '1';
    this.embedMode = this.route.snapshot.queryParamMap.get('embed') === '1';
    if (peiIdParam) { this.peiId = Number(peiIdParam); this.isEditMode = true; }
    if (this.alunoId) { this.carregarAluno(); this.initForm();
      if (this.peiId) { this.carregarPei(this.peiId); }
    } else { this.router.navigate(['/alunos']); } }

  ngOnDestroy() {
    if (this.printTimeoutId) {
      clearTimeout(this.printTimeoutId);
      this.printTimeoutId = null;
    }
    if (this.closeTimeoutId) {
      clearTimeout(this.closeTimeoutId);
      this.closeTimeoutId = null;
    }
  }
  initForm() { this.peiForm = this.fb.group({ habilidades: [''], dificuldades: [''], objetivosCurtoPrazo: [''], objetivosLongoPrazo: [''], metodologias: [''], recursos: [''], avaliacao: [''], status: ['EM_ANDAMENTO', Validators.required] }); }
  carregarAluno() { this.alunoService.findById(this.alunoId).subscribe({
      next: (data) => this.aluno = data,
      error: (err) => { console.error(err); this.toastService.show('Erro ao carregar dados do aluno.', 'danger'); } }); }
  carregarPei(id: number) {
    if (this.printMode && this.alunoId) {
      this.peiService.listarPorAluno(this.alunoId).subscribe({
        next: (lista) => {
          const pei = lista.find(p => p.id === id);
          if (!pei) {
            this.toastService.show('PEI não encontrado para este aluno.', 'danger');
            return;
          }
          this.peiForm.patchValue({
            habilidades: pei.habilidades || '',
            dificuldades: pei.dificuldades || '',
            objetivosCurtoPrazo: (pei as any).objetivosCurtoPrazo || (pei as any).objetivosCurto || '',
            objetivosLongoPrazo: (pei as any).objetivosLongoPrazo || (pei as any).objetivosLongo || '',
            metodologias: pei.metodologias || '',
            recursos: pei.recursos || '',
            avaliacao: pei.avaliacao || '',
            status: pei.status || 'EM_ANDAMENTO'
          });
          if (this.printMode) {
            this.triggerPrintClose();
          }
        },
        error: (errList) => {
          console.error(errList);
          this.toastService.show('Erro ao carregar o PEI.', 'danger');
        }
      });
      return;
    }

    this.peiService.buscarPorId(id).subscribe({
      next: (pei) => {
        this.peiForm.patchValue({
          habilidades: pei.habilidades || '',
          dificuldades: pei.dificuldades || '',
          objetivosCurtoPrazo: (pei as any).objetivosCurtoPrazo || (pei as any).objetivosCurto || '',
          objetivosLongoPrazo: (pei as any).objetivosLongoPrazo || (pei as any).objetivosLongo || '',
          metodologias: pei.metodologias || '',
          recursos: pei.recursos || '',
          avaliacao: pei.avaliacao || '',
          status: pei.status || 'EM_ANDAMENTO'
        });
        if (this.printMode) {
          this.triggerPrintClose();
        }
      },
      error: (err) => {
        console.error(err);
        if (this.alunoId) {
          this.peiService.listarPorAluno(this.alunoId).subscribe({
            next: (lista) => {
              const pei = lista.find(p => p.id === id);
              if (!pei) {
                this.toastService.show('PEI não encontrado para este aluno.', 'danger');
                return;
              }
              this.peiForm.patchValue({
                habilidades: pei.habilidades || '',
                dificuldades: pei.dificuldades || '',
                objetivosCurtoPrazo: (pei as any).objetivosCurtoPrazo || (pei as any).objetivosCurto || '',
                objetivosLongoPrazo: (pei as any).objetivosLongoPrazo || (pei as any).objetivosLongo || '',
                metodologias: pei.metodologias || '',
                recursos: pei.recursos || '',
                avaliacao: pei.avaliacao || '',
                status: pei.status || 'EM_ANDAMENTO'
              });
              if (this.printMode) {
                this.triggerPrintClose();
              }
            },
            error: (errList) => {
              console.error(errList);
              this.toastService.show('Erro ao carregar o PEI.', 'danger');
            }
          });
          return;
        }
        this.toastService.show('Erro ao carregar o PEI.', 'danger');
      }
    }); }
  private triggerPrintClose() {
    if (this.printTimeoutId) clearTimeout(this.printTimeoutId);
    if (this.closeTimeoutId) {
      clearTimeout(this.closeTimeoutId);
      this.closeTimeoutId = null;
    }
    this.printTimeoutId = setTimeout(() => {
      window.print();
      if (!this.embedMode) {
        this.closeTimeoutId = setTimeout(() => window.close(), 500);
      }
      this.printTimeoutId = null;
    }, 300);
  }
  onFileSelected(event: any) { const file = event.target.files[0];
    if (file) { this.arquivoSelecionado = file; } }
  onSubmit() { this.submitting = true;
    if (this.peiForm.invalid) { this.peiForm.markAllAsTouched(); this.toastService.show('Preencha os campos obrigatórios.', 'warning'); this.submitting = false; return; }
    const dados = this.peiForm.value;
    const arquivoParaEnviar = this.arquivoSelecionado || undefined;
    this.peiService.salvar(this.alunoId, dados, arquivoParaEnviar).subscribe({
      next: () => { const msg = this.isEditMode ? 'PEI atualizado com sucesso!' : 'PEI cadastrado com sucesso!'; this.toastService.show(msg, 'success'); this.router.navigate(['/alunos', this.getAlunoSlug()]); },
      error: (err) => { console.error(err); this.submitting = false; this.toastService.show('Erro ao salvar o PEI. Verifique os dados.', 'danger'); } }); }
  abrirModalExclusao() { this.mostrarModalExclusao = true; }
  fecharModalExclusao() { this.mostrarModalExclusao = false; }
  confirmarExclusao() { if (!this.peiId) return; this.peiService.delete(this.peiId).subscribe({
      next: () => { this.toastService.show('Plano PEI excluído.', 'success'); this.router.navigate(['/alunos', this.getAlunoSlug()]); },
      error: (err) => { console.error(err); this.toastService.show('Erro ao excluir o PEI.', 'danger'); this.fecharModalExclusao(); } }); }
    getAlunoSlug(): string { return this.alunoId ? buildIdSlug(this.alunoId, this.aluno?.nome || '') : ''; }
    goBack() { window.history.back(); } }
