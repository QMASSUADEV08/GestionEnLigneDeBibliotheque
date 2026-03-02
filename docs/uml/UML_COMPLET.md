# Analyse UML - BibliothequeNumerique

Ce document couvre tout le projet:
- Backend PHP (API REST + logique metier + MySQL)
- Frontend Admin React (connecte a l API)
- Frontend Site React (routeur custom + localStorage, sans appels API actuellement)

## 1) Diagramme de cas d utilisation (global)

```mermaid
flowchart LR
  Admin[(Administrateur)]
  Lecteur[(Lecteur)]
  Job[(Cron/Operateur)]

  subgraph Systeme[BibliothequeNumerique]
    UC1[Se connecter]
    UC2[Gerer livres]
    UC3[Gerer categories]
    UC4[Gerer utilisateurs]
    UC5[Gerer emprunts]
    UC6[Valider code retrait]
    UC7[Gerer reservations]
    UC8[Executer inventaire]
    UC9[Configurer parametres]
    UC10[Lancer relances notifications]
    UC11[Consulter notifications]

    UC12[Consulter catalogue]
    UC13[Creer demande emprunt]
    UC14[Creer reservation]
    UC15[Confirmer/annuler reservation]
    UC16[Voir mes emprunts]
    UC17[Voir mes notifications]
  end

  Admin --> UC1
  Admin --> UC2
  Admin --> UC3
  Admin --> UC4
  Admin --> UC5
  Admin --> UC6
  Admin --> UC7
  Admin --> UC8
  Admin --> UC9
  Admin --> UC10
  Admin --> UC11

  Lecteur --> UC1
  Lecteur --> UC12
  Lecteur --> UC13
  Lecteur --> UC14
  Lecteur --> UC15
  Lecteur --> UC16
  Lecteur --> UC17

  Job --> UC10
```

## 2) Diagramme de composants (runtime)

```mermaid
flowchart TB
  subgraph Frontends
    A1[Admin React Vite]
    A2[Site React Vite]
  end

  subgraph BackendPHP[Backend PHP sans framework]
    B1[public/index.php]
    B2[Router]
    B3[Controllers]
    B4[Models]
    B5[AuthMiddleware]
    B6[Mailer]
    B7[SimplePdf]
  end

  DB[(MySQL)]
  SMTP[(SMTP/mail)]
  LS[(localStorage navigateur)]

  A1 -->|HTTP /api/*| B1
  B1 --> B2
  B2 --> B3
  B3 --> B5
  B3 --> B4
  B4 --> DB
  B3 --> B6
  B3 --> B7
  B6 --> SMTP

  A2 --> LS
  A2 -. "endpoints site prets: /api/site/*" .-> B1
```

## 3) Diagramme de classes metier (domaine + BDD)

```mermaid
classDiagram
  class User {
    +id: int
    +nom: string
    +email: string
    +role: string
    +statut: string
  }

  class Livre {
    +id: int
    +titre: string
    +auteur: string
    +categorie: string
    +stock_total: int
    +stock_disponible: int
    +duree_emprunt_jours: int?
  }

  class Exemplaire {
    +id: int
    +livre_id: int
    +code_interne: string
    +statut: disponible|emprunte|...
  }

  class Emprunt {
    +id: int
    +user_id: int
    +livre_id: int
    +exemplaire_id: int?
    +code_retrait: string
    +statut: string
    +date_demande: datetime
    +date_emprunt: date?
    +retour_prevu: date?
  }

  class Reservation {
    +id: int
    +user_id: int
    +livre_id: int
    +statut: active|notifiee|confirmee|annulee|expiree
    +file_attente: int
    +expiration: date?
  }

  class Notification {
    +id: int
    +user_id: int
    +type: string
    +canal: email|site
    +statut: cree|envoye|echec
  }

  class Categorie {
    +id: int
    +nom: string
  }

  class Inventaire {
    +id: int
    +categorie_id: int
    +admin_id: int
    +statut: string
    +date_inventaire: date
  }

  class InventaireLigne {
    +id: int
    +inventaire_id: int
    +livre_id: int
    +stock_systeme: int
    +stock_physique: int
    +ecart: int
  }

  class AuthToken {
    +id: int
    +user_id: int
    +token_hash: string
    +expires_at: int
  }

  class AuthRefreshToken {
    +id: int
    +user_id: int
    +token_hash: string
    +expires_at: int
  }

  class PasswordReset {
    +id: int
    +user_id: int
    +token_hash: string
    +expires_at: int
    +used_at: int?
  }

  User "1" --> "0..*" Emprunt
  User "1" --> "0..*" Reservation
  User "1" --> "0..*" Notification
  User "1" --> "0..*" Inventaire : admin_id
  User "1" --> "0..*" AuthToken
  User "1" --> "0..*" AuthRefreshToken
  User "1" --> "0..*" PasswordReset

  Livre "1" --> "0..*" Exemplaire
  Livre "1" --> "0..*" Emprunt
  Livre "1" --> "0..*" Reservation
  Livre "1" --> "0..*" InventaireLigne

  Exemplaire "1" --> "0..*" Emprunt
  Categorie "1" --> "0..*" Inventaire
  Inventaire "1" --> "1..*" InventaireLigne
```

