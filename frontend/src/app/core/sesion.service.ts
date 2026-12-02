import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Perfil } from './models';

const K_TOKEN = 'inspecta_token';
const K_USUARIO = 'inspecta_usuario';
const K_CARNE = 'inspecta_carne';

/** Guarda la sesion de forma persistente con Capacitor Preferences. */
@Injectable({ providedIn: 'root' })
export class SesionService {
  readonly usuario = signal<Perfil | null>(null);
  readonly carne = signal<string>('1635');
  private token: string | null = null;
  private cargada = false;

  async cargar(): Promise<void> {
    if (this.cargada) return;
    this.token = (await Preferences.get({ key: K_TOKEN })).value;
    const u = (await Preferences.get({ key: K_USUARIO })).value;
    const c = (await Preferences.get({ key: K_CARNE })).value;
    this.usuario.set(u ? JSON.parse(u) : null);
    if (c) this.carne.set(c);
    this.cargada = true;
  }

  getToken(): string | null { return this.token; }
  haySesion(): boolean { return !!this.token; }

  async iniciar(token: string, usuario: Perfil, carne: string): Promise<void> {
    this.token = token;
    this.cargada = true;
    this.usuario.set(usuario);
    this.carne.set(carne);
    await Preferences.set({ key: K_TOKEN, value: token });
    await Preferences.set({ key: K_USUARIO, value: JSON.stringify(usuario) });
    await Preferences.set({ key: K_CARNE, value: carne });
  }

  async actualizarUsuario(u: Perfil): Promise<void> {
    this.usuario.set(u);
    await Preferences.set({ key: K_USUARIO, value: JSON.stringify(u) });
  }

  async cerrar(): Promise<void> {
    this.token = null;
    this.usuario.set(null);
    await Preferences.remove({ key: K_TOKEN });
    await Preferences.remove({ key: K_USUARIO });
  }
}
