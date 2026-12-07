const bcrypt = require('bcryptjs');
const db = require('./db');

async function runSeed() {
  try {
    await db.query(`
      INSERT INTO roles (id, denumire) VALUES 
        (1, 'Admin'),
        (2, 'Trainer'),
        (3, 'Client')
      ON CONFLICT (denumire) DO NOTHING;
    `);
    await db.query(`SELECT setval('roles_id_seq', COALESCE((SELECT MAX(id) FROM roles), 1), true);`);

    const membershipData = [
      { denumire: 'Day Pass (1 Intrare)', pret: 45.00, durata_zile: 1 },
      { denumire: 'Abonament Student Lunar', pret: 150.00, durata_zile: 30 },
      { denumire: 'Full Access Lunar', pret: 210.00, durata_zile: 30 },
      { denumire: 'VIP All-Inclusive (3 Luni)', pret: 550.00, durata_zile: 90 },
      { denumire: 'Abonament Anual Pro', pret: 1900.00, durata_zile: 365 }
    ];

    for (const m of membershipData) {
      const exists = await db.query('SELECT id FROM membership_types WHERE denumire = $1', [m.denumire]);
      if (exists.rows.length === 0) {
        await db.query(
          'INSERT INTO membership_types (denumire, pret, durata_zile) VALUES ($1, $2, $3)',
          [m.denumire, m.pret, m.durata_zile]
        );
      }
    }
    await db.query(`SELECT setval('membership_types_id_seq', COALESCE((SELECT MAX(id) FROM membership_types), 1), true);`);

    const defaultPasswordHash = await bcrypt.hash('parola123', 10);

    const usersData = [
      { nume: 'Mihai Onica', email: 'admin@mikefit.ro', telefon: '0740111222', rol_id: 1 },
      { nume: 'Elena Dumitrescu', email: 'elena.manager@mikefit.ro', telefon: '0740111333', rol_id: 1 },
      { nume: 'Vladislav Radu', email: 'vlad.trainer@mikefit.ro', telefon: '0722334455', rol_id: 2 },
      { nume: 'Andreea Marinescu', email: 'andreea.yoga@mikefit.ro', telefon: '0722445566', rol_id: 2 },
      { nume: 'Cristian Stoica', email: 'cristi.crossfit@mikefit.ro', telefon: '0722556677', rol_id: 2 },
      { nume: 'Andrei Munteanu', email: 'andrei.munteanu@gmail.com', telefon: '0751234567', rol_id: 3 },
      { nume: 'Ioana Vasilescu', email: 'ioana.vasilescu@yahoo.com', telefon: '0752345678', rol_id: 3 },
      { nume: 'Alexandru Popa', email: 'alex.popa@gmail.com', telefon: '0753456789', rol_id: 3 },
      { nume: 'Maria Ionescu', email: 'maria.ionescu@gmail.com', telefon: '0754567890', rol_id: 3 },
      { nume: 'Gabriel Stan', email: 'gabi.stan@outlook.com', telefon: '0755678901', rol_id: 3 },
      { nume: 'Diana Gheorghe', email: 'diana.gh@gmail.com', telefon: '0756789012', rol_id: 3 }
    ];

    for (const u of usersData) {
      await db.query(
        `INSERT INTO users (nume, email, parola_hash, telefon, rol_id) 
         VALUES ($1, $2, $3, $4, $5) 
         ON CONFLICT (email) DO NOTHING`,
        [u.nume, u.email, defaultPasswordHash, u.telefon, u.rol_id]
      );
    }
    await db.query(`SELECT setval('users_id_seq', COALESCE((SELECT MAX(id) FROM users), 1), true);`);

    const subCount = await db.query('SELECT COUNT(*) FROM subscriptions');
    if (parseInt(subCount.rows[0].count) === 0) {
      const clients = (await db.query('SELECT id FROM users WHERE rol_id = 3 ORDER BY id ASC')).rows;
      const types = (await db.query('SELECT id FROM membership_types ORDER BY id ASC')).rows;

      if (clients.length >= 5 && types.length >= 4) {
        await db.query(`
          INSERT INTO subscriptions (client_id, membership_type_id, data_start, data_sfarsit, status) VALUES
            ($1, $2, CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE + INTERVAL '20 days', 'activ'),
            ($3, $4, CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '85 days', 'activ'),
            ($5, $6, CURRENT_DATE - INTERVAL '2 days', CURRENT_DATE + INTERVAL '28 days', 'activ'),
            ($7, $8, CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE - INTERVAL '10 days', 'expirat'),
            ($9, $10, CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '350 days', 'activ')
        `, [
          clients[0].id, types[2].id,
          clients[1].id, types[3].id,
          clients[2].id, types[1].id,
          clients[3].id, types[2].id,
          clients[4].id, types[4].id
        ]);
      }
    }
    await db.query(`SELECT setval('subscriptions_id_seq', COALESCE((SELECT MAX(id) FROM subscriptions), 1), true);`);

    const classCount = await db.query('SELECT COUNT(*) FROM fitness_classes');
    if (parseInt(classCount.rows[0].count) === 0) {
      const trainers = (await db.query('SELECT id FROM users WHERE rol_id = 2 ORDER BY id ASC')).rows;

      if (trainers.length >= 3) {
        await db.query(`
          INSERT INTO fitness_classes (titlu, trainer_id, capacitate_maxima, data_ora, sala) VALUES
            ('Morning Yoga & Mobility', $1, 15, CURRENT_DATE + INTERVAL '1 day 09:00', 'Sala Zen'),
            ('HIIT & CrossFit Extreme', $2, 12, CURRENT_DATE + INTERVAL '1 day 18:00', 'Zona Functional'),
            ('Indoor Cycling / Spinning', $3, 20, CURRENT_DATE + INTERVAL '2 days 17:30', 'Sala Cardio'),
            ('Pilates & Core Toning', $1, 14, CURRENT_DATE + INTERVAL '2 days 19:00', 'Sala Zen'),
            ('Full Body Strength', $2, 16, CURRENT_DATE + INTERVAL '3 days 18:30', 'Sala Forță')
        `, [trainers[1].id, trainers[2].id, trainers[0].id]);
      }
    }
    await db.query(`SELECT setval('fitness_classes_id_seq', COALESCE((SELECT MAX(id) FROM fitness_classes), 1), true);`);

    const bookingCount = await db.query('SELECT COUNT(*) FROM bookings');
    if (parseInt(bookingCount.rows[0].count) === 0) {
      const clients = (await db.query('SELECT id FROM users WHERE rol_id = 3 ORDER BY id ASC')).rows;
      const classes = (await db.query('SELECT id FROM fitness_classes ORDER BY id ASC')).rows;

      if (clients.length >= 5 && classes.length >= 4) {
        await db.query(`
          INSERT INTO bookings (client_id, class_id, status) VALUES
            ($1, $5, 'confirmata'),
            ($2, $5, 'confirmata'),
            ($3, $6, 'confirmata'),
            ($4, $6, 'confirmata'),
            ($1, $6, 'confirmata'),
            ($2, $7, 'anulata'),
            ($5, $7, 'confirmata'),
            ($3, $8, 'confirmata')
          ON CONFLICT DO NOTHING
        `, [
          clients[0].id, clients[1].id, clients[2].id, clients[3].id,
          classes[0].id, classes[1].id, classes[2].id, classes[3].id,
          clients[4].id
        ]);
      }
    }
    await db.query(`SELECT setval('bookings_id_seq', COALESCE((SELECT MAX(id) FROM bookings), 1), true);`);

    console.log('✅ Fixtures / Seeding executat cu succes!');
  } catch (err) {
    console.error('❌ Eroare la executarea seeding-ului:', err.message);
  }
}

module.exports = runSeed;