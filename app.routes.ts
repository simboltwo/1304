import { Routes } from '@angular/router';

// LOGIN & LAYOUT
import { LoginComponent } from './pages/login/login';
import { InicioComponent } from './pages/inicio/inicio';
import { LayoutComponent } from './layout/layout';
import { PerfilComponent } from './pages/perfil/perfil';

// USUÁRIOS
import { UsuarioListComponent } from './pages/usuarios/usuario-list/usuario-list';
import { UsuarioFormComponent } from './pages/usuarios/usuario-form/usuario-form';

// ALUNOS & PEI
import { AlunoListComponent } from './pages/alunos/aluno-list/aluno-list';
import { AlunoFormComponent } from './pages/alunos/aluno-form/aluno-form';
import { AlunoDetalheComponent } from './pages/alunos/aluno-detalhe/aluno-detalhe';
import { PeiFormComponent } from './pages/pei/pei-form/pei-form';

// ATENDIMENTOS
import { AtendimentoListComponent } from './pages/atendimentos/atendimento-list/atendimento-list';
import { AtendimentoDetalheComponent } from './pages/atendimentos/atendimento-detalhe/atendimento-detalhe';
import { AtendimentoFormComponent } from './pages/atendimentos/atendimento-form/atendimento-form';
import { AtendimentoRealizacaoComponent } from './pages/atendimentos/atendimento-realizacao/atendimento-realizacao';

// TURMAS
import { TurmaListComponent } from './pages/turmas/turma-list/turma-list';
import { TurmaFormComponent } from './pages/turmas/turma-form/turma-form';
import { TurmaDetalheComponent } from './pages/turmas/turma-detalhe/turma-detalhe';

// GESTÃO
import { GestaoComponent } from './pages/gestao/gestao';

// DIAGNÓSTICOS
import { DiagnosticoListComponent } from './pages/diagnosticos/diagnostico-list/diagnostico-list';
import { DiagnosticoFormComponent } from './pages/diagnosticos/diagnostico-form/diagnostico-form';

// TIPOS DE ATENDIMENTO
import { TipoAtendimentoListComponent } from './pages/tipos-atendimento/tipo-atendimento-list/tipo-atendimento-list';
import { TipoAtendimentoFormComponent } from './pages/tipos-atendimento/tipo-atendimento-form/tipo-atendimento-form';

// CURSOS
import { CursoListComponent } from './pages/cursos/curso-list/curso-list';
import { CursoFormComponent } from './pages/cursos/curso-form/curso-form';
import { CursoDetalheComponent } from './pages/cursos/curso-detalhe/curso-detalhe';

// GUARD
import { AuthGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    title: 'Login - NAAPI-TM'
  },

  {
    path: '',
    component: LayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },

      {
        path: 'inicio',
        component: InicioComponent,
        title: 'Início - NAAPI-TM'
      },
      { path: 'perfil', loadComponent: () => import('./pages/perfil/perfil').then(m => m.PerfilComponent) },

      // ALUNOS
      {
        path: 'alunos',
        children: [
            { path: '', component: AlunoListComponent, title: 'Lista de Alunos' },
            { path: 'novo', component: AlunoFormComponent, title: 'Novo Aluno' },
            { path: ':alunoId/pei/novo', component: PeiFormComponent, title: 'Novo PEI' },
            { path: ':alunoId/pei/:id', component: PeiFormComponent, title: 'PEI' },
            { path: ':id/editar', component: AlunoFormComponent, title: 'Editar Aluno' },
            { path: ':id', component: AlunoDetalheComponent, title: 'Detalhes do Aluno' }
        ]
      },

      // ATENDIMENTOS
      {
        path: 'atendimentos',
        data: { roles: ['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO', 'CARGO_ESTAGIARIO', 'CARGO_COORDENADOR_CURSO'] },
        children: [
          { path: '', component: AtendimentoListComponent, title: 'Atendimentos' },
          { path: 'novo', component: AtendimentoFormComponent, title: 'Novo Agendamento' },
          { path: ':id/editar', component: AtendimentoFormComponent, title: 'Editar Agendamento' },
          { path: ':id/realizar', component: AtendimentoRealizacaoComponent, title: 'Registrar Realização' },
          { path: ':id', component: AtendimentoDetalheComponent, title: 'Detalhes do Atendimento' }
        ]
      },

      // TURMAS
      {
        path: 'turmas',
        children: [
          { path: '', component: TurmaListComponent, title: 'Turmas' },
          { path: 'nova', component: TurmaFormComponent, title: 'Nova Turma' },
          { path: ':id/editar', component: TurmaFormComponent, title: 'Editar Turma' },
          { path: ':id', component: TurmaDetalheComponent, title: 'Detalhes da Turma' }
        ]
      },

      // USUÁRIOS
      {
        path: 'usuarios',
        data: { roles: ['CARGO_COORDENADOR_NAAPI'] },
        children: [
          { path: '', component: UsuarioListComponent, title: 'Gestão de Usuários' },
          { path: 'novo', component: UsuarioFormComponent, title: 'Novo Usuário' },
          { path: 'editar/:id', component: UsuarioFormComponent, title: 'Editar Usuário' }
        ]
      },

      // PERFIL E GESTÃO
      {
        path: 'perfil',
        component: PerfilComponent,
        title: 'Perfil do Usuário'
      },
      {
        path: 'gestao',
        component: GestaoComponent,
        title: 'Gestão Administrativa',
        data: { roles: ['CARGO_COORDENADOR_NAAPI', 'CARGO_ADMIN', 'CARGO_TECNICO', 'CARGO_ESTAGIARIO'] }
      },

      // DIAGNÓSTICOS
      {
        path: 'diagnosticos',
        data: { roles: ['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO', 'CARGO_ADMIN', 'CARGO_ESTAGIARIO'] },
        children: [
          { path: '', component: DiagnosticoListComponent, title: 'Catálogo de Diagnósticos' },
          { path: 'novo', component: DiagnosticoFormComponent, title: 'Novo Diagnóstico' },
          { path: 'editar/:id', component: DiagnosticoFormComponent, title: 'Editar Diagnóstico' }
        ]
      },

      // TIPOS DE ATENDIMENTO
      {
        path: 'tipos-atendimento',
        data: { roles: ['CARGO_COORDENADOR_NAAPI', 'CARGO_TECNICO', 'CARGO_ADMIN'] },
        children: [
          { path: '', component: TipoAtendimentoListComponent, title: 'Tipos de Atendimento' },
          { path: 'novo', component: TipoAtendimentoFormComponent, title: 'Nova Modalidade' },
          { path: 'editar/:id', component: TipoAtendimentoFormComponent, title: 'Editar Modalidade' }
        ]
      },

      // CURSOS
      {
        path: 'cursos',
        children: [
          { path: '', component: CursoListComponent },
          { path: 'novo', component: CursoFormComponent },
          { path: 'editar/:id', component: CursoFormComponent },
          { path: ':idCurso/turmas', component: TurmaListComponent },
          { path: ':id', component: CursoDetalheComponent }
        ]
      },
    ]
  },

  { path: '**', redirectTo: 'login' }
];
