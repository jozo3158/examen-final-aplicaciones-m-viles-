// Prueba de integracion del API (usa una base temporal). Ejecutar: npm test
const os = require('os'), fs = require('fs'), path = require('path'), assert = require('assert');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'inspecta-'));
const app = require('../src/server');
const png = 'data:image/jpeg;base64,' + Buffer.alloc(300, 7).toString('base64');

(async () => {
  const srv = app.listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (m, p, body, token) => {
    const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
    return { s: r.status, j: await r.json() };
  };
  const t = (n, c) => { console.log('OK ', n); return c; };

  assert.equal((await call('POST', '/auth/login', { email: 'x@x.com', password: 'mal' })).s, 401); t('login mal -> 401');
  assert.equal((await call('POST', '/auth/login', {})).s, 422); t('login vacio -> 422');
  const a = (await call('POST', '/auth/login', { email: 'jozsef@inspecta.com', password: 'Inspecta2026' })).j.data.token;
  const b = (await call('POST', '/auth/login', { email: 'demo@inspecta.com', password: 'Demo2026' })).j.data.token;
  assert.equal((await call('GET', '/perfil')).s, 401); t('sin token -> 401');
  assert.equal((await call('PUT', '/perfil', { nombre: 'Jo', cargo: '', zona: '' }, a)).s, 422); t('perfil invalido -> 422');
  const p = await call('PUT', '/perfil', { nombre: 'Jozsef Ramirez', telefono: '55551234', cargo: 'Inspector', zona: 'Zona 5' }, a);
  assert.equal(p.j.data.zona, 'Zona 5'); t('perfil actualizado');
  const tipos = (await call('GET', '/tipos-inspeccion', null, a)).j.data;
  assert(tipos.length >= 4); t('tipos >= 4');

  const ok1 = { sitio: 'Extintor bodega 1', tipoId: tipos[0].id, fecha: '2026-11-20', estado: 'Conforme', fotos: [png] };
  const c1 = await call('POST', '/inspecciones', ok1, a);
  assert.equal(c1.s, 201); assert.equal(c1.j.data.codigo, 'INS-1635-001'); t('codigo ' + c1.j.data.codigo);
  const crit = { sitio: 'Tablero principal', tipoId: tipos[1].id, fecha: '2026-11-21', estado: 'No conforme', severidad: 'Crítica', observaciones: 'Cableado expuesto y sin proteccion', fotos: [png] };
  assert.equal((await call('POST', '/inspecciones', crit, a)).s, 422); t('Critica con 1 foto -> 422');
  const c2 = await call('POST', '/inspecciones', { ...crit, fotos: [png, png] }, a);
  assert.equal(c2.j.data.codigo, 'INS-1635-002'); t('correlativo ' + c2.j.data.codigo);
  assert.equal((await call('POST', '/inspecciones', { ...ok1, fecha: '2030-01-01' }, a)).s, 422); t('fecha futura -> 422');
  assert.equal((await call('POST', '/inspecciones', { ...ok1, requiereSeguimiento: true, fechaSeguimiento: '2026-11-01' }, a)).s, 422); t('seguimiento anterior -> 422');
  assert.equal((await call('POST', '/inspecciones', { ...ok1, fotos: [] }, a)).s, 422); t('sin fotos -> 422');
  assert.equal((await call('POST', '/inspecciones', { ...ok1, fotos: [png, png, png, png] }, a)).s, 422); t('4 fotos -> 422');
  const cb = await call('POST', '/inspecciones', ok1, b);
  assert.equal(cb.j.data.codigo, 'INS-1635-001'); t('correlativo por usuario');

  assert.equal((await call('GET', '/inspecciones', null, a)).j.data.length, 2);
  assert.equal((await call('GET', '/inspecciones?estado=No%20conforme', null, a)).j.data.length, 1); t('filtro estado');
  assert.equal((await call('GET', '/inspecciones?estado=Otro', null, a)).s, 422);
  assert.equal((await call('GET', '/inspecciones/' + c1.j.data.id, null, b)).s, 403); t('ajena GET -> 403');
  assert.equal((await call('DELETE', '/inspecciones/' + c1.j.data.id, null, b)).s, 403); t('ajena DELETE -> 403');
  assert.equal((await call('GET', '/inspecciones/9999', null, a)).s, 404); t('inexistente -> 404');
  const f = await fetch(c2.j.data.fotos[0].url.replace(/^https?:\/\/[^/]+/, base));
  assert.equal(f.status, 200); t('foto accesible por URL');
  assert.equal((await call('DELETE', '/inspecciones/' + c2.j.data.id, null, a)).s, 200); t('delete propia');
  assert.equal((await call('GET', '/inspecciones/' + c2.j.data.id, null, a)).s, 404);
  console.log('\nTODAS LAS PRUEBAS PASARON');
  srv.close(); process.exit(0);
})().catch(e => { console.error('FALLO', e); process.exit(1); });
