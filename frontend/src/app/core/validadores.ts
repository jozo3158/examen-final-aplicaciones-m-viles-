import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** YYYY-MM-DD de hoy en hora local. */
export function hoyISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const soloFecha = (v: string) => v.substring(0, 10);

/** Validador de CONTROL: la fecha no puede ser futura. */
export const fechaNoFutura: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  if (!c.value) return null;
  return soloFecha(c.value) > hoyISO() ? { fechaFutura: true } : null;
};

/** Validador de CONTROL: cantidad de fotografias entre min y max. */
export const fotosEntre = (min: number, max: number): ValidatorFn => (c) => {
  const n = (c.value as string[] | null)?.length ?? 0;
  if (n < min) return { fotosMin: { min, actual: n } };
  if (n > max) return { fotosMax: { max, actual: n } };
  return null;
};

/** Validador de GRUPO: la fecha de seguimiento debe ser posterior a la de inspeccion. */
export const seguimientoPosterior: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
  const req = g.get('requiereSeguimiento')?.value;
  const fi = g.get('fecha')?.value as string | null;
  const fs = g.get('fechaSeguimiento')?.value as string | null;
  if (!req || !fi || !fs) return null;
  return soloFecha(fs) > soloFecha(fi) ? null : { seguimientoAnterior: true };
};

/** Validador de GRUPO: severidad Critica exige al menos 2 fotografias. */
export const criticaDosFotos: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
  const sev = g.get('severidad')?.value;
  const estado = g.get('estado')?.value;
  const n = (g.get('fotos')?.value as string[] | null)?.length ?? 0;
  return estado === 'No conforme' && sev === 'Crítica' && n < 2 ? { criticaDosFotos: true } : null;
};
