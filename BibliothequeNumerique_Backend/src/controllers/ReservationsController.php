<?php
class ReservationsController {
  public static function index(): void {
    AuthMiddleware::requireAdmin();
    $list = ReservationModel::listAll();
    Response::json($list);
  }

  public static function create(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];

    $userId = $input['user_id'] ?? null;
    if (!$userId && !empty($input['email'])) {
      $u = UserModel::findByEmail($input['email']);
      $userId = $u['id'] ?? null;
    }

    $livreId = $input['livre_id'] ?? null;
    if (!$livreId && !empty($input['livre'])) {
      $livre = LivreModel::findByTitre($input['livre']);
      $livreId = $livre['id'] ?? null;
    }

    $input['user_id'] = $userId;
    $input['livre_id'] = $livreId;

    $errors = Validator::required($input, ['user_id', 'livre_id', 'date_reservation', 'statut']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (!UserModel::findById((int)$userId)) Response::json(['error' => 'Utilisateur introuvable'], 404);
    $livre = LivreModel::findById((int)$livreId);
    if (!$livre) Response::json(['error' => 'Livre introuvable'], 404);
    $stockDisponible = (int)($livre['stock_disponible'] ?? 0);
    $disponiblesExemplaires = ExemplaireModel::countDisponibleByLivreId((int)$livreId);
    $stockEffectif = max($stockDisponible, $disponiblesExemplaires);
    if ($stockEffectif > 0) {
      Response::json(['error' => "Livre disponible: utilisez une demande d'emprunt"], 409);
    }

    $settings = SettingsModel::getAll();
    $maxRes = (int)($settings['systeme']['reservations']['maxReservationsActivesParUtilisateur'] ?? 0);
    if ($maxRes > 0) {
      $actives = ReservationModel::countActiveByUserId((int)$userId);
      if ($actives >= $maxRes) {
        Response::json(['error' => 'Limite de réservations atteinte'], 409);
      }
    }
    $interdireDouble = (bool)($settings['systeme']['reservations']['interdireDoubleReservationMemeLivre'] ?? false);
    if ($interdireDouble && ReservationModel::hasActiveForLivre((int)$userId, (int)$livreId)) {
      Response::json(['error' => 'Réservation déjà active pour ce livre'], 409);
    }

    $input['file_attente'] = $input['file_attente'] ?? (ReservationModel::countQueueForLivre((int)$livreId) + 1);
    $id = ReservationModel::create($input);
    $codeDemande = 'RES-' . str_pad((string)$id, 6, '0', STR_PAD_LEFT);
    $tplCreee = NotificationModel::compose('reservationCreeeSujet', 'reservationCreeeMessage', ['code_demande' => $codeDemande]);
    NotificationModel::notifyUser((int)$userId, 'reservation_creee', $tplCreee['subject'], $tplCreee['message']);
    Response::json(['id' => $id], 201);
  }

  public static function updateStatus($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['statut']);
    if ($errors) Response::json(['errors' => $errors], 422);

    $reservation = ReservationModel::findById($id);
    if (!$reservation) Response::json(['error' => 'Réservation introuvable'], 404);

    $statut = (string)$input['statut'];
    ReservationModel::updateStatus($id, $statut);
    $codeDemande = 'RES-' . str_pad((string)$id, 6, '0', STR_PAD_LEFT);
    if ($statut === 'confirmee') {
      Database::execute('UPDATE reservations SET date_confirmation = ? WHERE id = ?', [date('Y-m-d H:i:s'), $id]);
      $tplConf = NotificationModel::compose('reservationConfirmeeSujet', 'reservationConfirmeeMessage', ['code_demande' => $codeDemande]);
      NotificationModel::notifyUser((int)$reservation['user_id'], 'reservation_confirmee', $tplConf['subject'], $tplConf['message']);
    } elseif ($statut === 'notifiee') {
      $tplDispo = NotificationModel::compose('reservationDisponibleSujet', 'reservationDisponibleMessage', ['code_demande' => $codeDemande]);
      NotificationModel::notifyUser((int)$reservation['user_id'], 'reservation_disponible', $tplDispo['subject'], $tplDispo['message']);
    } elseif ($statut === 'annulee') {
      $tplAnn = NotificationModel::compose('reservationAnnuleeSujet', 'reservationAnnuleeMessage', ['code_demande' => $codeDemande]);
      NotificationModel::notifyUser((int)$reservation['user_id'], 'reservation_annulee', $tplAnn['subject'], $tplAnn['message']);
    } elseif ($statut === 'expiree') {
      $tplExp = NotificationModel::compose('reservationExpireeSujet', 'reservationExpireeMessage', ['code_demande' => $codeDemande]);
      NotificationModel::notifyUser((int)$reservation['user_id'], 'reservation_expiree', $tplExp['subject'], $tplExp['message']);
    }
    Response::json(['ok' => true]);
  }

  public static function delete($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    ReservationModel::delete($id);
    Response::json(['ok' => true]);
  }
}
