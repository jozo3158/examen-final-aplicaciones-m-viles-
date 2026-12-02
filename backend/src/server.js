const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { db, DATA_DIR } = require('./db');
const { firmar, requiereToken } = require('./auth');

const CARNE4 = process.env.CARNE4 || '1635';
const UPLOADS = path.join(DATA_DIR, 'uploads');
fs.mkdirSync(UPLOADS, { recursive: true });

const app = express();
// Las fotos viajan en base64 dentro del JSON: se amplia el limite
app.use(express.json({ limit: '25mb' }));
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use('/uploads', express.static(UPLOADS));

const ok = (res, data, message = 'OK', code = 200) => res.status(code).json({ success: true, message, data });
const fail = (res, code, message, errores) => res.status(code).json({ success: false, message, errores });

app.get('/', (req, res) => ok(res, { servicio: 'InspectaApp API' }));

// ---------- Auth ----------
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return fail(res, 422, 'Correo y contrasena son obligatorios');
  const u = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(String(email).trim().toLowerCase());
  if (!u || !bcrypt.compareSync(String(password), u.password_hash)) {
    return fail(res, 401, 'Credenciales incorrectas');
  }
  ok(res, { token: firmar(u), usuario: perfilDe(u), carne: CARNE4 }, 'Sesion iniciada');
});

// ---------- Perfil ----------
const perfilDe = u => ({ id: u.id, email: u.email, nombre: u.nombre, telefono: u.telefono, cargo: u.cargo, zona: u.zona });
const getUsuario = id => db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);

app.get('/perfil', requiereToken, (req, res) => {
  const u = getUsuario(req.usuarioId);
  if (!u) return fail(res, 401, 'Usuario no existe');
  ok(res, { ...perfilDe(u), carne: CARNE4 });
});

app.put('/perfil', requiereToken, (req, res) => {
  const { nombre, telefono, cargo, zona } = req.body || {};
  const errores = {};
  if (!nombre || String(nombre).trim().length < 3) errores.nombre = 'Nombre obligatorio (minimo 3 caracteres)';
  if (telefono && !/^[0-9+\-\s]{8,15}$/.test(String(telefono))) errores.telefono = 'Telefono invalido';
  if (!cargo || !String(cargo).trim()) errores.cargo = 'Cargo obligatorio';
  if (!zona || !String(zona).trim()) errores.zona = 'Zona obligatoria';
  if (Object.keys(errores).length) return fail(res, 422, 'Datos invalidos', errores);
  db.prepare('UPDATE usuarios SET nombre=?, telefono=?, cargo=?, zona=? WHERE id=?')
    .run(String(nombre).trim(), String(telefono || '').trim(), String(cargo).trim(), String(zona).trim(), req.usuarioId);
  ok(res, { ...perfilDe(getUsuario(req.usuarioId)), carne: CARNE4 }, 'Perfil actualizado');
});

// ---------- Catalogo ----------
app.get('/tipos-inspeccion', requiereToken, (req, res) => {
  ok(res, db.prepare('SELECT id, nombre, descripcion FROM tipos_inspeccion ORDER BY nombre').all());
});

// ---------- Inspecciones ----------
const SEVERIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];

function armar(row, req) {
  const base = `${req.protocol}://${req.get('host')}/uploads/`;
  const fotos = db.prepare('SELECT id, archivo FROM fotografias WHERE inspeccion_id = ? ORDER BY id').all(row.id)
    .map(f => ({ id: f.id, url: base + f.archivo }));
  return {
    id: row.id, codigo: row.codigo, sitio: row.sitio, tipoId: row.tipo_id, tipo: row.tipo_nombre,
    fecha: row.fecha, estado: row.estado, severidad: row.severidad, observaciones: row.observaciones,
    requiereSeguimiento: !!row.requiere_seguimiento, fechaSeguimiento: row.fecha_seguimiento,
    creadaEn: row.creada_en, fotos,
  };
}
const SELECT = `SELECT i.*, t.nombre AS tipo_nombre FROM inspecciones i JOIN tipos_inspeccion t ON t.id = i.tipo_id`;

function validar(b) {
  const e = {};
  const sitio = String(b.sitio ?? '').trim();
  if (sitio.length < 5 || sitio.length > 60) e.sitio = 'El sitio debe tener entre 5 y 60 caracteres';
  if (!b.tipoId || !db.prepare('SELECT 1 FROM tipos_inspeccion WHERE id = ?').get(b.tipoId)) e.tipoId = 'Tipo de inspeccion invalido';
  const f = new Date(b.fecha);
  if (!b.fecha || isNaN(f)) e.fecha = 'Fecha invalida';
  else if (f.getTime() > Date.now() + 24 * 3600 * 1000) e.fecha = 'La fecha no puede ser futura';
  if (!['Conforme', 'No conforme'].includes(b.estado)) e.estado = 'Estado invalido';
  const obs = String(b.observaciones ?? '').trim();
  if (b.estado === 'No conforme') {
    if (!SEVERIDADES.includes(b.severidad)) e.severidad = 'Severidad obligatoria para No conforme';
    if (obs.length < 20) e.observaciones = 'Observaciones obligatorias (minimo 20 caracteres)';
  }
  if (b.requiereSeguimiento) {
    const fs_ = new Date(b.fechaSeguimiento);
    if (!b.fechaSeguimiento || isNaN(fs_)) e.fechaSeguimiento = 'Fecha de seguimiento obligatoria';
    else if (!(fs_ > f)) e.fechaSeguimiento = 'Debe ser posterior a la fecha de inspeccion';
  }
  const fotos = Array.isArray(b.fotos) ? b.fotos : [];
  if (fotos.length < 1 || fotos.length > 3) e.fotos = 'Debe adjuntar entre 1 y 3 fotografias';
  else if (b.severidad === 'Crítica' && b.estado === 'No conforme' && fotos.length < 2) e.fotos = 'Severidad Crítica requiere minimo 2 fotografias';
  return e;
}

