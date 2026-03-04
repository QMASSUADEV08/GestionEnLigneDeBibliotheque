# BibliothequeNumerique

Application de gestion de bibliotheque scolaire avec:
- backend PHP (API REST, MySQL, notifications, mails, PDF),
- frontend admin React (gestion complete),
- frontend site React (espace lecteur).

## 1. Architecture du projet

```text
BibliothequeNumerique/
|- BibliothequeNumerique_Backend/            # API PHP + logique metier + SQL
|  |- public/index.php                       # Point d'entree HTTP
|  |- src/controllers/                       # Endpoints API
|  |- src/models/                            # Acces base de donnees
|  |- src/core/                              # Router, DB, Mailer, PDF, etc.
|  |- src/routes/api.php                     # Declaration des routes
|  |- sql/schema.sql                         # Schema MySQL
|  `- storage/                               # Config runtime + assets (logos)
`- BibliothequeNumerique_Frondend/
   |- admin-bibliotheque-frontend/           # Interface admin React + Vite
   `- site-bibliotheque-frontend/            # Interface lecteur React + Vite
```

## 2. Fonctionnalites principales

- Gestion des livres, categories, utilisateurs.
- Emprunts: demande, validation par code, prolongation, retour.
- Reservations: file d'attente, confirmation/annulation.
- Inventaire: creation et application des ecarts de stock.
- Notifications et relances automatiques.
- Emails:
  - bienvenue utilisateur (avec code de connexion),
  - validation d'emprunt (avec fiche de sortie PDF en piece jointe),
  - relances de retour.

## 3. Regles metier importantes

### Emprunts / Reservations
- Si un livre est **disponible**: l'utilisateur fait une **demande d'emprunt**.
- Si un livre est **en rupture**: l'utilisateur fait une **reservation**.
- La creation d'un emprunt est bloquee quand `stock_disponible <= 0` (admin + site).
- Lors de la validation d'une demande d'emprunt:
  - un exemplaire est attribue,
  - le stock disponible diminue,
  - un email est envoye avec la fiche PDF.

### Relances
- Sequence configuree: **J-3, J-1, J, J+1** (penalite potentielle).

### Contraintes utilisateur
- Limite d'emprunts actifs parametree.
- Blocage possible si retard en cours.
- Suppression d'un utilisateur/livre bloquee si relations actives (emprunts, etc.).

## 4. Technologies

- Backend: PHP (sans framework), PDO MySQL.
- Frontend admin/site: React + Vite.
- Auth: token + refresh token.
- Mail: SMTP (Gmail possible) avec fallback `mail()`.
- PDF: generation interne (`SimplePdf`).

## 5. Installation locale (XAMPP)

## Prerequis
- PHP (XAMPP),
- MySQL/MariaDB,
- Node.js + npm.

## 5.1 Base de donnees
1. Creer la base et les tables via:
   - `BibliothequeNumerique_Backend/sql/schema.sql`
2. Verifier la config DB:
   - `BibliothequeNumerique_Backend/src/config/config.php`

## 5.2 Backend
1. Placer le projet sous `htdocs`.
2. Point d'entree API:
   - `http://localhost/dashboard/BibliothequeNumerique/BibliothequeNumerique_Backend/public/index.php`
3. Config mail runtime:
   - copier `BibliothequeNumerique_Backend/storage/config/mail.sample.php`
   - vers `BibliothequeNumerique_Backend/storage/config/mail.php`
   - puis renseigner SMTP.
4. Variables d'environnement local (optionnel):
   - `BN_JWT_SECRET` (laisser une valeur simple en local)
   - `BN_ALLOWED_ORIGINS` (laisser vide ou mettre `http://localhost:5173,http://localhost:5174`)
   - `BN_MAIL_DEBUG_RETURN_TOKEN=true`
   - `BN_ENABLE_DEMO_SEED=true` (si vous voulez reseeder les donnees demo)

## 5.3 Frontend admin
```bash
cd BibliothequeNumerique_Frondend/admin-bibliotheque-frontend
npm install
npm run dev
```

## 5.4 Frontend site
```bash
cd BibliothequeNumerique_Frondend/site-bibliotheque-frontend
npm install
npm run dev
```

## 6. URL utiles

- API backend:
  - `http://localhost/dashboard/BibliothequeNumerique/BibliothequeNumerique_Backend/public/index.php`
- Admin front (Vite):
  - `http://localhost:5173`
- Site front (Vite):
  - `http://localhost:5174`

`public/index.php` autorise les origines locales (localhost/127.0.0.1) pour simplifier les demos.

## 7. Mode demo vs base reelle

- L'admin et le site possedent un mode demo (mock data).
- Par defaut, le mode demo est **active** au premier lancement (si aucune preference locale n'existe).
- Pour desactiver, basculer le mode demo dans les pages Parametres (admin + site).
- Le seed demo backend est disponible pour le mode presentation locale.
- Les donnees fictives ne doivent pas etre poussees en base reelle.

## 8. Fichiers cles a connaitre

- Routage API: `BibliothequeNumerique_Backend/src/routes/api.php`
- Emprunts (logique centrale): `BibliothequeNumerique_Backend/src/controllers/EmpruntsController.php`
- Reservations: `BibliothequeNumerique_Backend/src/controllers/ReservationsController.php`
- Espace lecteur (emprunts/reservations): `BibliothequeNumerique_Backend/src/controllers/SiteController.php`
- Mail SMTP: `BibliothequeNumerique_Backend/src/core/Mailer.php`
- PDF fiche de sortie: `BibliothequeNumerique_Backend/src/core/SimplePdf.php`
- Appels API frontend admin: `BibliothequeNumerique_Frondend/admin-bibliotheque-frontend/src/services/api.js`
- Chargement global des donnees admin: `BibliothequeNumerique_Frondend/admin-bibliotheque-frontend/src/context/DataContext.jsx`

## 9. API

La liste complete des endpoints est documentee ici:
- `docs/API.md`

## 10. Depannage rapide

- "Erreur serveur" frontend:
  - verifier la reponse API dans l'onglet Network,
  - verifier les identifiants DB et SMTP.
- "Rien ne se passe au clic":
  - verifier que le token est present et valide,
  - verifier que les routes API repondent.
- Mail non recu:
  - verifier `mail.php` (host/port/tls/user/pass/from),
  - verifier le mot de passe d'application Gmail,
  - verifier dossier spam.
- Donnees qui restent a 0:
  - verifier mode demo actif/inactif,
  - verifier chargement API dans `DataContext`.

## 11. Controle qualite

Script unique de verification:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\qa.ps1
```

## 12. Securite (important)

- Ne jamais versionner de secrets (mots de passe SMTP, tokens, etc.).
- Utiliser des mots de passe d'application et les regenerer si exposes.
- Avant push GitHub public: verifier les fichiers de config sensibles.
