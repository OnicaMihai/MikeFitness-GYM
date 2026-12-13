# MikeFitness GYM

Aplicatie web pentru gestiunea unei sali de fitness: abonamente, orarul claselor de grup si rezervari, cu acces pe roluri (Administrator, Trainer, Client).

## Tehnologii

- **Backend:** Node.js, Express 5, REST API
- **Baza de date:** PostgreSQL (Neon)
- **Autentificare:** JWT (24h) + parole criptate cu bcrypt
- **Frontend:** HTML, CSS, JavaScript, Bootstrap 5 (servit direct de Express)

## Pornire

```bash
cd backend
npm install
```

Creeaza fisierul `backend/.env` dupa modelul din `.env.example`:

```
DATABASE_URL=postgresql://utilizator:parola@host.neon.tech/neondb?sslmode=require
PORT=5000
```

Creeaza tabelele si indecsii (o singura data), ruland in baza de date `schema.sql` si apoi `indexes.sql`. Dupa asta:

```bash
node index.js
```

Aplicatia porneste pe http://localhost:5000. La pornire, `seed.js` populeaza baza cu date de test (nu dubleaza datele daca ruleaza de mai multe ori).

## Conturi de test

Toate au parola `parola123`. Pe pagina de login exista si butoane de login rapid.

| Rol | Email |
|---|---|
| Administrator | admin@mikefit.ro |
| Trainer | vlad.trainer@mikefit.ro |
| Client | andrei.munteanu@gmail.com |

## Functionalitati

- CRUD pentru utilizatori, tipuri de abonament, abonamente, clase si rezervari
- Verificarea capacitatii la rezervare si blocarea inscrierilor duble
- Calculul automat al datei de expirare la activarea unui abonament
- Rapoarte descarcabile: sinteza (PDF), abonamente (CSV), ocupare clase (Excel)
- Drepturi verificate pe server (`requireRole`), cererile nepermise primesc `403`

| Rol | Drepturi |
|---|---|
| Administrator | Acces complet, inclusiv utilizatori si rapoarte |
| Trainer | Clase si participanti, rapoarte |
| Client | Abonamentul propriu, orar, rezervari proprii |

## Structura

```
backend/
  index.js          server Express + rute
  db.js             conexiunea la PostgreSQL
  seed.js           date de test
  schema.sql        tabelele (6)
  indexes.sql       indecsii B-Tree (8)
  middleware/       verificare JWT si roluri
  routes/           auth, users, memberships, subscriptions, classes, bookings, reports
  load_test.js      test de incarcare
frontend/
  index.html        interfata (single page)
  style.css
```

## Testare

Cu serverul pornit:

```bash
node load_test.js
```

Ruleaza 50 de utilizatori simultani timp de 10 secunde. La ultima rulare: 2882 de cereri, 0 erori, ~283 cereri/s.

---

Proiect realizat de **Onica Mihai**.
