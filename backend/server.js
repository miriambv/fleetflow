require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/vehiculos', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM vehiculos ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vehiculos', async (req, res) => {
  try {
    const { matricula, modelo, kilometros = 0 } = req.body;
    if (!matricula || !modelo) {
      return res.status(400).json({ error: 'matricula y modelo son obligatorios' });
    }
    const [result] = await pool.query(
      'INSERT INTO vehiculos (matricula, modelo, kilometros) VALUES (?, ?, ?)',
      [matricula.trim().toUpperCase(), modelo.trim(), Number(kilometros)]
    );
    res.status(201).json({ id: result.insertId, matricula: matricula.trim().toUpperCase(), modelo: modelo.trim(), kilometros: Number(kilometros) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/mantenimientos', async (req, res) => {
  try {
    const { vehiculo_id, tipo, descripcion, coste = 0, deja_en_taller = 0 } = req.body;
    if (!vehiculo_id || !tipo || !descripcion) {
      return res.status(400).json({ error: 'vehiculo_id, tipo y descripcion son obligatorios' });
    }
    const [result] = await pool.query(
      'INSERT INTO mantenimientos (vehiculo_id, tipo, descripcion, coste, deja_en_taller) VALUES (?, ?, ?, ?, ?)',
      [Number(vehiculo_id), tipo, descripcion.trim(), Number(coste), deja_en_taller ? 1 : 0]
    );
    const [[vehiculoActualizado]] = await pool.query(
      'SELECT * FROM vehiculos WHERE id = ?',
      [Number(vehiculo_id)]
    );
    res.status(201).json({
      id: result.insertId,
      mantenimiento: { vehiculo_id: Number(vehiculo_id), tipo, descripcion: descripcion.trim(), coste: Number(coste), deja_en_taller: deja_en_taller ? 1 : 0 },
      vehiculo_actualizado: vehiculoActualizado
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/mantenimientos', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT m.*, v.matricula, v.modelo
      FROM mantenimientos m
      JOIN vehiculos v ON v.id = m.vehiculo_id
      ORDER BY m.id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }

});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API FleetFlow escuchando en http://localhost:${PORT}`);
});
