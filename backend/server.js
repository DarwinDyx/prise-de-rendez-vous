import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import nodemailer from "nodemailer";

import { pool } from "./db.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 8000);

app.use(cors({ origin: "*" }));
app.use(express.json());

// Format helper
function formatTime(time) {
  return String(time || "").slice(0, 5);
}

// Mailer variables
let transporter;
let testAccountUrl = null;

// Initialize Mailer and Database Column Migration
async function initServer() {
  // 1. Database migration: ensure email column exists
  try {
    const [columns] = await pool.query("SHOW COLUMNS FROM rendezvous LIKE 'email'");
    if (columns.length === 0) {
      await pool.query("ALTER TABLE rendezvous ADD COLUMN email VARCHAR(150) NOT NULL DEFAULT ''");
      console.log("Database Migration: Added 'email' column to 'rendezvous' table.");
    } else {
      console.log("Database Migration: 'email' column already exists.");
    }
  } catch (err) {
    console.error("Database Migration Error:", err.message);
  }

  // 2. Mailer Transport initialization
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log("Mailer: Initialized with custom SMTP settings.");
  } else {
    // Generate Ethereal test account for out-of-the-box local demos
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      testAccountUrl = testAccount.web;
      console.log(`Mailer: Ethereal test account created: ${testAccount.user}`);
      console.log(`Mailer: Check Ethereal inbox at: ${testAccountUrl}`);
    } catch (err) {
      console.error("Mailer: Ethereal initialization failed:", err.message);
    }
  }
}

initServer();

app.get("/", (req, res) => {
  res.json({ message: "API Clinique RDV avec Node.js, MySQL et Nodemailer" });
});

app.get("/api/medecins/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, nom, specialite FROM medecins ORDER BY nom");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
});

