# Technical & Architectural Decisions (ADR) — MikeFit Gym

Acest document prezintă principalele decizii tehnice și de arhitectură luate pe parcursul dezvoltării aplicației **MikeFit Gym** (Etapele 0–5), împreună cu motivația și avantajele fiecărei alegeri.

---

### ADR-01: Alegerea unei baze de date relaționale (PostgreSQL pe Neon Tech)

- **Context:** Aplicația gestionează entități strâns legate între ele (utilizatori, roluri, tipuri de abonamente, abonamente active, clase de antrenament și rezervări).
- **Decizie:** Am ales **PostgreSQL** (găzduit serverless în cloud pe **Neon Tech**) în detrimentul unei baze de date NoSQL (ex. MongoDB).
- **Motivație:**
  - Datele au o structură clară și necesită integritate referențială strictă prin chei străine (`FOREIGN KEY`).
  - Regulile de business pot fi garantate direct la nivel de bază de date prin constrângeri SQL: de exemplu, `UNIQUE(client_id, class_id)` în tabela `bookings` previne fizic rezervările duble la aceeași clasă, iar constrângerile `CHECK` validează prețurile și capacitățile pozitive.
  - Am sincronizat explicit secvențele `SERIAL` (`setval`) în scriptul `seed.js` pentru a evita coliziunile de ID-uri după popularea inițială.

---

### ADR-02: Separarea arhitecturii în `backend/` (REST API) și `frontend/` (SPA)

- **Context:** Aplicația trebuie să fie ușor de întreținut, testat și extins pe parcursul mai multor etape (CRUD, Autentificare, Rapoarte).
- **Decizie:** Am separat proiectul în două directoare distincte (`backend` și `frontend`), iar serverul Node.js/Express expune un API REST JSON (`/api/...`) și servește static fișierele interfeței.
- **Motivație:**
  - Backend-ul este modularizat pe fișiere de rute (`routes/users.js`, `routes/classes.js`, `routes/auth.js`, `routes/reports.js` etc.), ceea ce izolează logica fiecărei resurse.
  - Frontend-ul comunică asincron prin **Fetch API** fără reîncărcarea paginii, oferind o experiență fluidă de tip _Single-Page Application_ și permițând refolosirea aceluiași API pentru load testing sau o viitoare aplicație mobilă.

---

### ADR-03: Autentificare stateless cu JWT și criptarea parolelor cu `bcryptjs`

- **Context:** Etapa 3 impune securizarea conturilor și diferențierea accesului pe minimum 3 roluri (`Admin`, `Trainer`, `Client`).
- **Decizie:** Am ales autentificarea bazată pe **JSON Web Tokens (JWT)** transmise în header-ul `Authorization: Bearer <token>` și hashing-ul parolelor cu **`bcryptjs`** (10 runde de salt).
- **Motivație:**
  - `bcryptjs` este o implementare pur JavaScript, eliminând erorile de compilare nativă (`node-gyp`) la deployment-ul pe servere Linux în cloud (Render).
  - JWT permite autentificare _stateless_ (serverul nu reține sesiuni în memorie), ceea ce face aplicația scalabilă și ușor de testat automat în scriptul de load test.

---

### ADR-04: Aplicarea permisiunilor pe roluri (RBAC) atât în Backend, cât și în UI

- **Context:** Ascunderea butoanelor din interfață nu este suficientă pentru securitate, deoarece un utilizator poate apela direct rutele API.
- **Decizie:** Am implementat middleware-ul `verifyToken` și `requireRole(...)` în Express pentru fiecare rută sensibilă, dublat de adaptarea dinamică a interfeței în funcție de `rol_id`.
- **Motivație:**
  - Un `Client` primește eroarea `403 Forbidden` dacă încearcă să acceseze rutele de administrare a utilizatorilor, iar rutele `GET /api/subscriptions` și `GET /api/bookings` filtrează automat datele la nivel de SQL (`WHERE client_id = $1`) astfel încât un client să își vadă strict propriile abonamente și rezervări.

---

### ADR-05: Optimizarea performanței prin indecși B-Tree pe chei străine și filtre

- **Context:** PostgreSQL creează automat indecși doar pe cheile primare (`id`) și coloanele `UNIQUE` (`email`), nu și pe cheile străine.
- **Decizie:** În Etapa 4 am creat explicit indecși B-Tree (`indexes.sql`) pe coloanele folosite frecvent în `JOIN`, `WHERE` și `ORDER BY` (`client_id`, `class_id`, `trainer_id`, `rol_id`, `status`, `data_ora`).
- **Motivație:**
  - Interogările cu `JOIN` între `subscriptions`, `bookings` și `fitness_classes` trec de la _Sequential Scan_ la _Index Scan_, menținând latența scăzută sub încărcare (verificată prin `EXPLAIN ANALYZE` și scriptul `load_test.js` cu 50 de utilizatori concurenți).

---

### ADR-06: Generare nativă a rapoartelor (PDF, CSV, Excel) fără dependențe externe grele

- **Context:** Etapa 5 necesită exportul datelor în formate PDF, CSV și Excel direct din aplicație.
- **Decizie:** Am implementat generarea fișierelor direct în Node.js (`routes/reports.js`): stream PDF 1.4 nativ, CSV cu BOM UTF-8 (`\uFEFF`) pentru afișarea corectă a diacriticelor în Excel și format tabelar `.xls`.
- **Motivație:**
  - Evită instalarea unor librării masive (precum Puppeteer/Chromium) care consumă multă memorie RAM și încetinesc build-ul pe planul gratuit de găzduire Render.

---

### ADR-07: UX orientat spre prevenirea erorilor (Dropdown-uri relaționale și calcul automat)

- **Context:** Introducerea manuală a ID-urilor numerice pentru cheile străine (`client_id`, `trainer_id`) duce frecvent la erori de tip _Foreign Key Violation_.
- **Decizie:** Formularele din frontend populează dinamic liste `<select>` cu numele reale extrase din API și calculează automat data de expirare a abonamentului în funcție de durata pachetului selectat.
- **Motivație:** Îmbunătățește viteza de operare pentru administrator și elimină erorile umane la introducerea datelor.
