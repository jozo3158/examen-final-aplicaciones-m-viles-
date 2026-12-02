# InspectaApp

Sistema de inspecciones con evidencia fotográfica — Evaluación Parcial II, Desarrollo de Aplicaciones Móviles.

- **Alumno:** Jozsef Miguel Ramirez Najarro — carné 202401635 (últimos 4 dígitos: **1635**)
- **Catedrático:** Ing. Rigoberto González Arizandieta
- **Universidad Da Vinci de Guatemala**

## Estructura

| Carpeta | Contenido |
|---|---|
| `frontend/` | App híbrida Ionic + Angular (standalone) + Capacitor (plataforma Android en `frontend/android`) |
| `backend/`  | API REST propia en Node.js + Express + SQLite |

## Backend

API en `http://jozsef.aplicacionesweb2026.com:3001` (instancia EC2, puerto 3001, PM2).

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/login` | Valida credenciales y devuelve JWT |
| GET / PUT | `/perfil` | Datos del perfil / actualización |
| GET | `/tipos-inspeccion` | Catálogo (5 tipos) |
| POST | `/inspecciones` | Crea inspección con fotos y genera `INS-1635-NNN` |
| GET | `/inspecciones?estado=` | Lista del usuario (filtro opcional) |
| GET / DELETE | `/inspecciones/:id` | Detalle / eliminación (solo si es del usuario) |

Códigos HTTP: 401 (sin token o token inválido), 403 (inspección de otro usuario), 404 (no existe), 422 (validación).
Base de datos SQLite con tablas `usuarios`, `tipos_inspeccion`, `inspecciones` y `fotografias` (relaciones con claves foráneas).
El correlativo `NNN` es único por usuario y lo genera el servidor. Las fotos se guardan como archivos y se sirven por URL (`/uploads/...`).

Usuario de prueba: `jozsef@inspecta.com` / `Inspecta2026`.

### Decisión: fotos en base64 (y no multipart)
Las fotografías viajan como **base64 dentro del JSON** de `POST /inspecciones`. Motivos:
1. La inspección completa (datos + 1 a 3 fotos) se envía en **una sola petición atómica**: o se guarda todo o no se guarda nada.
2. El formulario reactivo ya maneja las fotos como un `FormControl<string[]>`, así que la validación (mínimo 1, máximo 3, Crítica = 2) es la misma que el envío.
3. Se evita armar `FormData` y un middleware extra (multer); el interceptor sigue enviando JSON con el token.
4. El costo (~33 % más de tamaño) se compensa optimizando en la cámara: `quality: 60` y `width/height: 1024`, de modo que cada foto pesa unos cientos de KB. El servidor decodifica y guarda el JPG en disco.

## App

- Standalone components con rutas `loadComponent`, sin NgModules.
- Login y Perfil con **template-driven forms** (`ngModel`, `#campo="ngModel"`, `ngForm`).
- Inspección con **Typed Reactive Forms** (`FormBuilder`), validadores personalizados de control (`fechaNoFutura`, `fotosEntre`) y de grupo (`seguimientoPosterior`, `criticaDosFotos`) y validación condicional con `valueChanges` + `updateValueAndValidity()`.
- `@capacitor/camera` con permisos, vista previa, eliminar/retomar y optimización; `@capacitor/preferences` para el token.
- `HttpInterceptor` funcional (token + cierre de sesión ante 401), `CanActivateFn` como guard, servicios separados (`ApiService`, `SesionService`, `CamaraService`, `UiService`).
- Personalización: código `INS-1635-NNN`, barra superior con nombre + 1635, color primario verde azulado en `variables.scss`, tipos de inspección desde el backend.

## Ejecutar

```bash
# Backend
cd backend && npm install && npm start      # puerto 3001
npm test                                    # pruebas de integración

# App
cd frontend && npm install
npx ng build && npx cap sync android
cd android && ./gradlew assembleDebug       # APK en app/build/outputs/apk/debug/
```