app.get("/api/medecins/:id/disponibilites/", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
        id,
        medecin_id AS medecin,
        DATE_FORMAT(date, '%Y-%m-%d') AS date,
        TIME_FORMAT(heure, '%H:%i:%s') AS heure,
        est_libre
      FROM disponibilites
      WHERE medecin_id = ? AND est_libre = TRUE
      ORDER BY date, heure`,
      [req.params.id],
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
});

app.post("/api/rendezvous/create/", async (req, res) => {
  const { disponibilite_id, nom_client, prenom_client, telephone, email } = req.body;

  if (!disponibilite_id || !nom_client || !prenom_client || !telephone || !email) {
    return res.status(400).json({ message: "Tous les champs sont obligatoires (y compris l'email)." });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [disponibilites] = await connection.execute(
      `SELECT id, medecin_id, DATE_FORMAT(date, '%Y-%m-%d') AS date, TIME_FORMAT(heure, '%H:%i:%s') AS heure, est_libre
       FROM disponibilites
       WHERE id = ?
       FOR UPDATE`,
      [disponibilite_id],
    );

    if (disponibilites.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Disponibilite introuvable." });
    }

    const disponibilite = disponibilites[0];
    if (!disponibilite.est_libre) {
      await connection.rollback();
      return res.status(400).json({ message: "Ce creneau est deja reserve." });
    }

    const [result] = await connection.execute(
      `INSERT INTO rendezvous (medecin_id, nom_client, prenom_client, telephone, email, date, heure)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        disponibilite.medecin_id,
        nom_client,
        prenom_client,
        telephone,
        email,
        disponibilite.date,
        disponibilite.heure,
      ],
    );

    await connection.execute("UPDATE disponibilites SET est_libre = FALSE WHERE id = ?", [
      disponibilite_id,
    ]);

    await connection.commit();

    const [[rendezVous]] = await pool.execute(
      `SELECT
        r.id,
        r.medecin_id AS medecin,
        m.nom AS medecin_nom,
        m.specialite AS medecin_specialite,
        r.nom_client,
        r.prenom_client,
        r.telephone,
        r.email,
        DATE_FORMAT(r.date, '%Y-%m-%d') AS date,
        TIME_FORMAT(r.heure, '%H:%i:%s') AS heure
      FROM rendezvous r
      JOIN medecins m ON m.id = r.medecin_id
      WHERE r.id = ?`,
      [result.insertId],
    );

    // Send Confirmation Email asynchronously in the background
    let previewUrl = null;
    if (transporter) {
      try {
        const info = await transporter.sendMail({
          from: '"Clinique RDV" <no-reply@cliniquerdv.fr>',
          to: email,
          subject: `Confirmation de votre rendez-vous - Dr. ${rendezVous.medecin_nom}`,
          text: `Bonjour ${prenom_client} ${nom_client},\n\nVotre rendez-vous avec le Dr. ${rendezVous.medecin_nom} (${rendezVous.medecin_specialite}) est confirmé pour le ${rendezVous.date} à ${formatTime(rendezVous.heure)}.\n\nTéléphone de contact : ${telephone}\n\nCordialement,\nL'équipe de la Clinique`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #eee; border-radius: 8px;">
              <h2 style="color: #2563EB;">Confirmation de votre rendez-vous</h2>
              <p>Bonjour <strong>${prenom_client} ${nom_client}</strong>,</p>
              <p>Nous vous confirmons votre rendez-vous médical :</p>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr style="background-color: #f9f9f9;">
                  <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Médecin</td>
                  <td style="padding: 10px; border: 1px solid #ddd;">Dr. ${rendezVous.medecin_nom} (${rendezVous.medecin_specialite})</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Date</td>
                  <td style="padding: 10px; border: 1px solid #ddd;">${rendezVous.date}</td>
                </tr>
                <tr style="background-color: #f9f9f9;">
                  <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Heure</td>
                  <td style="padding: 10px; border: 1px solid #ddd;">${formatTime(rendezVous.heure)}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Téléphone</td>
                  <td style="padding: 10px; border: 1px solid #ddd;">${telephone}</td>
                </tr>
              </table>
              <p style="color: #666; font-size: 12px; margin-top: 30px;">
                Ceci est un message automatique de la Clinique RDV. Merci de ne pas y répondre directement.
              </p>
            </div>
          `,
        });

        if (nodemailer.getTestMessageUrl) {
          previewUrl = nodemailer.getTestMessageUrl(info) || null;
          if (previewUrl) {
            console.log(`Mailer: Email sent. Preview URL: ${previewUrl}`);
          }
        }
      } catch (err) {
        console.error("Mailer: Error sending email:", err.message);
      }
    }

    return res.status(201).json({ ...rendezVous, previewUrl });
  } catch (error) {
    await connection.rollback();
    return res.status(500).json({ message: "Erreur serveur", error: error.message });
  } finally {
    connection.release();
  }
});

app.get("/api/rendezvous/", async (req, res) => {
  try {
    const params = [];
    let where = "";

    if (req.query.medecin) {
      where = "WHERE r.medecin_id = ?";
      params.push(req.query.medecin);
    }

    const [rows] = await pool.execute(
      `SELECT
        r.id,
        r.medecin_id AS medecin,
        m.nom AS medecin_nom,
        m.specialite AS medecin_specialite,
        r.nom_client,
        r.prenom_client,
        r.telephone,
        r.email,
        DATE_FORMAT(r.date, '%Y-%m-%d') AS date,
        TIME_FORMAT(r.heure, '%H:%i:%s') AS heure
      FROM rendezvous r
      JOIN medecins m ON m.id = r.medecin_id
      ${where}
      ORDER BY r.date, r.heure`,
      params,
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
});

app.put("/api/disponibilites/:id/", async (req, res) => {
  const { est_libre } = req.body;
  try {
    await pool.execute("UPDATE disponibilites SET est_libre = ? WHERE id = ?", [est_libre, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
});

app.get("/api/medecins/:id/all_disponibilites/", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, DATE_FORMAT(date, '%Y-%m-%d') AS date, TIME_FORMAT(heure, '%H:%i:%s') AS heure, est_libre
       FROM disponibilites
       WHERE medecin_id = ?
       ORDER BY date, heure`,
      [req.params.id],
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
});

app.listen(port, () => {
  console.log(`API disponible sur http://127.0.0.1:${port}`);
});
