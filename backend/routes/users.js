const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT u.id, u.nume, u.email, u.telefon, u.rol_id, r.denumire AS rol 
      FROM users u JOIN roles r ON u.rol_id = r.id ORDER BY u.id ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  const { nume, email, parola_hash, telefon, rol_id } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO users (nume, email, parola_hash, telefon, rol_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [nume, email, parola_hash || 'parola123', telefon, rol_id || 3]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  const { nume, email, telefon, rol_id } = req.body;
  try {
    const result = await db.query(
      'UPDATE users SET nume = $1, email = $2, telefon = $3, rol_id = $4 WHERE id = $5 RETURNING *',
      [nume, email, telefon, rol_id, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ message: 'Utilizator șters' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;