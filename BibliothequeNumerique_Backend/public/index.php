<?php
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = [
  'http://localhost:5173',
  'http://localhost:5174'
];
if (in_array($origin, $allowed, true)) {
  header('Access-Control-Allow-Origin: ' . $origin);
  header('Vary: Origin');
} else {
  header('Access-Control-Allow-Origin: *');
}
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Max-Age: 86400');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}
require_once __DIR__ . '/../src/core/Response.php';
require_once __DIR__ . '/../src/core/Router.php';
require_once __DIR__ . '/../src/core/Validator.php';
require_once __DIR__ . '/../src/core/FileStorage.php';
require_once __DIR__ . '/../src/core/Database.php';
require_once __DIR__ . '/../src/core/Mailer.php';
require_once __DIR__ . '/../src/core/SimplePdf.php';
require_once __DIR__ . '/../src/middlewares/AuthMiddleware.php';

require_once __DIR__ . '/../src/models/UserModel.php';
require_once __DIR__ . '/../src/models/AuthTokenModel.php';
require_once __DIR__ . '/../src/models/AuthRefreshTokenModel.php';
require_once __DIR__ . '/../src/models/PasswordResetModel.php';
require_once __DIR__ . '/../src/models/LivreModel.php';
require_once __DIR__ . '/../src/models/EmpruntModel.php';
require_once __DIR__ . '/../src/models/ReservationModel.php';
require_once __DIR__ . '/../src/models/CategorieModel.php';
require_once __DIR__ . '/../src/models/InventaireModel.php';
require_once __DIR__ . '/../src/models/InventaireLigneModel.php';
require_once __DIR__ . '/../src/models/SettingsModel.php';
require_once __DIR__ . '/../src/models/ExemplaireModel.php';
require_once __DIR__ . '/../src/models/NotificationModel.php';

require_once __DIR__ . '/../src/controllers/AuthController.php';
require_once __DIR__ . '/../src/controllers/LivresController.php';
require_once __DIR__ . '/../src/controllers/UtilisateursController.php';
require_once __DIR__ . '/../src/controllers/EmpruntsController.php';
require_once __DIR__ . '/../src/controllers/ReservationsController.php';
require_once __DIR__ . '/../src/controllers/CategoriesController.php';
require_once __DIR__ . '/../src/controllers/InventaireController.php';
require_once __DIR__ . '/../src/controllers/AdminController.php';
require_once __DIR__ . '/../src/controllers/SettingsController.php';
require_once __DIR__ . '/../src/controllers/NotificationsController.php';
require_once __DIR__ . '/../src/controllers/SiteController.php';

$router = require __DIR__ . '/../src/routes/api.php';
$router->dispatch($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI']);
