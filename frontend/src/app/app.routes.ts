import type { Routes } from '@angular/router';
import { conSesion, verificado } from './core/guardias';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage) },
  { path: 'registro', loadComponent: () => import('./pages/registro/registro.page').then((m) => m.RegistroPage) },
  {
    path: 'liveness',
    canActivate: [conSesion],
    loadComponent: () => import('./pages/liveness/liveness.page').then((m) => m.LivenessPage),
  },
  {
    path: 'resultado',
    canActivate: [conSesion],
    loadComponent: () => import('./pages/resultado/resultado.page').then((m) => m.ResultadoPage),
  },
  {
    path: 'home',
    canActivate: [verificado],
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
