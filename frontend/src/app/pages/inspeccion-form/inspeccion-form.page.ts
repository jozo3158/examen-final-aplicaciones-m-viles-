import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AlertController, IonBackButton, IonButton, IonButtons, IonContent, IonDatetime, IonDatetimeButton, IonHeader,
  IonIcon, IonInput, IonItem, IonLabel, IonModal, IonNote, IonRadio, IonRadioGroup, IonSelect, IonSelectOption,
  IonTextarea, IonTitle, IonToggle, IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { camera, closeCircle, refresh } from 'ionicons/icons';
import { ApiService, mensajeError } from '../../core/api.service';
import { CamaraService, PermisoCamaraError } from '../../core/camara.service';
import { Estado, Severidad, TipoInspeccion } from '../../core/models';
import { UiService } from '../../core/ui.service';
import { criticaDosFotos, fechaNoFutura, fotosEntre, hoyISO, seguimientoPosterior } from '../../core/validadores';

@Component({
  selector: 'app-inspeccion-form',
  templateUrl: 'inspeccion-form.page.html',
  styleUrls: ['inspeccion-form.page.scss'],
  imports: [
    ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonItem, IonInput,
    IonSelect, IonSelectOption, IonDatetime, IonDatetimeButton, IonModal, IonRadioGroup, IonRadio, IonTextarea,
    IonToggle, IonButton, IonIcon, IonNote, IonLabel,
  ],
})
export class InspeccionFormPage implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private camara = inject(CamaraService);
  private router = inject(Router);
  private ui = inject(UiService);
  private alertCtrl = inject(AlertController);

  readonly tipos = signal<TipoInspeccion[]>([]);
  readonly severidades: Severidad[] = ['Baja', 'Media', 'Alta', 'Crítica'];
  readonly hoy = hoyISO();
  readonly maxFotos = 3;
  guardando = false;

  // Typed Reactive Form
  form = this.fb.group(
    {
      sitio: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(5), Validators.maxLength(60)]),
      tipoId: this.fb.control<number | null>(null, Validators.required),
      fecha: this.fb.nonNullable.control(hoyISO(), [Validators.required, fechaNoFutura]),
      estado: this.fb.control<Estado | null>(null, Validators.required),
      severidad: this.fb.control<Severidad | null>(null),
      observaciones: this.fb.nonNullable.control(''),
      requiereSeguimiento: this.fb.nonNullable.control(false),
      fechaSeguimiento: this.fb.control<string | null>(null),
      fotos: this.fb.nonNullable.control<string[]>([], fotosEntre(1, 3)),
    },
    { validators: [seguimientoPosterior, criticaDosFotos] },
  );

  constructor() {
    addIcons({ camera, closeCircle, refresh });
  }

  async ngOnInit() {
    // Validacion condicional dinamica segun el estado
    this.form.controls.estado.valueChanges.subscribe(estado => {
      const { severidad, observaciones } = this.form.controls;
      if (estado === 'No conforme') {
        severidad.setValidators(Validators.required);
        observaciones.setValidators([Validators.required, Validators.minLength(20)]);
      } else {
        severidad.clearValidators();
        severidad.setValue(null);
        observaciones.clearValidators();
      }
      severidad.updateValueAndValidity();
      observaciones.updateValueAndValidity();
      this.form.updateValueAndValidity();
    });
    this.form.controls.severidad.valueChanges.subscribe(() => this.form.updateValueAndValidity());

    // Seguimiento opcional: al activarlo se habilita y exige la fecha
    this.form.controls.requiereSeguimiento.valueChanges.subscribe(activo => {
      const c = this.form.controls.fechaSeguimiento;
      if (activo) c.setValidators(Validators.required);
      else { c.clearValidators(); c.setValue(null); }
      c.updateValueAndValidity();
      this.form.updateValueAndValidity();
    });

    // El catalogo de tipos viene del backend
    try {
      this.tipos.set(await this.api.tipos());
    } catch (e) {
      await this.ui.toast(mensajeError(e), 'danger');
    }
  }

  get esNoConforme() { return this.form.controls.estado.value === 'No conforme'; }
  get fotos() { return this.form.controls.fotos.value; }
  fotoSrc(b64: string) { return 'data:image/jpeg;base64,' + b64; }

  /** Mensaje de error de un control, solo si fue tocado o modificado. */
  error(nombre: keyof typeof this.form.controls): string | null {
    const c = this.form.controls[nombre];
    if (!(c.touched || c.dirty) || !c.errors) return null;
    if (c.errors['required']) return 'Este campo es obligatorio';
    if (c.errors['minlength']) return `Mínimo ${c.errors['minlength'].requiredLength} caracteres (lleva ${c.errors['minlength'].actualLength})`;
    if (c.errors['maxlength']) return `Máximo ${c.errors['maxlength'].requiredLength} caracteres`;
    if (c.errors['fechaFutura']) return 'La fecha no puede ser futura';
    if (c.errors['fotosMin']) return 'Agrega al menos 1 fotografía';
    if (c.errors['fotosMax']) return 'Máximo 3 fotografías';
    return 'Valor inválido';
  }
  get errorSeguimiento(): string | null {
    const c = this.form.controls.fechaSeguimiento;
    if (!(c.touched || c.dirty)) return null;
    if (c.errors?.['required']) return 'Selecciona la fecha de seguimiento';
    if (this.form.errors?.['seguimientoAnterior']) return 'Debe ser posterior a la fecha de inspección';
    return null;
  }
  get errorCritica(): string | null {
    return this.form.errors?.['criticaDosFotos'] ? 'Severidad Crítica exige mínimo 2 fotografías' : null;
  }

  // ---------- Camara ----------
  async agregarFoto() {
    if (this.fotos.length >= this.maxFotos) {
      await this.ui.toast('Máximo 3 fotografías por inspección', 'warning');
      return;
    }
    const b64 = await this.capturar();
    if (b64) this.setFotos([...this.fotos, b64]);
  }
  async retomar(i: number) {
    const b64 = await this.capturar();
    if (b64) this.setFotos(this.fotos.map((f, k) => (k === i ? b64 : f)));
  }
  eliminar(i: number) { this.setFotos(this.fotos.filter((_, k) => k !== i)); }

  private setFotos(f: string[]) {
    this.form.controls.fotos.setValue(f);
    this.form.controls.fotos.markAsDirty();
    this.form.updateValueAndValidity();
  }
  private async capturar(): Promise<string | null> {
    try {
      return await this.camara.tomarFoto();
    } catch (e) {
      if (e instanceof PermisoCamaraError) {
        const a = await this.alertCtrl.create({ header: 'Permiso de cámara', message: e.message, buttons: ['Entendido'] });
        await a.present();
      } else {
        await this.ui.toast('No se pudo abrir la cámara', 'danger');
      }
      return null;
    }
  }

  // ---------- Guardar ----------
  async guardar() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando) return;
    const v = this.form.getRawValue();
    this.guardando = true;
    try {
      const creada = await this.ui.conCarga('Guardando inspección...', () =>
        this.api.crearInspeccion({
          sitio: v.sitio.trim(), tipoId: v.tipoId!, fecha: v.fecha.substring(0, 10), estado: v.estado!,
          severidad: v.severidad, observaciones: v.observaciones.trim(), requiereSeguimiento: v.requiereSeguimiento,
          fechaSeguimiento: v.fechaSeguimiento ? v.fechaSeguimiento.substring(0, 10) : null, fotos: v.fotos,
        }),
      );
      const a = await this.alertCtrl.create({
        header: 'Inspección registrada',
        message: `Código generado: ${creada.codigo}`,
        buttons: ['Aceptar'],
      });
      await a.present();
      await this.router.navigateByUrl('/home', { replaceUrl: true });
    } catch (e) {
      await this.ui.toast(mensajeError(e), 'danger', 4000);
    } finally {
      this.guardando = false;
    }
  }
}
