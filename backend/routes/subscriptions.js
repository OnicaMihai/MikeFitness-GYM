const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    if (Number(req.user.rol_id) === 3) {
      const result = await db.query(`
        SELECT s.id, s.client_id, s.membership_type_id, u.nume AS client, m.denumire AS abonament, s.data_start, s.data_sfarsit, s.status 
        FROM subscriptions s
        JOIN users u ON s.client_id = u.id
        JOIN membership_types m ON s.membership_type_id = m.id
        WHERE s.client_id = $1
        ORDER BY s.id DESC
      `, [req.user.id]);
      return res.json(result.rows);
    }

    const result = await db.query(`
      SELECT s.id, s.client_id, s.membership_type_id, u.nume AS client, m.denumire AS abonament, s.data_start, s.data_sfarsit, s.status 
      FROM subscriptions s
      JOIN users u ON s.client_id = u.id
      JOIN membership_types m ON s.membership_type_id = m.id
      ORDER BY s.id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', verifyToken, requireRole(1), async (req, res) => {
  const { client_id, membership_type_id, data_start, data_sfarsit, status } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO subscriptions (client_id, membership_type_id, data_start, data_sfarsit, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [client_id, membership_type_id, data_start, data_sfarsit, status || 'activ']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', verifyToken, requireRole(1), async (req, res) => {
  const { client_id, membership_type_id, data_start, data_sfarsit, status } = req.body;
  try {
    const result = await db.query(
      'UPDATE subscriptions SET client_id = $1, membership_type_id = $2, data_start = $3, data_sfarsit = $4, status = $5 WHERE id = $6 RETURNING *',
      [client_id, membership_type_id, data_start, data_sfarsit, status, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', verifyToken, requireRole(1), async (req, res) => {
  try {
    await db.query('DELETE FROM subscriptions WHERE id = $1', [req.params.id]);
    res.json({ message: 'Abonament șters' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;