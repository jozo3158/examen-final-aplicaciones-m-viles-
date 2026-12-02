import { Injectable, inject } from '@angular/core';
import { LoadingController, ToastController } from '@ionic/angular';

@Injectable({ providedIn: 'root' })
export class UiService {
  private toastCtrl = inject(ToastController);
  private loadingCtrl = inject(LoadingController);

  async toast(mensaje: string, color: 'success' | 'danger' | 'warning' = 'success', duracion = 2500) {
    const t = await this.toastCtrl.create({ message: mensaje, duration: duracion, color, position: 'bottom' });
    await t.present();
  }

  /** Muestra ion-loading mientras dura la tarea. */
  async conCarga<T>(mensaje: string, tarea: () => Promise<T>): Promise<T> {
    const l = await this.loadingCtrl.create({ message: mensaje });
    await l.present();
    try { return await tarea(); } finally { await l.dismiss(); }
  }
}
