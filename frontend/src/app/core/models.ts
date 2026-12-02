export type Estado = 'Conforme' | 'No conforme';
export type Severidad = 'Baja' | 'Media' | 'Alta' | 'Crítica';

export interface ApiRespuesta<T> { success: boolean; message: string; data: T; errores?: Record<string, string>; }

export interface Perfil {
  id: number; email: string; nombre: string; telefono: string; cargo: string; zona: string; carne?: string;
}
export interface LoginData { token: string; usuario: Perfil; carne: string; }
export interface TipoInspeccion { id: number; nombre: string; descripcion: string; }
export interface Foto { id: number; url: string; }

export interface Inspeccion {
  id: number; codigo: string; sitio: string; tipoId: number; tipo: string; fecha: string;
  estado: Estado; severidad: Severidad | null; observaciones: string;
  requiereSeguimiento: boolean; fechaSeguimiento: string | null; creadaEn: string; fotos: Foto[];
}
export interface NuevaInspeccion {
  sitio: string; tipoId: number; fecha: string; estado: Estado; severidad: Severidad | null;
  observaciones: string; requiereSeguimiento: boolean; fechaSeguimiento: string | null; fotos: string[];
}
