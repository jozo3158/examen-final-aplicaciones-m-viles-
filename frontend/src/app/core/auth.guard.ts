import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionService } from './sesion.service';

/** Guard funcional: sin sesion valida redirige al login. */
export const authGuard: CanActivateFn = async () => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  await sesion.cargar();
  return sesion.haySesion() ? true : router.createUrlTree(['/login']);
};
