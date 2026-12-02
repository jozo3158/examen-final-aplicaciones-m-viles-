import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiRespuesta, Estado, Inspeccion, LoginData, NuevaInspeccion, Perfil, TipoInspeccion } from './models';

/** Convierte cualquier error HTTP en un mensaje legible. */
export function mensajeError(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'No se pudo conectar con el servidor';
    const b = e.error as ApiRespuesta<unknown> | null;
    if (b?.errores) return Object.values(b.errores).join('. ');
    return b?.message ?? `Error ${e.status}`;
  }
  return e instanceof Error ? e.message : 'Ocurrio un error inesperado';
}

/** Servicio unico de acceso al API REST (los componentes no usan HttpClient directamente). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  private async get<T>(ruta: string, params?: HttpParams) {
    return (await firstValueFrom(this.http.get<ApiRespuesta<T>>(this.base + ruta, { params }))).data;
  }

  async login(email: string, password: string) {
    const r = await firstValueFrom(this.http.post<ApiRespuesta<LoginData>>(`${this.base}/auth/login`, { email, password }));
    return r.data;
  }
  perfil() { return this.get<Perfil>('/perfil'); }
  async actualizarPerfil(p: Pick<Perfil, 'nombre' | 'telefono' | 'cargo' | 'zona'>) {
    return (await firstValueFrom(this.http.put<ApiRespuesta<Perfil>>(`${this.base}/perfil`, p))).data;
  }
  tipos() { return this.get<TipoInspeccion[]>('/tipos-inspeccion'); }
  inspecciones(estado?: Estado) {
    return this.get<Inspeccion[]>('/inspecciones', estado ? new HttpParams().set('estado', estado) : undefined);
  }
  inspeccion(id: number | string) { return this.get<Inspeccion>(`/inspecciones/${id}`); }
  async crearInspeccion(d: NuevaInspeccion) {
    return (await firstValueFrom(this.http.post<ApiRespuesta<Inspeccion>>(`${this.base}/inspecciones`, d))).data;
  }
  async eliminarInspeccion(id: number) {
    await firstValueFrom(this.http.delete<ApiRespuesta<null>>(`${this.base}/inspecciones/${id}`));
  }
}
