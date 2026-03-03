# Explication Simple Des 8 Diagrammes UML

Ce document explique les 8 diagrammes UML du projet avec des mots simples.

## 1) `cas-utilisation-global`

Fichier image:
- `docs/uml/exports/svg/cas-utilisation-global.svg`
- `docs/uml/exports/png/cas-utilisation-global.png`

Ce diagramme montre **qui fait quoi** dans le systeme.
- Acteurs: `Administrateur`, `Lecteur`, `Cron/Operateur`.
- Chaque acteur est lie a ses actions (connexion, gestion, emprunt, reservation, notifications).

En clair:
- L'admin gere la bibliotheque.
- Le lecteur consulte et fait ses demandes.
- Le job cron lance les relances automatiques.

## 2) `composants-runtime`

Fichier image:
- `docs/uml/exports/svg/composants-runtime.svg`
- `docs/uml/exports/png/composants-runtime.png`

Ce diagramme montre les **gros blocs techniques** et comment ils communiquent.
- Frontend admin React
- Frontend site React
- Backend PHP (routeur, controllers, models)
- MySQL
- SMTP/mail
- localStorage

En clair:
- L'admin front appelle l'API backend.
- Le backend parle a la base et au service mail.
- Le site front utilise aussi son stockage local.

## 3) `classes-metier-domaine-bdd`

Fichier image:
- `docs/uml/exports/svg/classes-metier-domaine-bdd.svg`
- `docs/uml/exports/png/classes-metier-domaine-bdd.png`

Ce diagramme montre les **objets metier** (tables principales) et leurs relations.
- `User`, `Livre`, `Exemplaire`, `Emprunt`, `Reservation`, `Notification`, etc.

En clair:
- Un utilisateur peut avoir plusieurs emprunts/reservations/notifications.
- Un livre peut avoir plusieurs exemplaires et plusieurs emprunts.
- Un inventaire contient plusieurs lignes d'inventaire.

## 4) `classes-applicatives-backend`

Fichier image:
- `docs/uml/exports/svg/classes-applicatives-backend.svg`
- `docs/uml/exports/png/classes-applicatives-backend.png`

Ce diagramme montre l'**organisation du code backend**.
- `Router` envoie vers les `Controllers`.
- Les `Controllers` utilisent les `Models`.
- Les `Models` parlent a `Database`.
- Services transverses: `AuthMiddleware`, `Mailer`, `SimplePdf`, `Validator`.

En clair:
- C'est la vue "architecture logicielle" du backend PHP.

## 5) `sequence-login-refresh`

Fichier image:
- `docs/uml/exports/svg/sequence-login-refresh.svg`
- `docs/uml/exports/png/sequence-login-refresh.png`

Ce diagramme montre le **scenario de connexion** dans le temps.
- Le front envoie email/mot de passe.
- Le backend verifie l'utilisateur.
- Il cree `token` + `refresh_token`.
- Plus tard, le `refresh_token` permet de regenerer un token.

En clair:
- Il explique la securisation de session.

## 6) `sequence-validation-emprunt-admin`

Fichier image:
- `docs/uml/exports/svg/sequence-validation-emprunt-admin.svg`
- `docs/uml/exports/png/sequence-validation-emprunt-admin.png`

Ce diagramme montre la validation d'un emprunt par un admin.
- Verification du code de retrait.
- Attribution d'un exemplaire disponible.
- Mise a jour du stock.
- Creation d'une notification.
- Generation PDF + envoi mail.

En clair:
- C'est le coeur du flux "demande -> emprunt valide".

## 7) `sequence-retour-emprunt-reservation`

Fichier image:
- `docs/uml/exports/svg/sequence-retour-emprunt-reservation.svg`
- `docs/uml/exports/png/sequence-retour-emprunt-reservation.png`

Ce diagramme montre ce qui se passe au retour d'un livre.
- Passage du statut emprunt a `retourne`.
- Exemplaire remis `disponible`.
- Stock augmente.
- Verification de la file de reservation.
- Notification du prochain lecteur si besoin.

En clair:
- Il relie le retour d'emprunt et la gestion de la reservation.

## 8) `flux-admin-chargement-donnees`

Fichier image:
- `docs/uml/exports/svg/flux-admin-chargement-donnees.svg`
- `docs/uml/exports/png/flux-admin-chargement-donnees.png`

Ce diagramme montre le chargement des donnees dans l'interface admin.
- Si token present: `DataContext` lance plusieurs appels API en parallele.
- Les reponses alimentent les stores React.
- Sans token: donnees vides ou mode demo.

En clair:
- Il explique pourquoi le dashboard admin recupere beaucoup de donnees d'un coup.

---

## Resume ultra simple

- Cas d'utilisation: **les roles et leurs actions**
- Composants: **les blocs techniques**
- Classes metier: **les entites de donnees**
- Classes backend: **la structure du code**
- Sequences: **l'ordre des etapes d'un scenario**
- Flux admin: **comment les donnees arrivent dans l'UI**
