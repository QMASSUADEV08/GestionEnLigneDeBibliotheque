<?php
class SiteController {
  public static function publicLivres(): void {
    $livres = LivreModel::listAll();
    Response::json($livres);
  }

  public static function myEmprunts(): void {
    AuthMiddleware::requireAuth();
    $userId = AuthMiddleware::getUserId();
    if (!$userId) Response::json(['error' => 'Unauthorized'], 401);
    $list = EmpruntModel::listByUserId((int)$userId);
    Response::json($list);
  }

  public static function createMyEmprunt(): void {
    AuthMiddleware::requireAuth();
    $user = AuthMiddleware::getCurrentUser();
    if (!$user || ($user['statut'] ?? '') !== 'Actif') {
      Response::json(['error' => 'Compte inactif'], 403);
    }
    $userId = (int)$user['id'];
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['livre_id']);
    if ($errors) Response::json(['errors' => $errors], 422);

    $livreId = (int)$input['livre_id'];
    $livre = LivreModel::findById($livreId);
    if (!$livre) Response::json(['error' => 'Livre introuvable'], 404);
    $stockDisponible = (int)($livre['stock_disponible'] ?? 0);
    $hasExemplaireDisponible = ExemplaireModel::getAvailableByLivreId($livreId) ? true : false;
    if ($stockDisponible <= 0 || !$hasExemplaireDisponible) {
      Response::json(['error' => "Livre en rupture de stock. Veuillez faire une reservation."], 409);
    }

    $modeRetrait = $input['mode_retrait'] ?? 'sur_place';
    if (!in_array($modeRetrait, ['sur_place', 'livraison'], true)) {
      Response::json(['errors' => ['mode_retrait' => 'Mode de retrait invalide']], 422);
    }

    if ($modeRetrait === 'livraison') {
      $livraisonErrors = Validator::required($input, ['adresse_livraison', 'telephone_livraison']);
      if ($livraisonErrors) Response::json(['errors' => $livraisonErrors], 422);
    }

    $settings = SettingsModel::getAll();
    $maxEmprunts = (int)($settings['systeme']['emprunts']['maxEmpruntsParUtilisateur'] ?? 0);
    if ($maxEmprunts > 0) {
      $actifs = EmpruntModel::countActiveByUserId($userId);
      if ($actifs >= $maxEmprunts) {
        Response::json(['error' => 'Limite d\'emprunts atteinte'], 409);
      }
    }

    $bloquerSiRetard = (bool)($settings['systeme']['emprunts']['bloquerSiRetard'] ?? false);
    if ($bloquerSiRetard) {
      $retards = EmpruntModel::countRetardByUserId($userId);
      if ($retards > 0) {
        Response::json(['error' => 'Utilisateur en retard : emprunt bloquÃ©'], 409);
      }
    }

    $status = $modeRetrait === 'livraison' ? 'en_attente_livraison' : 'en_attente';
    $code = 'EMP-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
    $data = [
      'user_id' => $userId,
      'livre_id' => $livreId,
      'exemplaire_id' => null,
      'code_retrait' => $code,
      'mode_retrait' => $modeRetrait,
      'adresse_livraison' => $modeRetrait === 'livraison' ? trim((string)$input['adresse_livraison']) : null,
      'telephone_livraison' => $modeRetrait === 'livraison' ? trim((string)$input['telephone_livraison']) : null,
      'fenetre_livraison' => $modeRetrait === 'livraison' ? (($input['fenetre_livraison'] ?? null) ?: null) : null,
      'date_demande' => date('Y-m-d H:i:s'),
      'statut' => $status,
      'retard_jours' => 0
    ];

