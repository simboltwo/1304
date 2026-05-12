import { Component, OnInit, OnDestroy, inject, HostListener, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgxMaskPipe } from 'ngx-mask';
import { LaudoService } from '../../../core/services/laudo';
import { PeiService } from '../../../core/services/pei';
import { AlunoService } from '../../../core/services/aluno';
import { DiagnosticoService } from '../../../core/services/diagnostico';
import { AtendimentoService } from '../../../core/services/atendimento';
import { ToastService } from '../../../core/services/toast.service';
import { CursoService } from '../../../core/services/curso';
import { Diagnostico } from '../../../core/models/diagnostico.model';
import { Diagnostico as AlunoDiagnostico } from '../../../core/models/aluno.model';
import { Aluno } from '../../../core/models/aluno.model';
import { Atendimento } from '../../../core/models/atendimento.model';
import { FichaAcompanhamento } from '../../../core/models/ficha-acompanhamento.model';
import { AuthService } from '../../../core/services/auth';
import { buildIdSlug, parseIdFromSlug } from '../../../core/utils/route-slug';
import { CustomSelectComponent } from '../../../shared/components/custom-select/custom-select';
declare var bootstrap: any;

type FichaQuestionType = 'text' | 'textarea' | 'scale' | 'select' | 'multiselect';

interface FichaQuestion {
	key: string;
	label: string;
	type: FichaQuestionType;
	options?: string[];
	applicableTo?: Array<'TECNICO' | 'GRADUACAO'>;
}

@Component({ selector: 'app-aluno-detalhe', standalone: true, imports: [CommonModule, RouterModule, FormsModule, NgxMaskPipe, CustomSelectComponent], templateUrl: './aluno-detalhe.html', styleUrls: ['./aluno-detalhe.scss'] })
export class AlunoDetalheComponent implements OnInit, OnDestroy {
	@ViewChild('prioridadeDropdownRef') prioridadeDropdownRef!: ElementRef;
	@ViewChild('diagnosticoDropdownRef') diagnosticoDropdownRef!: ElementRef;
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private alunoService = inject(AlunoService);
  private diagnosticoService = inject(DiagnosticoService);
  private laudoService = inject(LaudoService);
	private cursoService = inject(CursoService);
  private peiService = inject(PeiService);
  private atendimentoService = inject(AtendimentoService);
  private toastService = inject(ToastService);
  private authService = inject(AuthService);
  aluno: Aluno | null = null;
  loading = true;
  activeTab: string = 'geral';
  dataAtual: Date = new Date();
  censurarDados = false;
  listaDiagnosticos: Diagnostico[] = [];
  diagnosticoSelecionadoId: number | null = null;
  diagnosticoDropdownOpen = false;
	diagnosticoDropdownOpenUp = false;
  diagnosticoSearchTerm = '';
  historicoAtendimentos: Atendimento[] = [];
  buscaDoc: string = '';
  docsExpandidos: boolean = false;
	docsAnimating = false;
  readonly LIMITE_DOCS_INICIAL = 3;
  buscaHistorico: string = '';
  limiteHistorico: number = 5;
  dropdownAberto = false;
  arquivoLaudo: File | null = null;
  submittingLaudo = false;
  atendimentoParaCancelar: Atendimento | null = null;
  peiParaExcluir: any | null = null;
  laudoParaCancelar: any | null = null;
	diagnosticoParaRemover: AlunoDiagnostico | null = null;
  mouseX = 0;
  mouseY = 0;
	readonly searchThreshold = 5;
	private peiDownloadTimeoutId: ReturnType<typeof setTimeout> | null = null;
	private laudoObjectUrlTimeoutId: ReturnType<typeof setTimeout> | null = null;
	private docsAnimationTimeoutId: ReturnType<typeof setTimeout> | null = null;
  novoLaudo = { titulo: 'LAUDO_MEDICO', dataEmissao: new Date().toISOString().split('T')[0], descricao: '' };
	laudoCategoriaOptions = [
	  { label: 'Laudo Médico', value: 'LAUDO_MEDICO' },
	  { label: 'Relatório Psicológico', value: 'RELATORIO_PSICOLOGICO' },
	  { label: 'Parecer Pedagógico', value: 'PARECER_PEDAGOGICO' },
	  { label: 'Atestado', value: 'ATESTADO' },
	  { label: 'Outros', value: 'OUTROS' }
	];
  opcoesPrioridade = [ { valor: 'BAIXA', label: 'Baixa Prioridade', cor: '#388e3c', bg: '#e8f5e9', icone: 'bi-emoji-smile' }, { valor: 'MEDIA', label: 'Média Prioridade', cor: '#f57c00', bg: '#fff3e0', icone: 'bi-exclamation-circle' }, { valor: 'ALTA', label: 'Alta Prioridade', cor: '#d32f2f', bg: '#ffebee', icone: 'bi-exclamation-triangle-fill' } ];

  cursosDisponiveis: string[] = [];
  fichaRespostas: Record<string, any> = {};
  fichaConsentimentoLgpd = false;
  fichaHistorico: FichaAcompanhamento[] = [];
  fichaSalvando = false;
  fichaCarregando = false;
  arquivoFichaLaudo: File | null = null;
	fichaCursoPreferenciaSelecionada = '';
	fichaScaleDropdownOpenKey: string | null = null;
  readonly anoAtual = new Date().getFullYear();