function guardarFoto(b64) {
  const limpio = String(b64).replace(/^data:image\/\w+;base64,/, '');
  const buf = Buffer.from(limpio, 'base64');
  if (buf.length < 100) return null;
  const nombre = crypto.randomUUID() + '.jpg';
  fs.writeFileSync(path.join(UPLOADS, nombre), buf);
  return nombre;
}

app.post('/inspecciones', requiereToken, (req, res) => {
  const b = req.body || {};
  const errores = validar(b);
  if (Object.keys(errores).length) return fail(res, 422, 'Datos invalidos', errores);

  const archivos = b.fotos.map(guardarFoto);
  if (archivos.includes(null)) {
    archivos.filter(Boolean).forEach(a => fs.rmSync(path.join(UPLOADS, a), { force: true }));
    return fail(res, 422, 'Fotografia invalida', { fotos: 'Una de las fotografias no es valida' });
  }

  const crear = db.transaction(() => {
    const sig = db.prepare('SELECT COALESCE(MAX(correlativo),0)+1 n FROM inspecciones WHERE usuario_id = ?').get(req.usuarioId).n;
    const codigo = `INS-${CARNE4}-${String(sig).padStart(3, '0')}`;
    const r = db.prepare(`INSERT INTO inspecciones
      (usuario_id,tipo_id,codigo,correlativo,sitio,fecha,estado,severidad,observaciones,requiere_seguimiento,fecha_seguimiento)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
      req.usuarioId, b.tipoId, codigo, sig, String(b.sitio).trim(), b.fecha, b.estado,
      b.estado === 'No conforme' ? b.severidad : null, String(b.observaciones ?? '').trim(),
      b.requiereSeguimiento ? 1 : 0, b.requiereSeguimiento ? b.fechaSeguimiento : null);
    const insF = db.prepare('INSERT INTO fotografias (inspeccion_id, archivo) VALUES (?,?)');
    archivos.forEach(a => insF.run(r.lastInsertRowid, a));
    return r.lastInsertRowid;
  });
  const id = crear();
  const row = db.prepare(`${SELECT} WHERE i.id = ?`).get(id);
  ok(res, armar(row, req), `Inspeccion ${row.codigo} registrada`, 201);
});

app.get('/inspecciones', requiereToken, (req, res) => {
  const { estado } = req.query;
  let sql = `${SELECT} WHERE i.usuario_id = ?`;
  const params = [req.usuarioId];
  if (estado !== undefined && estado !== '') {
    if (!['Conforme', 'No conforme'].includes(estado)) return fail(res, 422, 'Estado de filtro invalido');
    sql += ' AND i.estado = ?';
    params.push(estado);
  }
  sql += ' ORDER BY i.fecha DESC, i.id DESC';
  ok(res, db.prepare(sql).all(...params).map(r => armar(r, req)));
});

// 404 si no existe, 403 si pertenece a otro usuario
function buscarPropia(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) { fail(res, 404, 'Inspeccion no encontrada'); return null; }
  const row = db.prepare(`${SELECT} WHERE i.id = ?`).get(id);
  if (!row) { fail(res, 404, 'Inspeccion no encontrada'); return null; }
  if (row.usuario_id !== req.usuarioId) { fail(res, 403, 'No tiene permiso sobre esta inspeccion'); return null; }
  return row;
}

app.get('/inspecciones/:id', requiereToken, (req, res) => {
  const row = buscarPropia(req, res);
  if (row) ok(res, armar(row, req));
});

app.delete('/inspecciones/:id', requiereToken, (req, res) => {
  const row = buscarPropia(req, res);
  if (!row) return;
  const fotos = db.prepare('SELECT archivo FROM fotografias WHERE inspeccion_id = ?').all(row.id);
  db.prepare('DELETE FROM inspecciones WHERE id = ?').run(row.id);
  fotos.forEach(f => fs.rmSync(path.join(UPLOADS, f.archivo), { force: true }));
  ok(res, null, 'Inspeccion eliminada');
});

app.use((req, res) => fail(res, 404, 'Ruta no encontrada'));
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return fail(res, 413, 'Fotografias demasiado grandes');
  if (err.type === 'entity.parse.failed') return fail(res, 422, 'JSON invalido');
  console.error(err);
  fail(res, 500, 'Error interno');
});

const PORT = process.env.PORT || 3001;
if (require.main === module) app.listen(PORT, '0.0.0.0', () => console.log(`InspectaApp API en puerto ${PORT}`));
module.exports = app;
