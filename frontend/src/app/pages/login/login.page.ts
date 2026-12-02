import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonInput, IonItem, IonNote } from '@ionic/angular';
import { ApiService, mensajeError } from '../../core/api.service';
import { SesionService } from '../../core/sesion.service';
import { UiService } from '../../core/ui.service';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  imports: [FormsModule, IonContent, IonItem, IonInput, IonButton, IonNote],
})
export class LoginPage {
  private api = inject(ApiService);
  private sesion = inject(SesionService);
  private router = inject(Router);
  private ui = inject(UiService);

  // Modelo del formulario template-driven
  email = '';
  password = '';

  async ingresar() {
    try {
      await this.ui.conCarga('Ingresando...', async () => {
        const r = await this.api.login(this.email.trim(), this.password);
        await this.sesion.iniciar(r.token, r.usuario, r.carne);
      });
      this.password = '';
      await this.router.navigateByUrl('/home', { replaceUrl: true });
    } catch (e) {
      await this.ui.toast(mensajeError(e), 'danger');
    }
  }
}
