const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const runSeed = require('./seed');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const membershipsRoutes = require('./routes/memberships');
const subscriptionsRoutes = require('./routes/subscriptions');
const classesRoutes = require('./routes/classes');
const bookingsRoutes = require('./routes/bookings');
const reportsRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Rute API
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/memberships', membershipsRoutes);
app.use('/api/subscriptions', subscriptionsRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/reports', reportsRoutes);

app.listen(PORT, async () => {
  console.log(`Serverul rulează pe portul ${PORT}`);
  await runSeed();
});