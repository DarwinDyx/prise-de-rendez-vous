import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const config = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  multipleStatements: true,
};

const database = process.env.DB_NAME || "clinique_rdv";

const medecins = [
  ["Rakoto", "Généraliste"],
  ["Rabe", "Pédiatre"],
  ["Andriamialy", "Cardiologue"],
  ["Ranaivo", "Chirurgien"],
  ["Samy", "Généraliste"],
  ["Razafy", "Pédiatre"],
  ["Mika", "Spécialiste"],
  ["Lova", "Chirurgien"],
];

const heures = ["08:00:00", "09:00:00", "10:00:00", "11:00:00", "14:00:00", "15:00:00", "16:00:00"];

/**
 * Retourne la date au format YYYY-MM-DD en tenant compte du fuseau local
 */
function formatLocalDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function main() {
  const connection = await mysql.createConnection(config);

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
  await connection.query(`USE \`${database}\``);

  await connection.query(`
    DROP TABLE IF EXISTS rendezvous;
    DROP TABLE IF EXISTS disponibilites;
    DROP TABLE IF EXISTS medecins;

    CREATE TABLE medecins (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nom VARCHAR(100) NOT NULL,
      specialite VARCHAR(100) NOT NULL
    );

    CREATE TABLE disponibilites (
      id INT AUTO_INCREMENT PRIMARY KEY,
      medecin_id INT NOT NULL,
      date DATE NOT NULL,
      heure TIME NOT NULL,
      est_libre BOOLEAN NOT NULL DEFAULT TRUE,
      UNIQUE KEY unique_disponibilite (medecin_id, date, heure),
      CONSTRAINT fk_disponibilite_medecin
        FOREIGN KEY (medecin_id) REFERENCES medecins(id)
        ON DELETE CASCADE
    );

    CREATE TABLE rendezvous (
      id INT AUTO_INCREMENT PRIMARY KEY,
      medecin_id INT NOT NULL,
      nom_client VARCHAR(100) NOT NULL,
      prenom_client VARCHAR(100) NOT NULL,
      telephone VARCHAR(30) NOT NULL,
      email VARCHAR(150) NOT NULL,
      date DATE NOT NULL,
      heure TIME NOT NULL,
      CONSTRAINT fk_rendezvous_medecin
        FOREIGN KEY (medecin_id) REFERENCES medecins(id)
        ON DELETE CASCADE
    );
  `);

  // Insertion des médecins
  for (const [nom, specialite] of medecins) {
    await connection.execute(
      "INSERT INTO medecins (nom, specialite) VALUES (?, ?)",
      [nom, specialite],
    );
  }

  const [dbMedecins] = await connection.query("SELECT id FROM medecins");
  
  // Calcul du lundi de la semaine actuelle
  const now = new Date();
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek + 1);

  console.log("Génération des créneaux à partir du lundi :", formatLocalDate(monday));

  for (const medecin of dbMedecins) {
    // Pour chaque jour du Lundi au Vendredi (5 jours)
    for (let i = 0; i < 5; i++) {
      const currentDate = new Date(monday);
      currentDate.setDate(monday.getDate() + i);
      const dateStr = formatLocalDate(currentDate);
      
      for (const heure of heures) {
        await connection.execute(
          "INSERT INTO disponibilites (medecin_id, date, heure, est_libre) VALUES (?, ?, ?, TRUE)",
          [medecin.id, dateStr, heure],
        );
      }
    }
  }

  await connection.end();
  console.log("Base de données réinitialisée avec succès (Lundi-Vendredi).");
}

main().catch((error) => {
  console.error("Erreur initialisation DB:", error.message);
  process.exit(1);
});
