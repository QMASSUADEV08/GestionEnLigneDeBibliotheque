BibliothequeNumerique_Backend
├─ public
│  └─ index.php
├─ src
│  ├─ config
│  │  └─ config.php
│  ├─ core
│  │  ├─ Database.php
│  │  ├─ Response.php
│  │  ├─ Router.php
│  │  └─ Validator.php
│  ├─ controllers
│  │  ├─ AuthController.php
│  │  ├─ LivresController.php
│  │  ├─ UtilisateursController.php
│  │  ├─ EmpruntsController.php
│  │  ├─ ReservationsController.php
│  │  ├─ CategoriesController.php
│  │  └─ InventaireController.php
│  ├─ middlewares
│  │  └─ AuthMiddleware.php
│  ├─ models
│  │  ├─ UserModel.php
│  │  ├─ LivreModel.php
│  │  ├─ EmpruntModel.php
│  │  ├─ ReservationModel.php
│  │  ├─ CategorieModel.php
│  │  └─ InventaireModel.php
│  └─ routes
│     └─ api.php
└─ sql
   └─ schema.sql
