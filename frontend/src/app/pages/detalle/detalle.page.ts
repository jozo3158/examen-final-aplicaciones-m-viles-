import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController, IonBackButton, IonButton, IonButtons, IonChip, IonCol, IonContent, IonGrid, IonHeader, IonIcon,
  IonItem, IonLabel, IonList, IonModal, IonRow, IonSpinner, IonTitle, IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { close, trashOutline } from 'ionicons/icons';
import { ApiService, mensajeError } from '../../core/api.service';
import { Inspeccion } from '../../core/models';
import { UiService } from '../../core/ui.service';

@Component({
  selector: 'app-detalle',
  templateUrl: 'detalle.page.html',
  styleUrls: ['detalle.page.scss'],
  imports: [
    IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonButton, IonIcon, IonContent, IonList, IonItem,
    IonLabel, IonChip, IonGrid, IonRow, IonCol, IonModal, IonSpinner,
  ],
})
export class DetallePage implements OnInit {
  /** Parametro de ruta :id (withComponentInputBinding) */
  @Input() id!: string;

  private api = inject(ApiService);
  private router = inject(Router);
  private ui = inject(UiService);
  private alertCtrl = inject(AlertController);

  readonly inspeccion = signal<Inspeccion | null>(null);
  readonly cargando = signal(true);
  readonly fotoAmpliada = signal<string | null>(null);

  constructor() {
    addIcons({ trashOutline, close });
  }

  async ngOnInit() {
    try {
      this.inspeccion.set(await this.api.inspeccion(this.id));
    } catch (e) {
      // Id inexistente (404), ajeno (403) u otro error: avisar y volver al listado
      await this.ui.toast(mensajeError(e), 'danger', 3500);
      await this.router.navigateByUrl('/home', { replaceUrl: true });
    } finally {
      this.cargando.set(false);
    }
  }

  async confirmarEliminar() {
    const i = this.inspeccion();
    if (!i) return;
    const a = await this.alertCtrl.create({
      header: 'Eliminar inspección',
      message: `¿Seguro que deseas eliminar ${i.codigo}? Esta acción no se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => { this.eliminar(i.id); } },
      ],
    });
    await a.present();
  }

  private async eliminar(id: number) {
    try {
      await this.ui.conCarga('Eliminando...', () => this.api.eliminarInspeccion(id));
      await this.ui.toast('Inspección eliminada');
      await this.router.navigateByUrl('/home', { replaceUrl: true });
    } catch (e) {
      await this.ui.toast(mensajeError(e), 'danger');
    }
  }
}
