// Base de datos SQLite: usuarios, tipos de inspeccion, inspecciones y fotografias.
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'inspecta.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  nombre TEXT NOT NULL,
  telefono TEXT DEFAULT '',
  cargo TEXT DEFAULT '',
  zona TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS tipos_inspeccion (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL UNIQUE,
  descripcion TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS inspecciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo_id INTEGER NOT NULL REFERENCES tipos_inspeccion(id),
  codigo TEXT NOT NULL,
  correlativo INTEGER NOT NULL,
  sitio TEXT NOT NULL,
  fecha TEXT NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('Conforme','No conforme')),
  severidad TEXT,
  observaciones TEXT DEFAULT '',
  requiere_seguimiento INTEGER NOT NULL DEFAULT 0,
  fecha_seguimiento TEXT,
  creada_en TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (usuario_id, correlativo)
);
CREATE TABLE IF NOT EXISTS fotografias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inspeccion_id INTEGER NOT NULL REFERENCES inspecciones(id) ON DELETE CASCADE,
  archivo TEXT NOT NULL
);
`);

// Datos iniciales (solo si las tablas estan vacias)
if (db.prepare('SELECT COUNT(*) c FROM tipos_inspeccion').get().c === 0) {
  const ins = db.prepare('INSERT INTO tipos_inspeccion (nombre, descripcion) VALUES (?, ?)');
  [
    ['Extintores', 'Revision de extintores y su fecha de carga'],
    ['Instalaciones electricas', 'Tableros, cableado y puestas a tierra'],
    ['Bodegas', 'Almacenamiento, orden y senalizacion'],
    ['Maquinaria', 'Estado y seguridad de equipo industrial'],
    ['Salidas de emergencia', 'Rutas de evacuacion y senalizacion'],
  ].forEach(t => ins.run(...t));
}
if (db.prepare('SELECT COUNT(*) c FROM usuarios').get().c === 0) {
  const ins = db.prepare('INSERT INTO usuarios (email, password_hash, nombre, telefono, cargo, zona) VALUES (?,?,?,?,?,?)');
  ins.run('jozsef@inspecta.com', bcrypt.hashSync('Inspecta2026', 10), 'Jozsef Miguel Ramirez Najarro', '', 'Inspector de campo', 'Zona 1');
  ins.run('demo@inspecta.com', bcrypt.hashSync('Demo2026', 10), 'Inspector Demo', '', 'Inspector', 'Zona 2');
}

module.exports = { db, DATA_DIR };
