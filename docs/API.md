# API Reference (Resume)

Base URL:
`/dashboard/BibliothequeNumerique/BibliothequeNumerique_Backend/public/index.php`

Toutes les routes sont prefixees par `/api/...`.

## Auth

- `POST /api/auth/login`
- `POST /api/auth/login-user`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `POST /api/auth/refresh`
- `POST /api/auth/password/request`
- `POST /api/auth/password/reset`
- `PUT /api/auth/profile`
- `POST /api/auth/password/change`

## Livres

- `GET /api/livres`
- `POST /api/livres`
- `PUT /api/livres/{id}`
- `DELETE /api/livres/{id}`

## Utilisateurs

- `GET /api/utilisateurs`
- `POST /api/utilisateurs`
- `PUT /api/utilisateurs/{id}`
- `DELETE /api/utilisateurs/{id}`

## Emprunts

- `GET /api/emprunts`
- `POST /api/emprunts`
- `POST /api/emprunts/valider`
- `PUT /api/emprunts/{id}/statut`

Notes:
- creation emprunt bloquee si stock indisponible (demander reservation),
- validation attribue exemplaire + met a jour stock + notification/mail.

## Reservations

- `GET /api/reservations`
- `POST /api/reservations`
- `PUT /api/reservations/{id}/statut`
- `DELETE /api/reservations/{id}`

Note:
- la reservation d'un livre disponible est refusee (faire demande d'emprunt).

## Categories

- `GET /api/categories`
- `POST /api/categories`
- `PUT /api/categories/{id}`
- `DELETE /api/categories/{id}`

## Inventaires

- `GET /api/inventaires`
- `POST /api/inventaires`
- `POST /api/inventaires/apply`

## Notifications

- `GET /api/notifications`
- `POST /api/notifications/reminders`
- `POST /api/notifications/dispatch`
- `POST /api/notifications/{id}/resend`

## Settings

- `GET /api/settings`
- `PUT /api/settings`

## Admin techniques

- `POST /api/admin/reset`
- `POST /api/admin/seed/pending-emprunts`
- `POST /api/admin/mail/test`

## Espace lecteur (site)

- `GET /api/public/livres`
- `GET /api/site/emprunts`
- `POST /api/site/emprunts`
- `GET /api/site/reservations`
- `POST /api/site/reservations`
- `PUT /api/site/reservations/{id}/statut`
- `GET /api/site/notifications`

## Codes HTTP frequents

- `200/201`: succes
- `401`: non authentifie
- `403`: interdit (compte inactif, role, etc.)
- `404`: ressource introuvable
- `409`: conflit metier (stock, limite, statut incompatible)
- `422`: validation formulaire
- `500`: erreur interne serveur