## 4) Diagramme de classes applicatives (backend)

```mermaid
classDiagram
  class Router {
    +get(path, handler)
    +post(path, handler)
    +put(path, handler)
    +delete(path, handler)
    +dispatch(method, uri)
  }

  class Response {
    +json(data, status)
  }

  class Database {
    +connection()
    +fetchAll(sql, params)
    +fetchOne(sql, params)
    +execute(sql, params)
    +lastInsertId()
  }

  class AuthMiddleware {
    +requireAuth()
    +requireAdmin()
    +generateToken(userId)
    +getUserId()
    +getCurrentUser()
  }

  class AuthController
  class LivresController
  class UtilisateursController
  class EmpruntsController
  class ReservationsController
  class InventaireController
  class NotificationsController
  class SettingsController
  class SiteController

  class UserModel
  class LivreModel
  class EmpruntModel
  class ReservationModel
  class NotificationModel
  class ExemplaireModel
  class SettingsModel
  class CategorieModel
  class InventaireModel
  class InventaireLigneModel
  class AuthTokenModel
  class AuthRefreshTokenModel
  class PasswordResetModel

  class Mailer
  class SimplePdf
  class Validator

  Router --> AuthController
  Router --> LivresController
  Router --> UtilisateursController
  Router --> EmpruntsController
  Router --> ReservationsController
  Router --> InventaireController
  Router --> NotificationsController
  Router --> SettingsController
  Router --> SiteController

  AuthController --> AuthMiddleware
  AuthController --> UserModel
  AuthController --> AuthTokenModel
  AuthController --> AuthRefreshTokenModel
  AuthController --> PasswordResetModel

  EmpruntsController --> AuthMiddleware
  EmpruntsController --> EmpruntModel
  EmpruntsController --> ExemplaireModel
  EmpruntsController --> LivreModel
  EmpruntsController --> NotificationModel
  EmpruntsController --> SettingsModel
  EmpruntsController --> Mailer
  EmpruntsController --> SimplePdf

  ReservationsController --> ReservationModel
  ReservationsController --> LivreModel

  SiteController --> AuthMiddleware
  SiteController --> EmpruntModel
  SiteController --> ReservationModel
  SiteController --> NotificationModel

  NotificationsController --> NotificationModel
  NotificationsController --> SettingsModel
  NotificationsController --> ReservationModel
  NotificationsController --> Mailer

  UserModel --> Database
  LivreModel --> Database
  EmpruntModel --> Database
  ReservationModel --> Database
  NotificationModel --> Database
```

## 5) Diagramme de sequence - Login admin + refresh token

