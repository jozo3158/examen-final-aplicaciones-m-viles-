import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton, IonButtons, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonChip, IonContent,
  IonFab, IonFabButton, IonHeader, IonIcon, IonLabel, IonRefresher, IonRefresherContent, IonSearchbar, IonSegment,
  IonSegmentButton, IonSpinner, IonTitle, IonToolbar, RefresherCustomEvent, SegmentCustomEvent,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, imageOutline, personCircleOutline, clipboardOutline } from 'ionicons/icons';
import { ApiService, mensajeError } from '../../core/api.service';
import { Estado, Inspeccion } from '../../core/models';
import { SesionService } from '../../core/sesion.service';
import { UiService } from '../../core/ui.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonRefresher,
    IonRefresherContent, IonSegment, IonSegmentButton, IonLabel, IonSearchbar, IonCard, IonCardHeader,
    IonCardTitle, IonCardSubtitle, IonCardContent, IonChip, IonFab, IonFabButton, IonSpinner,
  ],
})
export class HomePage {
  private api = inject(ApiService);
  private router = inject(Router);
  private ui = inject(UiService);
  sesion = inject(SesionService);

  readonly cargando = signal(false);
  readonly inspecciones = signal<Inspeccion[]>([]);
  readonly filtro = signal<'todas' | Estado>('todas');
  readonly busqueda = signal('');

  // Busqueda por nombre del sitio o codigo de inspeccion
  readonly visibles = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.inspecciones();
    return this.inspecciones().filter(i => i.sitio.toLowerCase().includes(q) || i.codigo.toLowerCase().includes(q));
  });

  constructor() {
    addIcons({ add, imageOutline, personCircleOutline, clipboardOutline });
  }

  async ionViewWillEnter() {
    await this.sesion.cargar();
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    try {
      const estado = this.filtro() === 'todas' ? undefined : (this.filtro() as Estado);
      this.inspecciones.set(await this.api.inspecciones(estado));
    } catch (e) {
      await this.ui.toast(mensajeError(e), 'danger');
    } finally {
      this.cargando.set(false);
    }
  }

  async cambiarFiltro(ev: SegmentCustomEvent) {
    this.filtro.set(ev.detail.value as 'todas' | Estado);
    await this.cargar();
  }

  async refrescar(ev: RefresherCustomEvent) {
    await this.cargar();
    ev.target.complete();
  }

  buscar(ev: CustomEvent) { this.busqueda.set((ev.detail.value ?? '') as string); }
  abrir(i: Inspeccion) { this.router.navigate(['/inspeccion', i.id]); }
}
