const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'mikefit_secret_key_2026';

// Verifică dacă utilizatorul are un token JWT valid
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: 'Acces interzis. Te rugăm să te autentifici.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // Conține { id, nume, email, rol_id, rol }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Sesiune expirată sau token invalid.' });
  }
}

// Verifică dacă rolul utilizatorului are permisiune pentru rută (1=Admin, 2=Trainer, 3=Client)
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(Number(req.user.rol_id))) {
      return res.status(403).json({ error: 'Nu ai permisiunea necesară pentru această acțiune.' });
    }
    next();
  };
}

module.exports = { verifyToken, requireRole, JWT_SECRET };