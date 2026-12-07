const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, requireRole(1, 2), async (req, res) => {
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

router.post('/', verifyToken, requireRole(1), async (req, res) => {
  const { nume, email, parola, telefon, rol_id } = req.body;
  try {
    const hashed = await bcrypt.hash(parola || 'parola123', 10);
    const result = await db.query(
      'INSERT INTO users (nume, email, parola_hash, telefon, rol_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, nume, email, telefon, rol_id',
      [nume, email.trim().toLowerCase(), hashed, telefon, rol_id || 3]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', verifyToken, requireRole(1), async (req, res) => {
  const { nume, email, telefon, rol_id, parola } = req.body;
  try {
    let result;
    if (parola && parola.trim() !== '') {
      const hashed = await bcrypt.hash(parola, 10);
      result = await db.query(
        'UPDATE users SET nume = $1, email = $2, telefon = $3, rol_id = $4, parola_hash = $5 WHERE id = $6 RETURNING id, nume, email, telefon, rol_id',
        [nume, email.trim().toLowerCase(), telefon, rol_id, hashed, req.params.id]
      );
    } else {
      result = await db.query(
        'UPDATE users SET nume = $1, email = $2, telefon = $3, rol_id = $4 WHERE id = $5 RETURNING id, nume, email, telefon, rol_id',
        [nume, email.trim().toLowerCase(), telefon, rol_id, req.params.id]
      );
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', verifyToken, requireRole(1), async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ message: 'Utilizator șters' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;