    $id = EmpruntModel::create($data);
    NotificationModel::create(
      $userId,
      'emprunt_demande',
      'Demande d\'emprunt enregistrÃ©e',
      'Votre demande est enregistrÃ©e. Code de retrait : ' . $code . '.'
    );
    Response::json(['id' => $id, 'code_retrait' => $code, 'statut' => $status], 201);
  }

  public static function myReservations(): void {
    AuthMiddleware::requireAuth();
    $userId = AuthMiddleware::getUserId();
    if (!$userId) Response::json(['error' => 'Unauthorized'], 401);
    $list = ReservationModel::listByUserId((int)$userId);
    Response::json($list);
  }

  public static function createMyReservation(): void {
    AuthMiddleware::requireAuth();
    $user = AuthMiddleware::getCurrentUser();
    if (!$user || ($user['statut'] ?? '') !== 'Actif') {
      Response::json(['error' => 'Compte inactif'], 403);
    }
    $userId = (int)$user['id'];
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['livre_id']);
    if ($errors) Response::json(['errors' => $errors], 422);

    $livreId = (int)$input['livre_id'];
    $livre = LivreModel::findById($livreId);
    if (!$livre) Response::json(['error' => 'Livre introuvable'], 404);
    if ((int)($livre['stock_disponible'] ?? 0) > 0) {
      Response::json(['error' => "Livre disponible: utilisez une demande d'emprunt"], 409);
    }

    $settings = SettingsModel::getAll();
    $maxRes = (int)($settings['systeme']['reservations']['maxReservationsActivesParUtilisateur'] ?? 0);
    if ($maxRes > 0) {
      $actives = ReservationModel::countActiveByUserId($userId);
      if ($actives >= $maxRes) {
        Response::json(['error' => 'Limite de rÃ©servations atteinte'], 409);
      }
    }

    $interdireDouble = (bool)($settings['systeme']['reservations']['interdireDoubleReservationMemeLivre'] ?? false);
    if ($interdireDouble && ReservationModel::hasActiveForLivre($userId, $livreId)) {
      Response::json(['error' => 'RÃ©servation dÃ©jÃ  active pour ce livre'], 409);
    }

    $file = ReservationModel::countQueueForLivre($livreId) + 1;
    $id = ReservationModel::create([
      'user_id' => $userId,
      'livre_id' => $livreId,
      'date_reservation' => date('Y-m-d'),
      'statut' => 'active',
      'file_attente' => $file,
      'expiration' => null
    ]);

    NotificationModel::create(
      $userId,
      'reservation_creee',
      'RÃ©servation enregistrÃ©e',
      'Votre rÃ©servation est enregistrÃ©e pour le livre "' . ($livre['titre'] ?? 'N/A') . '".'
    );
    Response::json(['id' => $id], 201);
  }

  public static function updateMyReservationStatus($params): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $id = (int)$params['id'];
    $reservation = ReservationModel::findById($id);
    if (!$reservation || (int)$reservation['user_id'] !== $userId) {
      Response::json(['error' => 'RÃ©servation introuvable'], 404);
    }

    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['statut']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $statut = (string)$input['statut'];
    if (!in_array($statut, ['confirmee', 'annulee'], true)) {
      Response::json(['errors' => ['statut' => 'Statut non autorisÃ©']], 422);
    }

    if ($statut === 'confirmee' && !in_array($reservation['statut'], ['notifiee', 'active'], true)) {
      Response::json(['error' => 'RÃ©servation non confirmable'], 409);
    }
    if ($statut === 'annulee' && !in_array($reservation['statut'], ['active', 'notifiee', 'confirmee'], true)) {
      Response::json(['error' => 'RÃ©servation non annulable'], 409);
    }

    ReservationModel::updateStatus($id, $statut);
    if ($statut === 'confirmee') {
      Database::execute('UPDATE reservations SET date_confirmation = ? WHERE id = ?', [date('Y-m-d H:i:s'), $id]);
      NotificationModel::create($userId, 'reservation_confirmee', 'RÃ©servation confirmÃ©e', 'Votre rÃ©servation a Ã©tÃ© confirmÃ©e.');
    } else {
      NotificationModel::create($userId, 'reservation_annulee', 'RÃ©servation annulÃ©e', 'Votre rÃ©servation a Ã©tÃ© annulÃ©e.');
    }
    Response::json(['ok' => true]);
  }

  public static function myNotifications(): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 30;
    $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
    if ($limit <= 0 || $limit > 100) $limit = 30;
    if ($offset < 0) $offset = 0;
    $list = NotificationModel::listByUserId($userId, $limit, $offset);
    Response::json($list);
  }
}
