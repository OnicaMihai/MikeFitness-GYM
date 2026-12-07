const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { verifyToken, JWT_SECRET } = require('../middleware/auth');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, nume: user.nume, email: user.email, rol_id: user.rol_id, rol: user.rol },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

// POST /api/auth/register (Creare cont nou de Client)
router.post('/register', async (req, res) => {
  const { nume, email, parola, telefon } = req.body;
  if (!nume || !email || !parola) {
    return res.status(400).json({ error: 'Numele, email-ul și parola sunt obligatorii.' });
  }

  try {
    const hashed = await bcrypt.hash(parola, 10);
    const insertRes = await db.query(
      `INSERT INTO users (nume, email, parola_hash, telefon, rol_id)
       VALUES ($1, $2, $3, $4, 3)
       RETURNING id, nume, email, telefon, rol_id`,
      [nume, email.trim().toLowerCase(), hashed, telefon || null]
    );

    const newUser = { ...insertRes.rows[0], rol: 'Client' };
    const token = generateToken(newUser);
    res.status(201).json({ token, user: newUser });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Există deja un cont cu această adresă de email.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login (Autentificare)
router.post('/login', async (req, res) => {
  const { email, parola } = req.body;
  if (!email || !parola) {
    return res.status(400).json({ error: 'Introdu email-ul și parola.' });
  }

  try {
    const result = await db.query(
      `SELECT u.id, u.nume, u.email, u.parola_hash, u.telefon, u.rol_id, r.denumire AS rol
       FROM users u
       JOIN roles r ON u.rol_id = r.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [email.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Email sau parolă incorectă.' });
    }

    const user = result.rows[0];
    let isMatch = false;

    // Verifică parola criptată cu bcrypt (cu migrare automată dacă existau parole vechi necriptate)
    if (user.parola_hash && user.parola_hash.startsWith('$2')) {
      isMatch = await bcrypt.compare(parola, user.parola_hash);
    } else {
      isMatch = parola === user.parola_hash;
      if (isMatch) {
        const upgradedHash = await bcrypt.hash(parola, 10);
        await db.query('UPDATE users SET parola_hash = $1 WHERE id = $2', [upgradedHash, user.id]);
      }
    }

    if (!isMatch) {
      return res.status(401).json({ error: 'Email sau parolă incorectă.' });
    }

    const userPayload = {
      id: user.id,
      nume: user.nume,
      email: user.email,
      telefon: user.telefon,
      rol_id: user.rol_id,
      rol: user.rol
    };

    const token = generateToken(userPayload);
    res.json({ token, user: userPayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me (Verificare sesiune activă)
router.get('/me', verifyToken, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;