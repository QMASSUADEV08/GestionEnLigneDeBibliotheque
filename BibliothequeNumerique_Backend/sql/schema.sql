-- Bibliotheque Numerique schema
CREATE DATABASE IF NOT EXISTS bibliothequenumeriquebd CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bibliothequenumeriquebd;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(120) NOT NULL,
  genre VARCHAR(20) NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  role VARCHAR(30) NOT NULL DEFAULT 'Lecteur',
  statut VARCHAR(30) NOT NULL DEFAULT 'Actif',
  telephone VARCHAR(40) NULL,
  photo TEXT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(60) PRIMARY KEY,
  `value` TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS livres (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titre VARCHAR(200) NOT NULL,
  auteur VARCHAR(200) NOT NULL,
  categorie VARCHAR(120) NOT NULL,
  isbn VARCHAR(60) NULL,
  description TEXT NULL,
  couverture TEXT NULL,
  duree_emprunt_jours INT NULL DEFAULT NULL,
  stock_total INT NOT NULL DEFAULT 0,
  stock_disponible INT NOT NULL DEFAULT 0,
  date_ajout DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS exemplaires (
  id INT AUTO_INCREMENT PRIMARY KEY,
  livre_id INT NOT NULL,
  code_interne VARCHAR(50) NOT NULL UNIQUE,
  statut VARCHAR(30) NOT NULL DEFAULT 'disponible',
  created_at DATETIME NOT NULL,
  FOREIGN KEY (livre_id) REFERENCES livres(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exemplaire_historiques (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exemplaire_id INT NOT NULL,
  action VARCHAR(50) NOT NULL,
  note VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (exemplaire_id) REFERENCES exemplaires(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS emprunts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  livre_id INT NOT NULL,
  exemplaire_id INT NULL,
  code_retrait VARCHAR(40) NOT NULL UNIQUE,
  mode_retrait VARCHAR(20) NOT NULL DEFAULT 'sur_place',
  adresse_livraison TEXT NULL,
  telephone_livraison VARCHAR(40) NULL,
  fenetre_livraison VARCHAR(80) NULL,
  date_demande DATETIME NULL,
  date_validation DATETIME NULL,
  date_emprunt DATE NULL,
  retour_prevu DATE NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'en_attente',
  retard_jours INT NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (livre_id) REFERENCES livres(id) ON DELETE RESTRICT,
  FOREIGN KEY (exemplaire_id) REFERENCES exemplaires(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  livre_id INT NOT NULL,
  date_reservation DATE NOT NULL,
  statut VARCHAR(30) NOT NULL,
  file_attente INT NOT NULL DEFAULT 1,
  expiration DATE NULL,
  date_notification DATETIME NULL,
  date_confirmation DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (livre_id) REFERENCES livres(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(40) NOT NULL,
  canal VARCHAR(20) NOT NULL DEFAULT 'email',
  sujet VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  statut VARCHAR(20) NOT NULL DEFAULT 'cree',
  lu TINYINT(1) NOT NULL DEFAULT 0,
  lu_at DATETIME NULL,
  last_error TEXT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inventaires (
  id INT AUTO_INCREMENT PRIMARY KEY,
  categorie_id INT NOT NULL,
  statut VARCHAR(30) NOT NULL,
  admin_id INT NOT NULL,
  date_inventaire DATE NOT NULL,
  FOREIGN KEY (categorie_id) REFERENCES categories(id) ON DELETE RESTRICT,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS inventaire_lignes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  inventaire_id INT NOT NULL,
  livre_id INT NOT NULL,
  stock_systeme INT NOT NULL,
  stock_physique INT NOT NULL,
  ecart INT NOT NULL,
  note VARCHAR(255) NULL,
  FOREIGN KEY (inventaire_id) REFERENCES inventaires(id) ON DELETE CASCADE,
  FOREIGN KEY (livre_id) REFERENCES livres(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at INT NOT NULL,
  created_at INT NOT NULL,
  UNIQUE KEY uniq_token_hash (token_hash),
  KEY idx_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS auth_refresh_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at INT NOT NULL,
  created_at INT NOT NULL,
  UNIQUE KEY uniq_refresh_hash (token_hash),
  KEY idx_refresh_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at INT NOT NULL,
  used_at INT NULL,
  created_at INT NOT NULL,
  UNIQUE KEY uniq_reset_hash (token_hash),
  KEY idx_reset_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
