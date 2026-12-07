const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM membership_types ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', verifyToken, requireRole(1), async (req, res) => {
  const { denumire, pret, durata_zile } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO membership_types (denumire, pret, durata_zile) VALUES ($1, $2, $3) RETURNING *',
      [denumire, pret, durata_zile]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', verifyToken, requireRole(1), async (req, res) => {
  const { denumire, pret, durata_zile } = req.body;
  try {
    const result = await db.query(
      'UPDATE membership_types SET denumire = $1, pret = $2, durata_zile = $3 WHERE id = $4 RETURNING *',
      [denumire, pret, durata_zile, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', verifyToken, requireRole(1), async (req, res) => {
  try {
    await db.query('DELETE FROM membership_types WHERE id = $1', [req.params.id]);
    res.json({ message: 'Tip abonament șters' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;