  readonly fichaQuestions: FichaQuestion[] = [
		{ key: 'cursoIngresso', label: 'Curso que está ingressando', type: 'select' },
		{ key: 'reconhecimentoCefet', label: 'O CEFET-MG é uma instituição reconhecida (0 a 5)', type: 'scale' },
		{ key: 'campusInteresse', label: 'O Campus Timóteo do CEFET-MG oferece cursos de meu interesse (0 a 5)', type: 'scale' },
		{ key: 'localizacaoDeterminante', label: 'A localização do campus foi determinante para a minha escolha (0 a 5)', type: 'scale' },
		{ key: 'familiaInfluenciaEscolha', label: 'Minha família decidiu/influenciou na minha escolha (0 a 5)', type: 'scale' },
		{ key: 'preparaEnem', label: 'O CEFET-MG prepara os alunos para o ENEM (0 a 5)', type: 'scale' },
		{ key: 'reservaVagas', label: 'O CEFET-MG permite usufruir da política de reserva de vagas no ensino superior futuramente (0 a 5)', type: 'scale' },
		{ key: 'opcoesCursoProcesso', label: 'Opções de curso no processo seletivo (ordem de preferência)', type: 'multiselect' },
		{ key: 'profissaoPaisInfluencia', label: 'A profissão dos meus pais influenciou na escolha do curso (0 a 5)', type: 'scale' },
		{ key: 'amigosFamiliaInfluencia', label: 'Meus familiares e/ou amigos influenciaram na minha escolha (0 a 5)', type: 'scale' },
		{ key: 'interesseConteudos', label: 'Tenho muito interesse pelos conteúdos estudados no curso (0 a 5)', type: 'scale' },
		{ key: 'preparoAreasProfissionais', label: 'Os conhecimentos adquiridos no curso me preparam para diversas áreas profissionais (0 a 5)', type: 'scale' },
		{ key: 'redeUltimaEscolaFundamental', label: 'A escola do último ano do ensino fundamental era da rede', type: 'select', options: ['Pública', 'Privada', 'Mista', 'Outra'] },
		{ key: 'cidadeEstadoUltimoAnoFundamental', label: 'Cidade/estado em que cursou o último ano do ensino fundamental', type: 'text' },
		{ key: 'atividadeFisica', label: 'Pratica alguma atividade física? Qual(is)?', type: 'text' },
		{ key: 'doencaCronica', label: 'Tem alguma doença crônica?', type: 'select', options: ['Sim', 'Não', 'Prefiro não informar'] },
		{ key: 'detalheDoencaCronica', label: 'Se sim, descreva o caso', type: 'textarea' },
		{ key: 'jaFezAtendimentoPsicologico', label: 'Já fez atendimento psicológico?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'atendimentoPsicologicoAtual', label: 'Está em atendimento psicológico?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'tempoAtendimentoPsicologico', label: 'Se sim, há quanto tempo está em atendimento psicológico?', type: 'text' },
		{ key: 'atendimentoPsiquiatricoAtual', label: 'Está em atendimento psiquiátrico?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'tempoAtendimentoPsiquiatrico', label: 'Se sim, há quanto tempo está em atendimento psiquiátrico?', type: 'text' },
		{ key: 'possuiLaudoMedico', label: 'Possui relatório, declaração ou laudo médico?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'condicoesLaudo', label: 'Se sim, em qual condição se encaixa?', type: 'multiselect', options: ['TEA', 'TDAH', 'Dislexia', 'Deficiência Auditiva', 'Deficiência Visual', 'Deficiência Física', 'Altas Habilidades/Superdotação', 'Ansiedade', 'Depressão', 'Outra'] },
		{ key: 'descricaoCasoLaudo', label: 'Caso tenha respondido sim, descreva sobre o seu caso', type: 'textarea' },
		{ key: 'medicamentoContinuoSaudeMental', label: 'Faz uso de medicamento contínuo para saúde mental? Se sim, qual?', type: 'text' },
		{ key: 'atendimentoEducacionalEspecializado', label: 'Já recebeu atendimento educacional especializado na vida escolar?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'familiarNoCampus', label: 'Tem familiares que estudam no CEFET-MG Campus Timóteo?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'quemFamiliarCurso', label: 'Se sim, quem é o(a) estudante e o curso?', type: 'text' },
		{ key: 'atentoAulas', label: 'Sou um estudante atento às aulas (0 a 5)', type: 'scale' },
		{ key: 'comprometimentoTarefas', label: 'Tenho comprometimento com a realização das tarefas escolares (0 a 5)', type: 'scale' },
		{ key: 'tempoSalaSuficiente', label: 'O tempo em sala é suficiente (não preciso estudar em casa) (0 a 5)', type: 'scale' },
		{ key: 'cidadeMoradiaDuranteCurso', label: 'Em qual cidade vai morar durante os estudos no CEFET-MG?', type: 'text' },
		{ key: 'acessoInternetPrincipal', label: 'Qual o principal acesso à internet em casa?', type: 'select', options: ['Fibra', 'Rádio', '4G/5G', 'Não possui', 'Outro'] },
		{ key: 'equipamentoInternet', label: 'Com qual(is) equipamento(s) acessa internet em casa? (exceto celular)', type: 'multiselect', options: ['Computador desktop', 'Notebook', 'Tablet', 'Smart TV', 'Videogame', 'Não possui', 'Outro'] },
		{ key: 'dificuldadesEscolaOrigem', label: 'Principais dificuldades enfrentadas na escola de origem', type: 'textarea' },
		{ key: 'expectativasDesafios', label: 'Breve relato sobre expectativas e possíveis desafios', type: 'textarea' },
		{ key: 'estudaOutraEscolaOutroTurno', label: 'Estuda em outra escola em outro turno?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'tipoEscolaOutroTurno', label: 'Se sim, em que tipo de escola estuda?', type: 'text' },
		{ key: 'atividadeRemunerada', label: 'Exerce alguma atividade remunerada?', type: 'select', options: ['Sim', 'Não'] },
		{ key: 'horarioTrabalho', label: 'Se sim, qual o horário de trabalho?', type: 'text' },
		{ key: 'cursouPrimeiraSerieAntes', label: 'Cursou a 1ª série do Ensino Médio anteriormente?', type: 'select', options: ['Sim', 'Não'], applicableTo: ['TECNICO'] },
		{ key: 'escolaOrigemPrimeiraSerie', label: 'Escola de origem (1ª série) ensino médio', type: 'text', applicableTo: ['TECNICO'] },
		{ key: 'composicaoFamiliar', label: 'Sobre a sua composição familiar', type: 'select', options: ['Pais', 'Mãe', 'Pai', 'Avós', 'Tios', 'Irmãos', 'Cônjuge/Companheiro(a)', 'Outros'] },
		{ key: 'responsavel1Nome', label: 'Nome completo do(a) responsável 1', type: 'text' },
		{ key: 'responsavel1Telefone', label: 'Telefone (DDD + número) do(a) responsável 1', type: 'text' },
		{ key: 'responsavel2Nome', label: 'Nome completo do(a) responsável 2', type: 'text' },
		{ key: 'responsavel2Telefone', label: 'Telefone (DDD + número) do(a) responsável 2', type: 'text' },
		{ key: 'companheiroNome', label: 'Nome completo do(a) esposo(a)/companheiro(a)', type: 'text' },
		{ key: 'companheiroTelefone', label: 'Telefone (DDD + número) do(a) esposo(a)/companheiro(a)', type: 'text' }
	];
  ngOnInit() {
		const id = parseIdFromSlug(this.route.snapshot.paramMap.get('id'));
		if (id) { this.carregarAluno(id); this.carregarDiagnosticos(); this.carregarHistoricoAtendimentos(id); this.carregarCursosDisponiveis();
    } else { this.goBack(); } }
	ngOnDestroy() {
		if (this.peiDownloadTimeoutId) {
			clearTimeout(this.peiDownloadTimeoutId);
			this.peiDownloadTimeoutId = null;
		}
		if (this.laudoObjectUrlTimeoutId) {
			clearTimeout(this.laudoObjectUrlTimeoutId);
			this.laudoObjectUrlTimeoutId = null;
		}
		if (this.docsAnimationTimeoutId) {
			clearTimeout(this.docsAnimationTimeoutId);
			this.docsAnimationTimeoutId = null;
		}
	}
  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) { this.mouseX = event.clientX; this.mouseY = event.clientY; }

	@HostListener('window:resize')
	onWindowResize() {
		if (this.diagnosticoDropdownOpen) {
			this.updateDiagnosticoDropdownDirection();
		}
	}
  carregarAluno(id: number) { this.loading = true; this.alunoService.findById(id).subscribe({
	     next: (data) => { this.aluno = data; this.loading = false; this.carregarFichaAcompanhamento(id); this.carregarHistoricoFicha(id); },
      error: (err) => { console.error('Erro ao buscar aluno', err); this.loading = false; this.toastService.show('Erro ao carregar dados do aluno.', 'danger'); } }); }
  carregarDiagnosticos() { this.diagnosticoService.findAll().subscribe(res => this.listaDiagnosticos = res); }
  carregarHistoricoAtendimentos(alunoId: number) { this.atendimentoService.getByAluno(alunoId).subscribe({
      next: (data: Atendimento[]) => { this.historicoAtendimentos = data.sort((a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()); },
      error: (err: any) => console.error('Erro ao carregar atendimentos', err) }); }
  get isCoordenadorCurso(): boolean { if (this.authService.hasRole('CARGO_COORDENADOR_NAAPI')) return false; return this.authService.hasRole('CARGO_COORDENADOR_CURSO'); }
  get isProfessor(): boolean { if (this.authService.hasRole('CARGO_COORDENADOR_NAAPI')) return false; return this.authService.hasRole('CARGO_PROFESSOR') && !this.authService.hasAnyRole(['CARGO_TECNICO', 'CARGO_COORDENADOR_CURSO']); }
  iniciarCancelamento(atendimento: Atendimento, event: Event) { event.stopPropagation(); this.atendimentoParaCancelar = atendimento; }
  fecharModalCancelamento() { this.atendimentoParaCancelar = null; }
  confirmarCancelamento() { if (!this.atendimentoParaCancelar) return; const id = this.atendimentoParaCancelar.id; this.atendimentoService.cancelar(id).subscribe({
      next: () => { this.toastService.show('Atendimento cancelado com sucesso.', 'success');
        const index = this.historicoAtendimentos.findIndex(a => a.id === id);
        if (index > -1) { const itemAtualizado: Atendimento = { ...this.historicoAtendimentos[index], status: 'CANCELADO' }; this.historicoAtendimentos[index] = itemAtualizado; this.historicoAtendimentos = [...this.historicoAtendimentos]; } this.fecharModalCancelamento(); },
      error: (err) => { this.toastService.show('Erro ao cancelar atendimento.', 'danger'); this.fecharModalCancelamento(); } }); }
	irParaAtendimento(atendimento: Atendimento) {
		const label = atendimento?.nomeTipoAtendimento || this.aluno?.nome || '';
		this.router.navigate(['/atendimentos', buildIdSlug(atendimento.id, label)], { queryParams: { alunoId: this.aluno?.id } });
	}
	visualizarLaudo(id: number) { this.laudoService.download(id).subscribe({
		next: (blob) => { if (blob.size === 0) { this.toastService.show('O arquivo parece estar vazio.', 'warning'); return; } const fileURL = URL.createObjectURL(blob); window.open(fileURL, '_blank');
			if (this.laudoObjectUrlTimeoutId) clearTimeout(this.laudoObjectUrlTimeoutId);
			this.laudoObjectUrlTimeoutId = setTimeout(() => {
				URL.revokeObjectURL(fileURL);
				this.laudoObjectUrlTimeoutId = null;
			}, 1000);
		},
      error: (err) => { console.error('Erro download:', err);
        if (err.status === 404) { this.toastService.show('Arquivo não encontrado no servidor. Ele pode ter sido excluído permanentemente antes da atualização do sistema.', 'danger');
        } else { this.toastService.show('Erro ao visualizar documento.', 'danger'); } } }); }
	downloadPeiPdf(id: number) {
		if (!this.aluno?.id) return;
		const alunoSlug = buildIdSlug(this.aluno.id, this.aluno.nome);
		const urlTree = this.router.createUrlTree(
			['/alunos', alunoSlug, 'pei', id],
			{ queryParams: { print: '1', embed: '1' } }
		);
		const url = this.router.serializeUrl(urlTree);
		const iframe = document.createElement('iframe');
		iframe.style.position = 'fixed';
		iframe.style.right = '0';
		iframe.style.bottom = '0';
		iframe.style.width = '0';
		iframe.style.height = '0';
		iframe.style.border = '0';
		iframe.src = url;
		document.body.appendChild(iframe);
		if (this.peiDownloadTimeoutId) clearTimeout(this.peiDownloadTimeoutId);
		this.peiDownloadTimeoutId = setTimeout(() => {
			iframe.remove();
			this.peiDownloadTimeoutId = null;
		}, 15000);
	}
  iniciarExclusaoPei(pei: any) { this.peiParaExcluir = pei; }
  fecharModalExclusaoPei() { this.peiParaExcluir = null; }
  confirmarExclusaoPei() { if (!this.peiParaExcluir || !this.aluno?.id) return;
    this.peiService.delete(this.peiParaExcluir.id).subscribe({
      next: () => { this.toastService.show('PEI marcado como cancelado.', 'success');
        if (this.aluno && this.aluno.planosPei) { const peiIndex = this.aluno.planosPei.findIndex((p: any) => p.id === this.peiParaExcluir.id);
          if (peiIndex > -1) { const peiAtualizado = { ...this.aluno.planosPei[peiIndex], status: 'CANCELADO' }; this.aluno.planosPei[peiIndex] = peiAtualizado; this.aluno.planosPei = [...this.aluno.planosPei]; } } this.fecharModalExclusaoPei(); },
      error: (err) => { console.error(err); this.toastService.show('Erro ao cancelar PEI.', 'danger'); this.fecharModalExclusaoPei(); } }); }
  iniciarCancelamentoLaudo(doc: any) { this.laudoParaCancelar = doc; }
  fecharModalCancelamentoLaudo() { this.laudoParaCancelar = null; }
  confirmarCancelamentoLaudo() { if (!this.laudoParaCancelar || !this.aluno?.id) return; const idParaCancelar = this.laudoParaCancelar.id;
    this.laudoService.delete(idParaCancelar).subscribe({
      next: () => { this.toastService.show('Documento cancelado com sucesso.', 'success');
        if (this.aluno && this.aluno.laudos) { const laudoIndex = this.aluno.laudos.findIndex((l: any) => l.id === idParaCancelar);
          if (laudoIndex > -1) { const laudoAtualizado = { ...this.aluno.laudos[laudoIndex], status: 'CANCELADO' }; this.aluno.laudos[laudoIndex] = laudoAtualizado; this.aluno.laudos = [...this.aluno.laudos]; } } this.fecharModalCancelamentoLaudo(); },
      error: () => { this.toastService.show('Erro ao cancelar documento.', 'danger'); this.fecharModalCancelamentoLaudo(); } }); }
  get historicoFiltradoTotal() { if (!this.historicoAtendimentos) return [];
    if (!this.buscaHistorico.trim()) return this.historicoAtendimentos; const termo = this.buscaHistorico.toLowerCase();
    return this.historicoAtendimentos.filter(at => (at.nomeTipoAtendimento && at.nomeTipoAtendimento.toLowerCase().includes(termo)) || (at.nomeProfissional && at.nomeProfissional.toLowerCase().includes(termo)) || (at.dataHora && at.dataHora.includes(termo)) || (at.status && at.status.toLowerCase().includes(termo)) ); }
  get historicoExibido() { return this.historicoFiltradoTotal.slice(0, this.limiteHistorico); }
  get temMaisHistorico() { return this.historicoFiltradoTotal.length > this.limiteHistorico; }
  carregarMaisHistorico() { this.limiteHistorico += 5; }
  getStatusAtendimentoClass(status: string): string { const s = (status || '').toUpperCase(); if (s === 'REALIZADO') return 'done'; if (s === 'CANCELADO') return 'canceled'; return 'pending'; }
	novoPei() { if (this.aluno?.id) this.router.navigate(['/alunos', buildIdSlug(this.aluno.id, this.aluno.nome), 'pei', 'novo']); }
  get laudosAgrupados() { if (!this.aluno?.laudos || this.aluno.laudos.length === 0) return [];
    const grupos: Record<string, any[]> = { 'LAUDO_MEDICO': [], 'RELATORIO_PSICOLOGICO': [], 'PARECER_PEDAGOGICO': [], 'ATESTADO': [], 'OUTROS': [] };
    this.aluno.laudos.forEach((doc: any) => { const possibleKeys = [doc.titulo, doc.tipo, doc.categoria, doc.tipoDocumento]; let targetKey = 'OUTROS';
      for (const val of possibleKeys) { if (val) { const key = val.toString().toUpperCase().trim(); if (grupos.hasOwnProperty(key) && key !== 'OUTROS') { targetKey = key; break; } } } grupos[targetKey].push(doc); });
    return Object.keys(grupos).filter(key => grupos[key].length > 0).map(key => ({ categoria: key, label: this.getCategoriaLabel(key), itens: grupos[key] })); }
  get laudosFiltrados() { const grupos = this.laudosAgrupados; const termo = this.buscaDoc.trim().toLowerCase();
    return grupos.map(grupo => { let itensFiltrados = grupo.itens;
      if (termo) { itensFiltrados = itensFiltrados.filter((doc: any) => (doc.nomeArquivo && doc.nomeArquivo.toLowerCase().includes(termo)) || (doc.dataEmissao && doc.dataEmissao.includes(termo)) ); }
      const limite = (this.docsExpandidos || termo) ? 9999 : this.LIMITE_DOCS_INICIAL;
      return { ...grupo, totalItens: itensFiltrados.length, itensExibidos: itensFiltrados.slice(0, limite), temMais: itensFiltrados.length > limite }; }).filter(grupo => grupo.totalItens > 0); }
	get temMaisDocs(): boolean { const grupos = this.laudosAgrupados; if (grupos.length === 0) return false; const termo = this.buscaDoc.trim().toLowerCase();
		return grupos.some(grupo => { let itens = grupo.itens; if (termo) { itens = itens.filter((doc: any) => (doc.nomeArquivo && doc.nomeArquivo.toLowerCase().includes(termo)) || (doc.dataEmissao && doc.dataEmissao.includes(termo)) ); }
			return itens.length > this.LIMITE_DOCS_INICIAL; }); }
	toggleDocs() {
		const next = !this.docsExpandidos;
		this.docsExpandidos = next;
		if (this.docsAnimationTimeoutId) {
			clearTimeout(this.docsAnimationTimeoutId);
			this.docsAnimationTimeoutId = null;
		}
		if (next) {
			this.docsAnimating = true;
			this.docsAnimationTimeoutId = setTimeout(() => {
				this.docsAnimating = false;
				this.docsAnimationTimeoutId = null;
			}, 350);
		} else {
			this.docsAnimating = false;
		}
	}
  getSiglasDiagnosticos(): string { if (!this.aluno?.diagnosticos) return ''; return this.aluno.diagnosticos.map(d => d.sigla || d.nome).join(' / '); }
  getCategoriaLabel(key: string): string { const map: any = { 'LAUDO_MEDICO': 'Laudos Médicos', 'RELATORIO_PSICOLOGICO': 'Relatórios Psicológicos', 'PARECER_PEDAGOGICO': 'Pareceres Pedagógicos', 'ATESTADO': 'Atestados', 'OUTROS': 'Outros Documentos' }; return map[key] || 'Documentos Gerais'; }
  onArquivoLaudoSelected(event: any) { const file = event.target.files[0]; if (file) this.arquivoLaudo = file; }
  salvarLaudo() { if (!this.arquivoLaudo || !this.aluno || !this.aluno.id) { this.toastService.show('Por favor, selecione um arquivo.', 'warning'); return; }
    this.submittingLaudo = true; const dadosEnvio = { alunoId: this.aluno.id, titulo: this.novoLaudo.titulo, dataApresentacao: this.novoLaudo.dataEmissao, observacoes: this.novoLaudo.descricao };
    this.laudoService.upload(this.arquivoLaudo, dadosEnvio).subscribe({
      next: () => { this.toastService.show('Documento anexado com sucesso!', 'success'); this.submittingLaudo = false; this.arquivoLaudo = null; this.fecharModal('modalLaudo'); this.carregarAluno(this.aluno!.id!); },
      error: (err) => { console.error(err); this.submittingLaudo = false; this.toastService.show('Erro ao enviar documento. Tente novamente.', 'danger'); } }); }
  adicionarDiagnostico() { if (this.diagnosticoSelecionadoId && this.aluno?.id) {
      this.alunoService.addDiagnostico(this.aluno.id, this.diagnosticoSelecionadoId).subscribe({
        next: () => { this.toastService.show('Diagnóstico adicionado com sucesso!', 'success'); this.carregarAluno(this.aluno!.id!); this.fecharModal('modalDiagnostico'); },
        error: () => this.toastService.show('Erro ao adicionar diagnóstico.', 'danger') }); } }
	iniciarRemocaoDiagnostico(diagnostico: AlunoDiagnostico, event?: Event) {
		event?.stopPropagation();
		this.diagnosticoParaRemover = diagnostico;
	}

	fecharModalRemoverDiagnostico() {
		this.diagnosticoParaRemover = null;
	}

	confirmarRemoverDiagnostico() {
		if (!this.diagnosticoParaRemover || !this.aluno?.id) return;
		const diagnosticoId = this.diagnosticoParaRemover.id;
		this.alunoService.removeDiagnostico(this.aluno.id, diagnosticoId).subscribe({
			next: () => {
				this.carregarAluno(this.aluno!.id!);
				this.toastService.show('Diagnóstico removido.', 'success');
				this.fecharModalRemoverDiagnostico();
			},
			error: (err) => {
				console.error(err);
				this.toastService.show('Erro ao remover diagnóstico.', 'danger');
				this.fecharModalRemoverDiagnostico();
			}
		});
	}
  toggleDropdown(event: Event) { event.stopPropagation(); this.dropdownAberto = !this.dropdownAberto; }
  selecionarPrioridade(valor: string) { if (this.aluno) { this.aluno.prioridade = valor; this.dropdownAberto = false; } }
  getPrioridadeAtual() { return this.opcoesPrioridade.find(p => p.valor === this.aluno?.prioridade) || this.opcoesPrioridade[0]; }
	@HostListener('document:click', ['$event'])
	onDocumentClick(event: Event) {
		const target = event.target as Node | null;
		const targetElement = event.target as HTMLElement | null;
		if (this.dropdownAberto && this.prioridadeDropdownRef && target) {
			if (!this.prioridadeDropdownRef.nativeElement.contains(target)) {
				this.dropdownAberto = false;
			}
		} else {
			this.dropdownAberto = false;
		}

		if (this.diagnosticoDropdownOpen && this.diagnosticoDropdownRef && target) {
			if (!this.diagnosticoDropdownRef.nativeElement.contains(target)) {
				this.diagnosticoDropdownOpen = false;
				this.diagnosticoDropdownOpenUp = false;
			}
		} else {
			this.diagnosticoDropdownOpen = false;
			this.diagnosticoDropdownOpenUp = false;
		}

		if (this.fichaScaleDropdownOpenKey && targetElement && !targetElement.closest('.ficha-scale-dropdown')) {
			this.fichaScaleDropdownOpenKey = null;
		}
	}
  salvarPrioridade() { if (!this.aluno || !this.aluno.id) return;
    this.alunoService.update(this.aluno.id, this.aluno).subscribe({
      next: () => { this.toastService.show('Prioridade atualizada com sucesso!', 'success'); this.dropdownAberto = false; },
      error: (err) => this.toastService.show(err.error?.message || 'Erro ao atualizar prioridade.', 'danger') }); }
	goBack() { window.history.back(); }
  imprimirFicha() { window.print(); }
  getStatusClass(status: string | undefined): string { const s = (status || '').toLowerCase(); if (s.includes('ativo')) return 'ativo'; if (s.includes('atenção') || s.includes('acompanhamento')) return 'atencao'; return 'inativo'; }
  getInitials(nome: string | undefined): string { if (!nome) return ''; const parts = nome.trim().split(/\s+/); if (parts.length === 1) return parts[0].charAt(0).toUpperCase(); return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase(); }
  getFileExtension(nomeArquivo: string | undefined): string { if (!nomeArquivo) return 'DOC'; const parts = nomeArquivo.split('.'); if (parts.length > 1) { const ext = parts.pop()?.toUpperCase() || 'DOC'; return ext.substring(0, 4); } return 'DOC'; }
	abrirModal(elementId: string) { const modalElement = document.getElementById(elementId); if (modalElement) { const modal = new bootstrap.Modal(modalElement); modal.show(); } }
	fecharModal(elementId: string) {
		const modalElement = document.getElementById(elementId);
		if (modalElement) {
			const active = document.activeElement as HTMLElement | null;
			if (active && modalElement.contains(active)) active.blur();
			const modal = bootstrap.Modal.getInstance(modalElement);
			if (modal) modal.hide();
		}

		if (elementId === 'modalDiagnostico') {
			this.diagnosticoDropdownOpen = false;
			this.diagnosticoSearchTerm = '';
		}
	}

	toggleDiagnosticoDropdown(event: Event) {
		event.stopPropagation();
		this.diagnosticoDropdownOpen = !this.diagnosticoDropdownOpen;
		if (this.diagnosticoDropdownOpen) {
			this.scheduleDiagnosticoDropdownDirectionUpdate();
		} else {
			this.diagnosticoDropdownOpenUp = false;
		}
	}

	selectDiagnostico(diagnostico: Diagnostico) {
		this.diagnosticoSelecionadoId = diagnostico.id;
		this.diagnosticoSearchTerm = `${diagnostico.cid} - ${diagnostico.nome}`;
		this.diagnosticoDropdownOpen = false;
		this.diagnosticoDropdownOpenUp = false;
	}

	get diagnosticosFiltrados(): Diagnostico[] {
		const term = this.normalizeSearch(this.diagnosticoSearchTerm);
		let list = this.listaDiagnosticos || [];
		if (term.length >= 2) {
			list = list.filter(d => {
				const nome = this.normalizeSearch(d.nome || '');
				const cid = this.normalizeSearch(d.cid || '');
				return nome.includes(term) || cid.includes(term);
			});
		} else {
			list = list.slice(0, 50);
		}
		return list.slice(0, 200);
	}

	getDiagnosticoLabel(): string {
		if (!this.diagnosticoSelecionadoId) return 'Selecione o CID-10/11';
		const item = this.listaDiagnosticos.find(d => d.id === this.diagnosticoSelecionadoId);
		if (!item) return 'Selecione o CID-10/11';
		return `${item.cid} - ${item.nome}`;
	}

	private normalizeSearch(value: string): string {
		return (value || '')
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.trim();
	}

	private scheduleDiagnosticoDropdownDirectionUpdate(): void {
		requestAnimationFrame(() => this.updateDiagnosticoDropdownDirection());
	}

	private updateDiagnosticoDropdownDirection(): void {
		const host = this.diagnosticoDropdownRef?.nativeElement as HTMLElement | undefined;
		if (!host) return;
		const trigger = host.querySelector('.dropdown-trigger') as HTMLElement | null;
		const menu = host.querySelector('.dropdown-menu-custom') as HTMLElement | null;
		if (!trigger || !menu) return;
		const rect = trigger.getBoundingClientRect();
		const menuHeight = menu.offsetHeight || Math.min(menu.scrollHeight, 360);
		const spaceBelow = window.innerHeight - rect.bottom;
		const spaceAbove = rect.top;
		this.diagnosticoDropdownOpenUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;
	}

	get fichaQuestionsAtivas(): FichaQuestion[] {
		const tipo = (this.aluno?.tipoAluno || '').toUpperCase() as 'TECNICO' | 'GRADUACAO';
		return this.fichaQuestions.filter(q => !q.applicableTo || q.applicableTo.includes(tipo));
	}

	private carregarCursosDisponiveis(): void {
		this.cursoService.findAll().subscribe({
			next: (cursos) => {
				this.cursosDisponiveis = (cursos || []).map(c => c.nome).filter(Boolean).sort((a, b) => a.localeCompare(b));
			},
			error: () => {
				this.cursosDisponiveis = [];
			}
		});
	}

	private carregarFichaAcompanhamento(alunoId: number): void {
		this.fichaCarregando = true;
		this.alunoService.getFichaAcompanhamento(alunoId).subscribe({
			next: (ficha) => {
				if (!ficha?.respostasJson) {
					this.fichaRespostas = {};
					this.fichaConsentimentoLgpd = false;
					this.fichaCarregando = false;
					return;
				}
				try {
					this.fichaRespostas = JSON.parse(ficha.respostasJson) || {};
				} catch {
					this.fichaRespostas = {};
				}
				this.fichaConsentimentoLgpd = !!ficha.consentimentoLgpd;
				this.fichaCarregando = false;
			},
			error: () => {
				this.fichaRespostas = {};
				this.fichaConsentimentoLgpd = false;
				this.fichaCarregando = false;
			}
		});
	}

	private carregarHistoricoFicha(alunoId: number): void {
		this.alunoService.getHistoricoFichaAcompanhamento(alunoId).subscribe({
			next: (historico) => this.fichaHistorico = historico || [],
			error: () => this.fichaHistorico = []
		});
	}

	onArquivoFichaSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		this.arquivoFichaLaudo = input.files?.[0] || null;
	}

	toggleFichaMultiOption(key: string, option: string): void {
		const atual = Array.isArray(this.fichaRespostas[key]) ? [...this.fichaRespostas[key]] : [];
		const idx = atual.indexOf(option);
		if (idx >= 0) atual.splice(idx, 1);
		else atual.push(option);
		this.fichaRespostas[key] = atual;
	}

	getCursoPreferenciasOrdenadas(): string[] {
		const atual = this.fichaRespostas['opcoesCursoProcesso'];
		return Array.isArray(atual) ? [...atual] : [];
	}

	toggleFichaScaleDropdown(key: string, event: Event): void {
		event.stopPropagation();
		this.fichaScaleDropdownOpenKey = this.fichaScaleDropdownOpenKey === key ? null : key;
	}

	selecionarFichaScale(key: string, value: number | null): void {
		this.fichaRespostas[key] = value;
		this.fichaScaleDropdownOpenKey = null;
	}

	getFichaScaleLabel(key: string): string {
		const value = this.fichaRespostas[key];
		if (value === null || value === undefined || value === '') return 'Não responder';
		return String(value);
	}

	getCursosDisponiveisParaPreferencia(): string[] {
		const selecionadas = this.getCursoPreferenciasOrdenadas();
		return this.cursosDisponiveis.filter(curso => !selecionadas.includes(curso));
	}

	adicionarCursoPreferencia(): void {
		const curso = this.fichaCursoPreferenciaSelecionada;
		if (!curso) return;

		const atual = this.getCursoPreferenciasOrdenadas();
		if (atual.includes(curso)) {
			this.fichaCursoPreferenciaSelecionada = '';
			return;
		}

		atual.push(curso);
		this.fichaRespostas['opcoesCursoProcesso'] = atual;
		this.fichaCursoPreferenciaSelecionada = '';
	}

	removerCursoPreferencia(index: number): void {
		const atual = this.getCursoPreferenciasOrdenadas();
		if (index < 0 || index >= atual.length) return;
		atual.splice(index, 1);
		this.fichaRespostas['opcoesCursoProcesso'] = atual;
	}

	moverCursoPreferencia(index: number, direcao: 'up' | 'down'): void {
		const atual = this.getCursoPreferenciasOrdenadas();
		if (atual.length < 2) return;

		const destino = direcao === 'up' ? index - 1 : index + 1;
		if (destino < 0 || destino >= atual.length) return;

		const item = atual[index];
		atual[index] = atual[destino];
		atual[destino] = item;
		this.fichaRespostas['opcoesCursoProcesso'] = atual;
	}

	onFichaTextChanged(key: string, value: string): void {
		if (!this.isFichaPhoneField(key)) {
			this.fichaRespostas[key] = value;
			return;
		}

		this.fichaRespostas[key] = this.formatPhoneValue(value);
	}

	private isFichaPhoneField(key: string): boolean {
		return [
			'responsavel1Telefone',
			'responsavel2Telefone',
			'companheiroTelefone'
		].includes(key);
	}

	private formatPhoneValue(value: string): string {
		const digits = (value || '').replace(/\D/g, '').slice(0, 11);
		if (digits.length <= 2) return digits;
		const ddd = digits.slice(0, 2);
		const rest = digits.slice(2);

		if (rest.length <= 4) {
			return `(${ddd}) ${rest}`;
		}

		if (rest.length <= 8) {
			return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
		}

		return `(${ddd}) ${rest.slice(0, 1)} ${rest.slice(1, 5)}-${rest.slice(5)}`;
	}

	isFichaOptionSelected(key: string, option: string): boolean {
		const atual = this.fichaRespostas[key];
		return Array.isArray(atual) && atual.includes(option);
	}

	salvarFichaAcompanhamento(): void {
		if (!this.aluno?.id) return;
		const alunoId = this.aluno.id;
		if (!this.fichaConsentimentoLgpd) {
			this.toastService.show('É necessário autorizar o tratamento de dados (LGPD) para salvar a ficha.', 'warning');
			return;
		}

		this.fichaSalvando = true;
		const payload = {
			respostasJson: JSON.stringify(this.fichaRespostas || {}),
			consentimentoLgpd: this.fichaConsentimentoLgpd
		};

		this.alunoService.salvarFichaAcompanhamento(alunoId, payload).subscribe({
			next: () => {
				if (!this.arquivoFichaLaudo) {
					this.toastService.show('Ficha de acompanhamento salva com sucesso.', 'success');
					this.fichaSalvando = false;
					this.carregarHistoricoFicha(this.aluno!.id!);
					return;
				}

				const dadosLaudo = {
					alunoId,
					titulo: 'LAUDO_MEDICO',
					descricao: 'Documento enviado pela Ficha de Acompanhamento Individual.',
					dataEmissao: new Date().toISOString().split('T')[0]
				};

				this.laudoService.upload(this.arquivoFichaLaudo, dadosLaudo).subscribe({
					next: () => {
						this.toastService.show('Ficha salva e documentação anexada com sucesso.', 'success');
						this.arquivoFichaLaudo = null;
						this.fichaSalvando = false;
						this.carregarHistoricoFicha(alunoId);
						this.carregarAluno(alunoId);
					},
					error: () => {
						this.toastService.show('Ficha salva, mas houve erro ao anexar a documentação.', 'warning');
						this.fichaSalvando = false;
						this.carregarHistoricoFicha(alunoId);
					}
				});
			},
			error: () => {
				this.fichaSalvando = false;
				this.toastService.show('Erro ao salvar ficha de acompanhamento.', 'danger');
			}
		});
	}

	imprimirFichaAcompanhamento(fichaId?: number): void {
		if (!this.aluno?.id) return;
		this.alunoService.downloadFichaAcompanhamentoPdf(this.aluno.id, fichaId).subscribe({
			next: (blob) => {
				const fileURL = URL.createObjectURL(blob);
				window.open(fileURL, '_blank');
				setTimeout(() => URL.revokeObjectURL(fileURL), 1500);
			},
			error: () => this.toastService.show('Erro ao gerar PDF da ficha de acompanhamento.', 'danger')
		});
	}

	abrirModalFichaAcompanhamento(): void {
		this.abrirModal('modalFichaAcompanhamento');
	}

	getFichaQuestionLabel(q: FichaQuestion): string {
		if (q.key === 'opcoesCursoProcesso') {
			return `No momento da inscrição para o processo seletivo (${this.anoAtual}), adicione e ordene as opções de curso por prioridade (1ª opção, 2ª opção, etc.)`;
		}
		return q.label;
	}
  get laudos() { return this.aluno?.laudos || []; }
  get peis() { return this.aluno?.planosPei || []; }
  get totalLaudos() { return this.laudos.filter((doc: any) => doc.status !== 'CANCELADO').length; }
  get totalPeis() { return this.peis.filter((pei: any) => pei.status !== 'CANCELADO').length; }
	mascararNome(nome: string | undefined): string { if (!nome) return ''; const partes = nome.trim().split(/\s+/); return partes.map(parte => { if (parte.length <= 2) return parte.charAt(0) + '*'; return parte.charAt(0) + '*'.repeat(parte.length - 1); }).join(' '); }

	getAlunoSlug(): string {
		return this.aluno ? buildIdSlug(this.aluno.id!, this.aluno.nome) : '';
	}
}
