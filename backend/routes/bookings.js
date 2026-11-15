const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res) => {
  try {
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

router.post('/', async (req, res) => {
  const { client_id, class_id } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO bookings (client_id, class_id) VALUES ($1, $2) RETURNING *',
      [client_id, class_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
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

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM bookings WHERE id = $1', [req.params.id]);
    res.json({ message: 'Rezervare ștearsă' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;