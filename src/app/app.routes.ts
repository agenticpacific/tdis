import { Routes } from '@angular/router';

const workspace = () =>
  import('./features/workspace/workspace-page').then((module) => module.WorkspacePage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', loadComponent: workspace, data: { page: 'dashboard' } },
  { path: 'map', loadComponent: workspace, data: { page: 'map' } },
  { path: 'titles', loadComponent: workspace, data: { page: 'titles' } },
  {
    path: 'titles/:titleNumber',
    loadComponent: workspace,
    data: { page: 'title-folio' },
  },
  {
    path: 'lodgements/new',
    loadComponent: workspace,
    data: { page: 'lodgement' },
  },
  { path: 'workflow', loadComponent: workspace, data: { page: 'workflow' } },
  {
    path: 'workflow/:dealingId',
    loadComponent: workspace,
    data: { page: 'dealing' },
  },
  { path: 'searches', loadComponent: workspace, data: { page: 'searches' } },
  { path: 'registers', loadComponent: workspace, data: { page: 'registers' } },
  {
    path: 'digitisation',
    loadComponent: workspace,
    data: { page: 'digitisation' },
  },
  { path: 'audit', loadComponent: workspace, data: { page: 'audit' } },
  { path: 'public', loadComponent: workspace, data: { page: 'public' } },
  { path: '**', redirectTo: 'dashboard' },
];
