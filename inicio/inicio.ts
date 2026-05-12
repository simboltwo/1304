import { Component, OnInit, AfterViewInit, HostListener, inject, NgZone, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService, GraficoDados } from '../../core/services/dashboard';
import { AuthService } from '../../core/services/auth';
import { AlunoService } from '../../core/services/aluno';
import { AlunoVitrineComponent } from './aluno-vitrine/aluno-vitrine';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
@Component({ selector: 'app-inicio', standalone: true, imports: [CommonModule, RouterLink, AlunoVitrineComponent], templateUrl: './inicio.html', styleUrls: ['./inicio.scss']})
export class InicioComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('scrollSection') scrollSection!: ElementRef;
  @ViewChild('statsSection') statsSection!: ElementRef;
  @ViewChild('chartsSection') chartsSection!: ElementRef;
  private dashboardService = inject(DashboardService);
  private alunoService = inject(AlunoService);
  private authService = inject(AuthService);
  private ngZone = inject(NgZone);
  private intersectionObserver?: IntersectionObserver;
  private statsTimer: ReturnType<typeof setInterval> | null = null;
  private revealTimer: ReturnType<typeof setTimeout> | null = null;
  usuarioNome = 'Colega';
  dataExtenso = '';
  tituloGraficoCursos = 'CURSOS EM ACOMPANHAMENTO';
  mouseX = 0;
  mouseY = 0;
  slideAtivo = 0;
  slideOpacity = 1;
  activeStatIndex = 0;
  statsVisible = false;
  chartsVisible = false;
  isProfessor = false;
  realStats = { atendimentosHoje: 0, alunosEmAcompanhamento: 0, atendimentosRealizados: 0, atendimentosPendentes: 0 };
  displayStats = { atendimentosHoje: 0, alunosEmAcompanhamento: 0, atendimentosRealizados: 0, atendimentosPendentes: 0 };
  cursosChartData: GraficoDados[] = [];
  diagnosticosChartData: GraficoDados[] = [];
  totalDiagnosticos = 0;
  donutSegments: any[] = [];
  hoveredSegment: any = null;
  alunosVitrine: any[] = [];
  chartColors = ['#052849', '#094176','#31597f', '#486e92', '#61819f', '#c5daed', '#ddebf8'];
  slides = [
    { titulo: 'NAAPI EM AÇÃO', descricao: 'Acessibilidade, Apoio, Suporte Técnico, Acolhimento e Inclusão.', link: '/atendimentos', linkTexto: 'Ver Agenda' },
    { titulo: 'ACOMPANHAMENTO INTEGRAL', descricao: 'Gestão de Planos de Ensino Individualizados (PEI) e Suporte Contínuo aos Discentes.', link: '/alunos', linkTexto: 'Ver Alunos' },
    { titulo: 'INTELIGÊNCIA E DADOS', descricao: 'Indicadores Precisos para embasar Políticas de Inclusão e melhoria da Qualidade de Vida Acadêmica.', link: null, linkTexto: null } ];
  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) { this.mouseX = event.clientX; this.mouseY = event.clientY; }
  get statsCards() {
    return [
      { label: 'ATENDIMENTOS HOJE', value: this.displayStats.atendimentosHoje, color: '#1d1d1f', icon: 'bi-calendar-check', desc: 'Agendamentos previstos para o dia.' },
      { label: 'EM ACOMPANHAMENTO', value: this.displayStats.alunosEmAcompanhamento, color: '#0066cc', icon: 'bi-people', desc: 'Alunos ativos recebendo suporte.' },
      { label: 'REALIZADOS (TOTAL)', value: this.displayStats.atendimentosRealizados, color: '#34c759', icon: 'bi-check2-circle', desc: 'Atendimentos concluídos com sucesso.' },
      { label: 'PENDÊNCIAS', value: this.displayStats.atendimentosPendentes, color: '#ff9500', icon: 'bi-clock-history', desc: 'Aguardando ação ou confirmação.' } ]; }
  get donutCenterLabel() { return this.hoveredSegment ? this.hoveredSegment.label : 'Total'; }
  get donutCenterValue() { return this.hoveredSegment ? this.hoveredSegment.value : this.totalDiagnosticos; }
  ngOnInit() {
    const data = new Date();
    this.dataExtenso = data.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    this.dataExtenso = this.dataExtenso.charAt(0).toUpperCase() + this.dataExtenso.slice(1);
    const user = this.authService.getUser();
    if (user) {
      this.usuarioNome = user.nome?.split(' ')[0] || 'Servidor';
      const isCoordCurso = this.authService.hasRole('CARGO_COORDENADOR_CURSO');
      const isGlobal = this.authService.hasAnyRole(['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO']);
      this.isProfessor = this.authService.hasRole('CARGO_PROFESSOR') && !this.authService.hasAnyRole(['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO']);
      if (isCoordCurso && !isGlobal) { this.tituloGraficoCursos = 'MEU CURSO (INDICADORES)'; } } this.carregarDados(); }
  ngAfterViewInit() { this.setupIntersectionObserver();
    this.revealTimer = setTimeout(() => { this.ngZone.run(() => { this.statsVisible = true; this.chartsVisible = true; this.animateNumbers(); }); }, 500); }

  ngOnDestroy() {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
    }
    if (this.statsTimer) {
      clearInterval(this.statsTimer);
    }
    if (this.revealTimer) {
      clearTimeout(this.revealTimer);
    }
  }
  private setupIntersectionObserver() { const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) { this.ngZone.run(() => {
            if (entry.target === this.statsSection?.nativeElement) { this.statsVisible = true; this.animateNumbers(); }
            if (entry.target === this.chartsSection?.nativeElement) { this.chartsVisible = true; } }); } }); }, { threshold: 0.1 });
    this.intersectionObserver = observer;
    if (this.statsSection) observer.observe(this.statsSection.nativeElement);
    if (this.chartsSection) observer.observe(this.chartsSection.nativeElement); }
  @HostListener('window:scroll', [])
  onWindowScroll() { this.ngZone.run(() => { if (this.scrollSection) { const rect = this.scrollSection.nativeElement.getBoundingClientRect();
        const scrollRange = rect.height - window.innerHeight;
        const effectiveRange = scrollRange > 0 ? scrollRange : 1;
        const progress = Math.max(0, Math.min(1, -rect.top / effectiveRange));
        this.slideAtivo = Math.min(Math.floor(progress * this.slides.length), this.slides.length - 1);
        this.slideOpacity = progress > 0.95 ? 1 - (progress - 0.95) * 20 : 1; }
      if (this.statsSection) { const rect = this.statsSection.nativeElement.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        if (rect.top <= 0 && rect.bottom >= viewportHeight) { const scrollRange = rect.height - viewportHeight;
          const effectiveRange = scrollRange > 0 ? scrollRange : 1;
          const progress = Math.max(0, Math.min(1, -rect.top / effectiveRange));
          const totalStats = this.statsCards.length;
          this.activeStatIndex = Math.min(Math.floor(progress * totalStats), totalStats - 1); } } }); }
  animateNumbers() { const duration = 2000;
    const steps = 50;
    const interval = duration / steps;
    let currentStep = 0;
    if (this.statsTimer) {
      clearInterval(this.statsTimer);
    }
    this.statsTimer = setInterval(() => { currentStep++;
      const progress = currentStep / steps;
      const ease = 1 - Math.pow(1 - progress, 3);
      this.displayStats.atendimentosHoje = Math.round(this.realStats.atendimentosHoje * ease);
      this.displayStats.alunosEmAcompanhamento = Math.round(this.realStats.alunosEmAcompanhamento * ease);
      this.displayStats.atendimentosRealizados = Math.round(this.realStats.atendimentosRealizados * ease);
      this.displayStats.atendimentosPendentes = Math.round(this.realStats.atendimentosPendentes * ease);
      if (currentStep >= steps) { if (this.statsTimer) { clearInterval(this.statsTimer); } this.displayStats = { ...this.realStats }; } }, interval); }
  getBarPercentage(v: number) { if (!this.cursosChartData || this.cursosChartData.length === 0) return '0%';
    const max = Math.max(...this.cursosChartData.map(c => c.valor), 1);
    const percent = (v / max * 100);
    return Math.max(percent, 2) + '%'; }
  carregarDados() { forkJoin({
      stats: this.dashboardService.getStats().pipe(catchError(() => of({ atendimentosHoje: 0, alunosEmAcompanhamento: 0, atendimentosRealizados: 0, atendimentosPendentes: 0 }))),
      cursos: this.dashboardService.getGraficoCursosEmAcompanhamento().pipe(catchError(() => of([]))),
      diagnosticos: this.dashboardService.getGraficoDiagnosticos().pipe(catchError(() => of([]))),
      listaAlunos: this.alunoService.findAll().pipe(catchError(() => of([]))) }).subscribe({
      next: (res: any) => { this.realStats = res.stats;
        if (this.statsVisible) this.animateNumbers();
        this.cursosChartData = (res.cursos || []).slice(0, 5);
        this.diagnosticosChartData = (res.diagnosticos || []).slice(0, 6);
        this.totalDiagnosticos = this.diagnosticosChartData.reduce((a: number, b: any) => a + (Number(b.valor) || 0), 0);
        const todosAlunos = res.listaAlunos || [];
        this.alunosVitrine = todosAlunos
          .filter((a: any) => { const isPrioridadeAlta = a.prioridade === 'ALTA';
            const statusNormalizado = (a.status || '').toUpperCase();
            const isAtivo = !['CANCELADO', 'TRANCADO', 'EGRESSO'].includes(statusNormalizado);
            return isPrioridadeAlta && isAtivo; })
          .slice(0, 8);
        this.buildDonutSvg(); },
      error: (err) => console.error('Erro dashboard:', err) }); }
  private buildDonutSvg() { if (this.totalDiagnosticos === 0) return;
    let accumulatedPercent = 0;
    this.donutSegments = this.diagnosticosChartData.map((item, i) => { const percent = (item.valor / this.totalDiagnosticos) * 100;
      const segment = { label: item.nome,
        value: item.valor,
        color: this.chartColors[i % this.chartColors.length],
        dashArray: `${percent} ${100 - percent}`,
        dashOffset: -accumulatedPercent };
      accumulatedPercent += percent;
      return segment; }); } }
