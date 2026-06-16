CREATE DATABASE IF NOT EXISTS clinique_rdv;
USE clinique_rdv;

CREATE TABLE IF NOT EXISTS medecins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  specialite VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS disponibilites (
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

CREATE TABLE IF NOT EXISTS rendezvous (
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
