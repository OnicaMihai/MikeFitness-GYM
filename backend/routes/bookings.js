const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    if (Number(req.user.rol_id) === 3) {
      const result = await db.query(`
        SELECT b.id, b.client_id, b.class_id, u.nume AS client, fc.titlu AS clasa, b.data_rezervare, b.status 
        FROM bookings b
        JOIN users u ON b.client_id = u.id
        JOIN fitness_classes fc ON b.class_id = fc.id
        WHERE b.client_id = $1
        ORDER BY b.id DESC
      `, [req.user.id]);
      return res.json(result.rows);
    }

    const result = await db.query(`
      SELECT b.id, b.client_id, b.class_id, u.nume AS client, fc.titlu AS clasa, b.data_rezervare, b.status 
      FROM bookings b
      JOIN users u ON b.client_id = u.id
      JOIN fitness_classes fc ON b.class_id = fc.id
      ORDER BY b.id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', verifyToken, requireRole(1, 3), async (req, res) => {
  const client_id = Number(req.user.rol_id) === 3 ? req.user.id : req.body.client_id;
  const { class_id } = req.body;

  try {
    // Verifică dacă mai sunt locuri disponibile la clasă
    const capRes = await db.query('SELECT capacitate_maxima FROM fitness_classes WHERE id = $1', [class_id]);
    if (capRes.rows.length === 0) return res.status(404).json({ error: 'Clasa nu există.' });

    const countRes = await db.query(
      "SELECT COUNT(*) FROM bookings WHERE class_id = $1 AND status = 'confirmata'",
      [class_id]
    );

    if (parseInt(countRes.rows[0].count) >= capRes.rows[0].capacitate_maxima) {
      return res.status(400).json({ error: 'Clasa este deja ocupată la capacitate maximă!' });
    }

    const result = await db.query(
      'INSERT INTO bookings (client_id, class_id) VALUES ($1, $2) RETURNING *',
      [client_id, class_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Ești deja înscris la această clasă!' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', verifyToken, requireRole(1, 2), async (req, res) => {
  const { client_id, class_id, status } = req.body;
  try {
    const result = await db.query(
      'UPDATE bookings SET client_id = $1, class_id = $2, status = $3 WHERE id = $4 RETURNING *',
      [client_id, class_id, status, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', verifyToken, async (req, res) => {
  try {
    if (Number(req.user.rol_id) === 3) {
      await db.query('DELETE FROM bookings WHERE id = $1 AND client_id = $2', [req.params.id, req.user.id]);
    } else {
      await db.query('DELETE FROM bookings WHERE id = $1', [req.params.id]);
    }
    res.json({ message: 'Rezervare ștearsă' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;