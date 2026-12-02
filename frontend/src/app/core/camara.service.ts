import { Injectable } from '@angular/core';
import { Camera, CameraDirection, CameraResultType, CameraSource } from '@capacitor/camera';

export class PermisoCamaraError extends Error {}

@Injectable({ providedIn: 'root' })
export class CamaraService {
  /** Pide permiso (si hace falta) y toma una foto optimizada: calidad 60 y ancho maximo 1024 px. Devuelve base64. */
  async tomarFoto(): Promise<string | null> {
    let permiso = await Camera.checkPermissions();
    if (permiso.camera !== 'granted') {
      permiso = await Camera.requestPermissions({ permissions: ['camera'] });
    }
    if (permiso.camera !== 'granted') {
      throw new PermisoCamaraError('Permiso de camara denegado. Activalo en Ajustes > Aplicaciones > InspectaApp > Permisos.');
    }
    try {
      const foto = await Camera.getPhoto({
        quality: 60,            // reduce la calidad JPEG
        width: 1024,            // reduce las dimensiones
        height: 1024,
        correctOrientation: true,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
        direction: CameraDirection.Rear,
      });
      return foto.base64String ?? null;
    } catch (e) {
      // El usuario cancelo la captura: no es un error
      if (String((e as Error).message).toLowerCase().includes('cancel')) return null;
      throw e;
    }
  }
}
