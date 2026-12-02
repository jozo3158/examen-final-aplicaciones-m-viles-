import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

// Rutas con componentes standalone (carga diferida de cada pagina, sin NgModules)
export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./pages/login/login.page').then(m => m.LoginPage) },
  { path: 'home', canActivate: [authGuard], loadComponent: () => import('./pages/home/home.page').then(m => m.HomePage) },
  { path: 'perfil', canActivate: [authGuard], loadComponent: () => import('./pages/perfil/perfil.page').then(m => m.PerfilPage) },
  { path: 'inspeccion/nueva', canActivate: [authGuard], loadComponent: () => import('./pages/inspeccion-form/inspeccion-form.page').then(m => m.InspeccionFormPage) },
  { path: 'inspeccion/:id', canActivate: [authGuard], loadComponent: () => import('./pages/detalle/detalle.page').then(m => m.DetallePage) },
  { path: '**', redirectTo: 'home' },
];
