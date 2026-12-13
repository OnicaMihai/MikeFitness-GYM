const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken, requireRole } = require('../middleware/auth');

function cleanText(str) {
  return String(str || '')
    .replace(/ă/g, 'a').replace(/Ă/g, 'A')
    .replace(/â/g, 'a').replace(/Â/g, 'A')
    .replace(/î/g, 'i').replace(/Î/g, 'I')
    .replace(/ș/g, 's').replace(/Ș/g, 'S')
    .replace(/ț/g, 't').replace(/Ț/g, 'T')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function buildPdfBuffer(lines) {
  let contentStream = 'BT\n/F2 16 Tf\n50 790 Td\n(MIKEFIT GYM - RAPORT ACTIVITATE SI INCASARI) Tj\n';
  contentStream += '/F1 10 Tf\n0 -20 Td\n(Generat la: ' + cleanText(new Date().toLocaleString('ro-RO')) + ') Tj\n';
  contentStream += '0 -14 Td\n(--------------------------------------------------------------------------------) Tj\n';

  let yOffset = -22;
  for (const line of lines) {
    const font = line.bold ? '/F2 11 Tf' : '/F1 10 Tf';
    contentStream += `${font}\n0 ${yOffset} Td\n(${cleanText(line.text)}) Tj\n`;
    yOffset = -16;
  }
  contentStream += 'ET';

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'latin1')} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, 'latin1');
}

// 1. RAPORT CSV: Abonamente Clienți
router.get('/subscriptions/csv', verifyToken, requireRole(1, 2), async (req, res) => {
  try {
    const result = await db.query(`
      SELECT s.id, u.nume AS client, u.email, m.denumire AS pachet, m.pret,
             s.data_start, s.data_sfarsit, s.status
      FROM subscriptions s
      JOIN users u ON s.client_id = u.id
      JOIN membership_types m ON s.membership_type_id = m.id
      ORDER BY s.id ASC
    `);

    const header = 'ID,Client,Email,Pachet Abonament,Pret (RON),Data Start,Data Expirare,Status\n';
    const rows = result.rows.map(r => [
      r.id,
      `"${r.client}"`,
      `"${r.email}"`,
      `"${r.pachet}"`,
      r.pret,
      String(r.data_start).split('T')[0],
      String(r.data_sfarsit).split('T')[0],
      r.status
    ].join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="raport_abonamente_mikefit.csv"');
    res.send('\uFEFF' + header + rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. RAPORT EXCEL (.xls): Orar și Grad de Ocupare Clase
router.get('/classes/excel', verifyToken, requireRole(1, 2), async (req, res) => {
  try {
    const result = await db.query(`
      SELECT fc.id, fc.titlu, u.nume AS trainer, fc.sala, fc.data_ora, fc.capacitate_maxima,
             COUNT(b.id) FILTER (WHERE b.status = 'confirmata') AS inscrisi
      FROM fitness_classes fc
      JOIN users u ON fc.trainer_id = u.id
      LEFT JOIN bookings b ON b.class_id = fc.id
      GROUP BY fc.id, u.nume
      ORDER BY fc.data_ora ASC
    `);

    const tableRows = result.rows.map(r => {
      const grad = Math.round((Number(r.inscrisi) / Number(r.capacitate_maxima)) * 100);
      return `
        <tr>
          <td>${r.id}</td>
          <td>${r.titlu}</td>
          <td>${r.trainer}</td>
          <td>${r.sala}</td>
          <td>${new Date(r.data_ora).toLocaleString('ro-RO')}</td>
          <td>${r.inscrisi}</td>
          <td>${r.capacitate_maxima}</td>
          <td>${grad}%</td>
        </tr>`;
    }).join('');

    const excelHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8"></head>
      <body>
        <table border="1">
          <tr style="background:#0f172a;color:#ffffff;font-weight:bold;">
            <th>ID</th><th>Clasa Fitness</th><th>Antrenor</th><th>Sala</th>
            <th>Data si Ora</th><th>Locuri Rezervate</th><th>Capacitate Maxima</th><th>Grad Ocupare</th>
          </tr>
          ${tableRows}
        </table>
      </body>
      </html>`;

    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="raport_clase_mikefit.xls"');
    res.send(excelHtml);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. RAPORT PDF: Sinteză Generală Sală & Venituri
router.get('/summary/pdf', verifyToken, requireRole(1, 2), async (req, res) => {
  try {
    const [usersRes, subsRes, classesRes] = await Promise.all([
      db.query('SELECT COUNT(*) AS total FROM users'),
      db.query(`
        SELECT s.status, m.denumire, m.pret, u.nume AS client
        FROM subscriptions s
        JOIN membership_types m ON s.membership_type_id = m.id
        JOIN users u ON s.client_id = u.id
        ORDER BY s.id DESC
      `),
      db.query(`
        SELECT fc.titlu, fc.sala, fc.capacitate_maxima, u.nume AS trainer,
               COUNT(b.id) FILTER (WHERE b.status = 'confirmata') AS inscrisi
        FROM fitness_classes fc
        JOIN users u ON fc.trainer_id = u.id
        LEFT JOIN bookings b ON b.class_id = fc.id
        GROUP BY fc.id, u.nume
        ORDER BY fc.id ASC
      `)
    ]);

    const activeSubs = subsRes.rows.filter(s => s.status === 'activ');
    const totalRevenue = activeSubs.reduce((acc, s) => acc + parseFloat(s.pret), 0);

    const pdfLines = [
      { bold: true, text: '1. INDICATORI GENERALI (KPI)' },
      { bold: false, text: `Total utilizatori inregistrati: ${usersRes.rows[0].total}` },
      { bold: false, text: `Abonamente active in prezent: ${activeSubs.length} (din ${subsRes.rows.length} totale)` },
      { bold: false, text: `Valoare totala abonamente active: ${totalRevenue.toFixed(2)} RON` },
      { bold: false, text: ' ' },
      { bold: true, text: '2. SITUATIE CLASE DE ANTRENAMENT' },
      ...classesRes.rows.map(c => ({
        bold: false,
        text: `- ${c.titlu} (${c.sala}) | Antrenor: ${c.trainer} | Ocupare: ${c.inscrisi}/${c.capacitate_maxima} locuri`
      })),
      { bold: false, text: ' ' },
      { bold: true, text: '3. ULTIMELE ABONAMENTE INREGISTRATE' },
      ...subsRes.rows.slice(0, 12).map(s => ({
        bold: false,
        text: `- ${s.client} | ${s.denumire} (${s.pret} RON) | Status: ${s.status.toUpperCase()}`
      }))
    ];

    const pdfBuffer = buildPdfBuffer(pdfLines);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="raport_general_mikefit.pdf"');
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;