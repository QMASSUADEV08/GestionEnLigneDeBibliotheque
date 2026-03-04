<?php
$router = new Router();

$router->post('/api/auth/login', [AuthController::class, 'login']);
$router->post('/api/auth/login-user', [AuthController::class, 'loginUser']);
$router->post('/api/auth/register', [AuthController::class, 'register']);
$router->get('/api/auth/me', [AuthController::class, 'me']);
$router->post('/api/auth/logout', [AuthController::class, 'logout']);
$router->post('/api/auth/refresh', [AuthController::class, 'refresh']);
$router->post('/api/auth/password/request', [AuthController::class, 'requestPasswordReset']);
$router->post('/api/auth/password/reset', [AuthController::class, 'resetPassword']);
$router->put('/api/auth/profile', [AuthController::class, 'updateProfile']);
$router->post('/api/auth/password/change', [AuthController::class, 'changePassword']);

$router->get('/api/livres', [LivresController::class, 'index']);
$router->post('/api/livres', [LivresController::class, 'create']);
$router->put('/api/livres/{id}', [LivresController::class, 'update']);
$router->delete('/api/livres/{id}', [LivresController::class, 'delete']);

$router->get('/api/utilisateurs', [UtilisateursController::class, 'index']);
$router->post('/api/utilisateurs', [UtilisateursController::class, 'create']);
$router->put('/api/utilisateurs/{id}', [UtilisateursController::class, 'update']);
$router->delete('/api/utilisateurs/{id}', [UtilisateursController::class, 'delete']);

$router->get('/api/emprunts', [EmpruntsController::class, 'index']);
$router->post('/api/emprunts', [EmpruntsController::class, 'create']);
$router->post('/api/emprunts/valider', [EmpruntsController::class, 'validateCode']);
$router->post('/api/emprunts/preview-pdf', [EmpruntsController::class, 'previewSortiePdf']);
$router->put('/api/emprunts/{id}/statut', [EmpruntsController::class, 'updateStatus']);

$router->get('/api/reservations', [ReservationsController::class, 'index']);
$router->post('/api/reservations', [ReservationsController::class, 'create']);
$router->put('/api/reservations/{id}/statut', [ReservationsController::class, 'updateStatus']);
$router->delete('/api/reservations/{id}', [ReservationsController::class, 'delete']);

$router->get('/api/categories', [CategoriesController::class, 'index']);
$router->post('/api/categories', [CategoriesController::class, 'create']);
$router->put('/api/categories/{id}', [CategoriesController::class, 'update']);
$router->delete('/api/categories/{id}', [CategoriesController::class, 'delete']);

$router->get('/api/inventaires', [InventaireController::class, 'index']);
$router->post('/api/inventaires', [InventaireController::class, 'create']);
$router->post('/api/inventaires/apply', [InventaireController::class, 'apply']);

$router->post('/api/admin/reset', [AdminController::class, 'reset']);
$router->post('/api/admin/seed/pending-emprunts', [AdminController::class, 'seedPendingEmprunts']);
$router->post('/api/admin/mail/test', [AdminController::class, 'testMail']);
$router->get('/api/notifications', [NotificationsController::class, 'index']);
$router->post('/api/notifications/reminders', [NotificationsController::class, 'runReminders']);
$router->post('/api/notifications/dispatch', [NotificationsController::class, 'dispatch']);
$router->post('/api/notifications/{id}/resend', [NotificationsController::class, 'resend']);

$router->get('/api/settings', [SettingsController::class, 'show']);
$router->put('/api/settings', [SettingsController::class, 'update']);

$router->get('/api/public/livres', [SiteController::class, 'publicLivres']);
$router->get('/api/site/emprunts', [SiteController::class, 'myEmprunts']);
$router->post('/api/site/emprunts', [SiteController::class, 'createMyEmprunt']);
$router->put('/api/site/emprunts/{id}/statut', [SiteController::class, 'updateMyEmpruntStatus']);
$router->get('/api/site/reservations', [SiteController::class, 'myReservations']);
$router->post('/api/site/reservations', [SiteController::class, 'createMyReservation']);
$router->put('/api/site/reservations/{id}/statut', [SiteController::class, 'updateMyReservationStatus']);
$router->get('/api/site/notifications', [SiteController::class, 'myNotifications']);
$router->get('/api/site/notifications/unread-count', [SiteController::class, 'myNotificationsUnreadCount']);
$router->post('/api/site/notifications/read-all', [SiteController::class, 'markAllMyNotificationsRead']);
$router->post('/api/site/notifications/{id}/read', [SiteController::class, 'markMyNotificationRead']);

return $router;
