# AI Collaboration & Usage Log — MikeFit Gym

Acest document prezintă modul în care a fost utilizat asistentul AI (**Google Gemini**) pe parcursul dezvoltării aplicației **MikeFit Gym** (Etapele 0–6), rolul său în procesul de lucru și modul în care sugestiile au fost integrate, testate și adaptate.

---

## 1. Rolul AI-ului în Dezvoltarea Proiectului

Asistentul AI a fost folosit ca partener tehnic (_pair programmer_ și suport pentru debugging/documentație), având următoarele roluri:

- **Structurare și arhitectură:** Validarea schemei bazei de date relaționale și modularizarea rutelor REST API în Express.
- **Debugging și Deployment:** Diagnosticarea erorilor apărute la rularea locală și la publicarea pe platforma cloud **Render**.
- **Securitate și Optimizare:** Implementarea fluxului de autentificare JWT/bcrypt, a indecșilor PostgreSQL și a scriptului de load testing.
- **Documentație:** Structurarea fișierelor `README.md`, `DECISIONS.md` (ADR) și `AI.md`.

---

## 2. Jurnalul Interacțiunilor pe Etape

### Etapa 0 & Etapa 1 — Modelare Bază de Date și Seeding

- **Ce am discutat cu AI-ul:** Definirea celor 6 tabele relaționale (`roles`, `users`, `membership_types`, `subscriptions`, `fitness_classes`, `bookings`), alegerea constrângerilor SQL (`FOREIGN KEY`, `UNIQUE(client_id, class_id)` pentru prevenirea rezervărilor duble, `CHECK`) și rezolvarea desincronizării secvențelor `SERIAL` după popularea inițială.
- **Rezultat integrat:** Fișierele `backend/schema.sql` și `backend/seed.js` (cu `setval` pentru secvențele PostgreSQL).

### Etapa 2 — Operații CRUD, Interfață Web și Deployment pe Render

- **Ce am discutat cu AI-ul:**
  - Construirea rutelor CRUD (`GET`, `POST`, `PUT`, `DELETE`) cu interogări parametrizate și `JOIN`-uri pentru afișarea numelor reale în interfață.
  - Diagnosticarea erorii `ENOENT: no such file or directory, open '/opt/render/project/src/package.json'` la primul deploy pe Render și rezolvarea sincronizării versiunilor între GitHub și Render.
- **Rezultat integrat:** Configurarea `Root Directory` pe `backend` în panoul Render, setarea variabilei de mediu `DATABASE_URL` pentru conexiunea la **Neon Tech** și realizarea interfeței SPA în `frontend/index.html` și `frontend/style.css`.

### Etapa 3 — Autentificare, Roluri (RBAC) și Ajustări UX

- **Ce am discutat cu AI-ul:**
  - Implementarea înregistrării și autentificării cu parole criptate (`bcryptjs`) și token-uri `JWT` (`backend/middleware/auth.js` și `backend/routes/auth.js`).
  - Rezolvarea erorilor de dependențe lipsă la rulare (`Cannot find module 'cors'` și instalarea corectă a pachetului `bcryptjs`).
  - Personalizarea interfeței de login la cererea mea: adăugarea butonului **Show/Hide Password** (iconiță ochi deschis/închis) pe câmpurile de parolă și păstrarea doar a butoanelor demo pentru **Trainer** și **Client** (ascunzând butonul rapid pentru Admin).
- **Rezultat integrat:** Separarea completă a accesului pe cele 3 roluri (`Admin`, `Trainer`, `Client`) atât în middleware-ul API, cât și în meniul din frontend.

### Etapa 4 — Performanță (Indecși PostgreSQL și Load Test)

- **Ce am discutat cu AI-ul:** Explicația practică a diferenței dintre _Sequential Scan_ și _Index Scan_, alegerea coloanelor potrivite pentru indecși B-Tree și realizarea unui test de stres fără dependențe externe.
- **Rezultat integrat:** Fișierele `backend/indexes.sql`, `backend/apply_indexes.js` (care rulează `EXPLAIN ANALYZE` înainte și după indecși) și `backend/load_test.js` (simulare cu 50 de utilizatori concurenți timp de 10 secunde).

### Etapa 5 & Etapa 6 — Rapoarte (PDF, CSV, Excel) și Pregătirea Susținerii

- **Ce am discutat cu AI-ul:**
  - Generarea rapoartelor direct din backend fără librării masive (pentru a nu depăși memoria pe Render).
  - Structurarea prezentării proiectului și redactarea documentației tehnice (`README.md` și `DECISIONS.md`).
- **Rezultat integrat:** Modulul `backend/routes/reports.js` (export PDF 1.4 nativ, CSV UTF-8 cu BOM și Excel `.xls`) și secțiunea dedicată _Rapoarte & Export_ din interfață.

---

## 3. Contribuția Personală și Validarea Codului

Toate componentele generate sau sugerate de AI au fost integrate și verificate manual:

1. **Configurarea infrastructurii:** Crearea și administrarea bazei de date pe **Neon Tech**, a repository-ului **GitHub** și a serviciului web pe **Render**.
2. **Testare funcțională:** Verificarea fiecărei operații CRUD, a permisiunilor pe fiecare rol (`Admin`, `Trainer`, `Client`), a calculului automat al datei de expirare a abonamentelor și a descărcării rapoartelor PDF/CSV/Excel.
3. **Ajustări de interfață și flux:** Adaptarea elementelor vizuale din `style.css` și a comportamentului formularului de autentificare conform cerințelor proprii.
