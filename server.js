/**
 * Rwanda Travel — Express Backend Server
 * Uses sql.js (pure JS SQLite) for zero-dependency data persistence.
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');
require('dotenv').config();
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const dbDir = path.join(__dirname, 'db');
const dbPath = path.join(dbDir, 'rwanda_travel.db');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

let db;

async function initDB() {
  const SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    const buf = fs.readFileSync(dbPath);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT DEFAULT '',
      nationality TEXT DEFAULT '', trip_type TEXT NOT NULL,
      check_in TEXT NOT NULL, check_out TEXT NOT NULL,
      guests INTEGER NOT NULL DEFAULT 1, accommodation TEXT DEFAULT '',
      budget TEXT DEFAULT '', special_requests TEXT DEFAULT '',
      status TEXT DEFAULT 'pending', created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
      status TEXT DEFAULT 'unread', created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS newsletter (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  saveDB();
  console.log('✅ Database initialized');
}

function saveDB() {
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

// ===== EMAIL CONFIGURATION =====
let transporter;

// Create an Ethereal test account on the fly if no SMTP credentials are provided in .env
nodemailer.createTestAccount().then(testAccount => {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.ethereal.email",
    port: process.env.EMAIL_PORT || 587,
    secure: process.env.EMAIL_PORT == 465,
    auth: {
      user: process.env.EMAIL_USER || testAccount.user,
      pass: process.env.EMAIL_PASS || testAccount.pass,
    },
  });
  console.log('📧 Email transporter initialized');
});

const sendBookingEmail = async (bookingDetails) => {
  if (!transporter) return;
  const mailOptions = {
    from: '"Rwanda Travel Concierge" <concierge@rwandatravel.com>',
    to: bookingDetails.email,
    subject: "Your Rwanda Expedition Request is Confirmed!",
    html: `
      <h2>Hello ${bookingDetails.name},</h2>
      <p>Thank you for choosing Rwanda Travel for your upcoming adventure!</p>
      <p>We have received your booking request for the <strong>${bookingDetails.trip_type}</strong> expedition from <strong>${bookingDetails.check_in}</strong> to <strong>${bookingDetails.check_out}</strong> for <strong>${bookingDetails.guests}</strong> guests.</p>
      <p><strong>What happens next?</strong></p>
      <ul>
        <li>One of our expert concierges is reviewing your request.</li>
        <li>We will check the availability of permits for your dates.</li>
        <li>You will receive a detailed itinerary and payment link within 24 hours.</li>
      </ul>
      <p>If you have any immediate questions, simply reply to this email.</p>
      <br>
      <p>Warm regards,</p>
      <p><strong>The Rwanda Travel Team</strong></p>
    `
  };
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✉️ Booking confirmation email sent! View it here: %s", nodemailer.getTestMessageUrl(info) || info.messageId);
  } catch (err) {
    console.error("Failed to send booking email:", err);
  }
};

const sendInquiryEmailToAdmin = async (inquiryDetails) => {
  if (!transporter) return;
  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER || '"Admin" <admin@rwandatravel.com>';
  const mailOptions = {
    from: '"Rwanda Travel System" <system@rwandatravel.com>',
    to: adminEmail,
    subject: `New Inquiry from ${inquiryDetails.name}`,
    html: `
      <h2>New Contact Inquiry</h2>
      <p><strong>Name:</strong> ${inquiryDetails.name}</p>
      <p><strong>Email:</strong> ${inquiryDetails.email}</p>
      <p><strong>Message:</strong></p>
      <blockquote style="border-left: 4px solid #ccc; padding-left: 10px;">${inquiryDetails.message}</blockquote>
      <p><em>Please reply directly to ${inquiryDetails.email} to respond.</em></p>
    `
  };
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✉️ Inquiry alert email sent! View it here: %s", nodemailer.getTestMessageUrl(info) || info.messageId);
  } catch (err) {
    console.error("Failed to send inquiry email:", err);
  }
};

// ===== API ROUTES =====
app.post('/api/bookings', (req, res) => {
  try {
    const { name, email, phone, nationality, trip_type, check_in, check_out, guests, accommodation, budget, special_requests } = req.body;
    if (!name || !email || !trip_type || !check_in || !check_out || !guests) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    db.run(
      `INSERT INTO bookings (name,email,phone,nationality,trip_type,check_in,check_out,guests,accommodation,budget,special_requests) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [name, email, phone||'', nationality||'', trip_type, check_in, check_out, guests, accommodation||'', budget||'', special_requests||'']
    );
    saveDB();
    const id = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
    console.log(`📋 New booking #${id} from ${name} (${email})`);
    res.status(201).json({ success: true, message: 'Booking received!', booking_id: id });
    
    // Send confirmation email to user asynchronously
    sendBookingEmail({ name, email, trip_type, check_in, check_out, guests, accommodation });
  } catch (err) {
    console.error('Booking error:', err.message);
    res.status(500).json({ error: 'Failed to process booking' });
  }
});

app.post('/api/inquiries', (req, res) => {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message) return res.status(400).json({ error: 'Missing required fields' });
    db.run('INSERT INTO inquiries (name,email,message) VALUES (?,?,?)', [name, email, message]);
    saveDB();
    console.log(`✉️  New inquiry from ${name}`);
    res.status(201).json({ success: true, message: 'Inquiry received!' });
    
    // Send alert email to admin asynchronously
    sendInquiryEmailToAdmin({ name, email, message });
  } catch (err) {
    console.error('Inquiry error:', err.message);
    res.status(500).json({ error: 'Failed to process inquiry' });
  }
});

app.post('/api/newsletter', (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });
    db.run('INSERT OR IGNORE INTO newsletter (email) VALUES (?)', [email]);
    saveDB();
    res.status(201).json({ success: true, message: 'Subscribed!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

app.get('/api/bookings', (req, res) => {
  try {
    const result = db.exec('SELECT * FROM bookings ORDER BY created_at DESC');
    const bookings = result.length ? result[0].values.map(row => {
      const obj = {};
      result[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    res.json({ bookings, total: bookings.length });
  } catch (err) { res.status(500).json({ error: 'Failed to fetch bookings' }); }
});

app.get('/api/inquiries', (req, res) => {
  try {
    const result = db.exec('SELECT * FROM inquiries ORDER BY created_at DESC');
    const inquiries = result.length ? result[0].values.map(row => {
      const obj = {};
      result[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    res.json({ inquiries, total: inquiries.length });
  } catch (err) { res.status(500).json({ error: 'Failed to fetch inquiries' }); }
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// Start
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🌿 Rwanda Travel Server: http://localhost:${PORT}`);
    console.log(`📂 Static files: ${__dirname}`);
    console.log(`🗄️  Database: ${dbPath}\n`);
  });
});

process.on('SIGINT', () => {
  if (db) { saveDB(); db.close(); }
  console.log('\n👋 Server shut down');
  process.exit(0);
});
