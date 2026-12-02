import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonInput, IonItem, IonNote, IonTitle, IonToolbar,
} from '@ionic/angular';
import { ApiService, mensajeError } from '../../core/api.service';
import { SesionService } from '../../core/sesion.service';
import { UiService } from '../../core/ui.service';

@Component({
  selector: 'app-perfil',
  templateUrl: 'perfil.page.html',
  imports: [FormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonItem, IonInput, IonButton, IonNote],
})
export class PerfilPage implements OnInit {
  private api = inject(ApiService);
  private sesion = inject(SesionService);
  private router = inject(Router);
  private ui = inject(UiService);

  // Modelo template-driven
  perfil = { nombre: '', telefono: '', cargo: '', zona: '' };
  email = '';

  async ngOnInit() {
    try {
      await this.ui.conCarga('Cargando perfil...', async () => {
        const p = await this.api.perfil();
        this.perfil = { nombre: p.nombre, telefono: p.telefono, cargo: p.cargo, zona: p.zona };
        this.email = p.email;
      });
    } catch (e) {
      await this.ui.toast(mensajeError(e), 'danger');
    }
  }

  async guardar() {
    try {
      const p = await this.ui.conCarga('Guardando...', () => this.api.actualizarPerfil(this.perfil));
      await this.sesion.actualizarUsuario(p);
      await this.ui.toast('Perfil actualizado correctamente');
    } catch (e) {
      await this.ui.toast(mensajeError(e), 'danger');
    }
  }

  async cerrarSesion() {
    await this.sesion.cerrar();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