```mermaid
sequenceDiagram
  participant UI as Admin Frontend
  participant API as AuthController
  participant MW as AuthMiddleware
  participant UM as UserModel
  participant ATM as AuthTokenModel
  participant RTM as AuthRefreshTokenModel

  UI->>API: POST /api/auth/login {email,password}
  API->>UM: findByEmail(email)
  UM-->>API: user
  API->>MW: generateToken(user.id)
  MW->>ATM: create(token)
  API->>RTM: create(refresh_token)
  API-->>UI: {token, refresh_token, user}

  UI->>API: GET /api/auth/me (Bearer token)
  API->>MW: requireAuth()
  MW->>ATM: findValid(token)
  MW-->>API: user_id
  API->>UM: findById(user_id)
  API-->>UI: user

  UI->>API: POST /api/auth/refresh {refresh_token}
  API->>RTM: findValid(refresh)
  API->>RTM: revoke(old_refresh)
  API->>MW: generateToken(user_id)
  API->>RTM: create(new_refresh)
  API-->>UI: {token, refresh_token}
```

## 6) Diagramme de sequence - Validation emprunt (admin)

```mermaid
sequenceDiagram
  participant UI as Admin Frontend
  participant EC as EmpruntsController
  participant EM as EmpruntModel
  participant EX as ExemplaireModel
  participant LM as LivreModel
  participant SM as SettingsModel
  participant NM as NotificationModel
  participant PDF as SimplePdf
  participant MAIL as Mailer

  UI->>EC: POST /api/emprunts/valider {code}
  EC->>EM: findByCode(code)
  EM-->>EC: emprunt en_attente
  EC->>LM: findById(livre_id)
  EC->>EX: getAvailableByLivreId(livre_id)
  EC->>SM: getAll() (duree)
  EC->>EM: updateValidation(id,date,retour)
  EC->>EX: updateStatut(exemplaire,emprunte)
  EC->>LM: updateStockDisponible(stock-1)
  EC->>NM: create(type=emprunt_valide)
  EC->>PDF: buildSortieSheetPdf(...)
  EC->>MAIL: send(email, fiche PDF)
  EC-->>UI: {ok, mail_sent, mail_error}
```

## 7) Diagramme de sequence - Retour emprunt et file de reservation

```mermaid
sequenceDiagram
  participant UI as Admin Frontend
  participant EC as EmpruntsController
  participant EM as EmpruntModel
  participant EX as ExemplaireModel
  participant LM as LivreModel
  participant RM as ReservationModel
  participant NM as NotificationModel
  participant SM as SettingsModel

  UI->>EC: PUT /api/emprunts/{id}/statut {retourne}
  EC->>EM: findById(id)
  EC->>EM: updateStatus(retourne)
  EC->>LM: updateStockDisponible(stock+1)
  EC->>EX: updateStatut(exemplaire,disponible)
  EC->>RM: findFirstActiveByLivreId(livre_id)
  alt reservation active trouvee
    EC->>SM: getAll() delaiRetraitHeures
    EC->>RM: markNotified(reservation, expiration)
    EC->>NM: create(reservation_disponible)
  end
  EC->>NM: create(retour_confirme)
  EC-->>UI: {ok:true}
```

## 8) Diagramme de flux front admin (chargement donnees)

```mermaid
flowchart LR
  A[AuthContext token present] --> B[DataContext.loadAllFromApi]
  B --> C1[GET /api/livres]
  B --> C2[GET /api/utilisateurs]
  B --> C3[GET /api/emprunts]
  B --> C4[GET /api/reservations]
  B --> C5[GET /api/notifications]
  B --> C6[GET /api/categories]
  B --> C7[GET /api/inventaires]
  B --> C8[GET /api/settings]
  C1 --> D[(Stores React)]
  C2 --> D
  C3 --> D
  C4 --> D
  C5 --> D
  C6 --> D
  C7 --> D
  C8 --> D
```

## 9) Points d architecture importants

- Backend: architecture en couches simple `Controller -> Model -> Database` avec middleware auth.
- Regles metier critiques dans `EmpruntsController`, `SiteController`, `NotificationsController`.
- Admin frontend: source de verite via API + gestion token/refresh.
- Site frontend actuel: fonctionnement local (routeur custom + localStorage), decouple de l API bien que les endpoints site existent cote backend.
- Le modele `livres.categorie` est texte, alors que l inventaire reference `categories.id` (double representation a harmoniser a terme).
