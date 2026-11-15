const express = require('express');
const path = require('path');
const runSeed = require('./seed');
const db = require('./db');

const app = express();
app.use(express.json());

// Servește interfața direct din folderul frontend (aflat cu un nivel mai sus față de backend)
app.use(express.static(path.join(__dirname, '../frontend')));

runSeed();

// Rute API CRUD
app.use('/api/users', require('./routes/users'));
app.use('/api/memberships', require('./routes/memberships'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/classes', require('./routes/classes'));
app.use('/api/bookings', require('./routes/bookings'));

app.get('/api/health', async (req, res) => {
  try {
    const result = await db.query('SELECT NOW()');
    res.json({ message: 'Baza de date este conectata!', time: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Serverul rulează pe http://localhost:${PORT}`);
});