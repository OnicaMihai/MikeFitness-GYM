const fs = require('fs');
const path = require('path');
require('dotenv').config();
const db = require('./db');

async function optimizeDatabase() {
  try {
    console.log('--- 1. PLAN EXECUTIE INAINTE DE INDECSI ---');
    const before = await db.query(`
      EXPLAIN ANALYZE
      SELECT s.id, u.nume, m.denumire, s.status
      FROM subscriptions s
      JOIN users u ON s.client_id = u.id
      JOIN membership_types m ON s.membership_type_id = m.id
      WHERE s.status = 'activ';
    `);
    before.rows.forEach(r => console.log(r['QUERY PLAN']));

    console.log('\n--- 2. APLICARE INDECSI IN POSTGRESQL ---');
    const sql = fs.readFileSync(path.join(__dirname, 'indexes.sql'), 'utf8');
    await db.query(sql);
    console.log('✅ Toți cei 8 indecși au fost creați/verificați cu succes!');

    console.log('\n--- 3. PLAN EXECUTIE DUPA INDECSI ---');
    const after = await db.query(`
      EXPLAIN ANALYZE
      SELECT s.id, u.nume, m.denumire, s.status
      FROM subscriptions s
      JOIN users u ON s.client_id = u.id
      JOIN membership_types m ON s.membership_type_id = m.id
      WHERE s.status = 'activ';
    `);
    after.rows.forEach(r => console.log(r['QUERY PLAN']));
  } catch (err) {
    console.error('Eroare:', err.message);
  } finally {
    process.exit(0);
  }
}

optimizeDatabase();