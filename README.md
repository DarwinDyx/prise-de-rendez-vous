# Plateforme de prise de rendez-vous - Clinique

Projet etudiant minimal avec :

- Front-end : React avec Vite
- Back-end : Node.js avec Express
- Base de donnees : MySQL via XAMPP/phpMyAdmin

## 1. Structure

```text
backend/   API Node.js + Express + MySQL
frontend/  Interface React
```

## 2. Base de donnees MySQL XAMPP

1. Ouvrir XAMPP.
2. Demarrer `Apache` et `MySQL`.
3. Aller sur `http://localhost/phpmyadmin`.
4. Option simple : creer une base nommee `clinique_rdv`.
5. Option automatique : laisser le script Node creer la base avec `npm run init-db`.

La configuration par defaut utilise :

```text
host: 127.0.0.1
port: 3306
user: root
password: vide
database: clinique_rdv
```

Si votre MySQL XAMPP a un mot de passe, copier `backend/.env.example` vers `backend/.env`, puis modifier `DB_PASSWORD`.

## 3. Lancer le back-end Node.js

```bash
cd backend
npm install
npm run init-db
npm run dev
```

API disponible sur `http://127.0.0.1:8000/api/`.

Endpoints :

- `GET /api/medecins/`
- `GET /api/medecins/:id/disponibilites/`
- `POST /api/rendezvous/create/`
- `GET /api/rendezvous/`
- `GET /api/rendezvous/?medecin=1`

Exemple de body pour creer un rendez-vous :

```json
{
  "disponibilite_id": 1,
  "nom_client": "Rakoto",
  "prenom_client": "Jean",
  "telephone": "0340000000"
}
```

Quand un rendez-vous est confirme, le backend passe automatiquement la disponibilite a `est_libre = false`.

## 4. Lancer le front-end React

Dans un deuxieme terminal :

```bash
cd frontend
npm install
npm run dev
```

Application disponible sur `http://localhost:5173`.

## 5. Fonctionnalites pour la soutenance

La barre de navigation contient trois modes :

- `Mode Client` : choix du medecin, choix du creneau libre, formulaire client.
- `Espace Secretariat` : tableau de tous les rendez-vous.
- `Espace Medecin` : choix du medecin puis tableau de ses rendez-vous.

## 6. Script SQL manuel

Si vous preferez passer par phpMyAdmin, vous pouvez importer le fichier :

```text
backend/schema.sql
```

Ensuite, lancez quand meme :

```bash
cd backend
npm run init-db
```

pour ajouter les medecins et les disponibilites de demonstration.
