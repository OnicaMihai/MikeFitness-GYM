const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT fc.id, fc.titlu, fc.trainer_id, u.nume AS trainer, fc.capacitate_maxima, fc.data_ora, fc.sala 
      FROM fitness_classes fc
      JOIN users u ON fc.trainer_id = u.id
      ORDER BY fc.data_ora ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  const { titlu, trainer_id, capacitate_maxima, data_ora, sala } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO fitness_classes (titlu, trainer_id, capacitate_maxima, data_ora, sala) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [titlu, trainer_id, capacitate_maxima, data_ora, sala]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  const { titlu, trainer_id, capacitate_maxima, data_ora, sala } = req.body;
  try {
    const result = await db.query(
      'UPDATE fitness_classes SET titlu = $1, trainer_id = $2, capacitate_maxima = $3, data_ora = $4, sala = $5 WHERE id = $6 RETURNING *',
      [titlu, trainer_id, capacitate_maxima, data_ora, sala, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM fitness_classes WHERE id = $1', [req.params.id]);
    res.json({ message: 'Clasă ștearsă' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;