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

    $empruntAvecLecteur = Database::fetchOne(
      "SELECT id FROM emprunts
       WHERE user_id = ? AND livre_id = ?
         AND statut IN ('actif','retard','prolonge','demande_prolongation')
       LIMIT 1",
      [$userId, $livreId]
    );
    if ($empruntAvecLecteur) {
      Response::json(['error' => 'Vous avez deja ce livre en emprunt. Veuillez le deposer d abord.'], 409);
    }

    $empruntExistant = Database::fetchOne(
      "SELECT id FROM emprunts
       WHERE user_id = ? AND livre_id = ?
         AND statut IN ('en_attente','en_attente_livraison','en_livraison')
       LIMIT 1",
      [$userId, $livreId]
    );
    if ($empruntExistant) {
      Response::json(['error' => 'Une demande est deja en cours de traitement pour ce livre'], 409);
    }

    $stockDisponible = (int)($livre['stock_disponible'] ?? 0);
    $disponiblesExemplaires = ExemplaireModel::countDisponibleByLivreId($livreId);
    if ($stockDisponible > $disponiblesExemplaires) {
      ExemplaireModel::createAdditionalForLivre($livreId, $stockDisponible - $disponiblesExemplaires);
      $disponiblesExemplaires = ExemplaireModel::countDisponibleByLivreId($livreId);
    }
    $stockEffectif = max($stockDisponible, $disponiblesExemplaires);
    if ($stockEffectif <= 0) {
      Response::json(['error' => "Livre en rupture de stock. Veuillez faire une reservation."], 409);
    }
    $reservationPrioritaire = ReservationModel::findPriorityForBorrowByLivreId($livreId);
    if ($reservationPrioritaire && (int)($reservationPrioritaire['user_id'] ?? 0) !== $userId) {
      Response::json(['error' => 'Ce livre est reserve pour un autre lecteur. Merci de patienter.'], 409);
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
        Response::json(['error' => 'Utilisateur en retard : emprunt bloqué'], 409);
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
    $tplDemande = NotificationModel::compose('empruntDemandeSujet', 'empruntDemandeMessage', [
      'code_retrait' => $code,
      'titre' => (string)($livre['titre'] ?? '')
    ]);
    $createdDemande = NotificationModel::notifyUser($userId, 'emprunt_demande', $tplDemande['subject'], $tplDemande['message']);
    if (!($createdDemande['site'] ?? null)) {
      NotificationModel::create($userId, 'emprunt_demande', $tplDemande['subject'], $tplDemande['message'], 'site', 'envoye');
    }
    Response::json(['id' => $id, 'code_retrait' => $code, 'statut' => $status], 201);
  }

  public static function myReservations(): void {
    AuthMiddleware::requireAuth();
    $userId = AuthMiddleware::getUserId();
    if (!$userId) Response::json(['error' => 'Unauthorized'], 401);
    $list = ReservationModel::listByUserId((int)$userId);
    Response::json($list);
  }

  public static function updateMyEmpruntStatus($params): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $id = (int)($params['id'] ?? 0);
    if ($id <= 0) Response::json(['error' => 'Demande invalide'], 422);

    $emprunt = EmpruntModel::findById($id);
    if (!$emprunt || (int)($emprunt['user_id'] ?? 0) !== $userId) {
      Response::json(['error' => 'Demande introuvable'], 404);
    }

    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $statut = trim((string)($input['statut'] ?? ''));
    if (!in_array($statut, ['annule', 'prolongation_demandee'], true)) {
      Response::json(['errors' => ['statut' => 'Statut non autorise']], 422);
    }

    $ancien = (string)($emprunt['statut'] ?? '');
    if ($statut === 'annule') {
      if (!in_array($ancien, ['en_attente', 'en_attente_livraison'], true)) {
        Response::json(['error' => 'Seules les demandes non validees peuvent etre annulees'], 409);
      }
      EmpruntModel::updateStatus($id, 'annule');
      $code = (string)($emprunt['code_retrait'] ?? ('EMP-' . $id));
      $tplAnnule = NotificationModel::compose('empruntAnnuleSujet', 'empruntAnnuleMessage', ['code_retrait' => $code]);
      NotificationModel::notifyUser($userId, 'emprunt_annule', $tplAnnule['subject'], $tplAnnule['message']);
      Response::json(['ok' => true]);
    }

    if (!in_array($ancien, ['actif', 'retard', 'prolonge'], true)) {
      Response::json(['error' => 'Prolongation possible uniquement pour un emprunt actif'], 409);
    }
    if ((int)($emprunt['prolongation_refusee'] ?? 0) === 1) {
      Response::json(['error' => 'Cette demande de prolongation a deja ete refusee pour cet emprunt'], 409);
    }
    if ($ancien === 'demande_prolongation') {
      Response::json(['error' => 'Une demande de prolongation est deja en attente'], 409);
    }
    $settings = SettingsModel::getAll();
    $allow = (bool)($settings['systeme']['emprunts']['prolongationAutorisee'] ?? true);
    if (!$allow) {
      Response::json(['error' => 'La prolongation est desactivee par l administration'], 409);
    }

    EmpruntModel::updateStatus($id, 'demande_prolongation');

    $code = (string)($emprunt['code_retrait'] ?? ('EMP-' . $id));
    $livre = LivreModel::findById((int)($emprunt['livre_id'] ?? 0));
    $user = UserModel::findById($userId);
    $titre = (string)(($livre ?? [])['titre'] ?? 'Livre');
    $nom = (string)(($user ?? [])['nom'] ?? 'Lecteur');
    $email = (string)(($user ?? [])['email'] ?? '');
    $sujet = 'Demande de prolongation';
    $message = "Le lecteur {$nom}" . ($email !== '' ? " ({$email})" : '') .
      " demande une prolongation pour l'emprunt {$code} ({$titre}).";

    // Notification immediate pour le lecteur.
    NotificationModel::create($userId, 'prolongation_demandee', $sujet, 'Votre demande de prolongation a ete transmise a l administration.', 'site', 'envoye');
    // Notification immediate pour les administrateurs afin qu'ils traitent la demande.
    $admins = Database::fetchAll(
      "SELECT id FROM users WHERE LOWER(role) IN ('admin','administrateur') AND statut = 'Actif'"
    );
    foreach ($admins as $admin) {
      $adminId = (int)($admin['id'] ?? 0);
      if ($adminId <= 0) continue;
      NotificationModel::create($adminId, 'prolongation_demandee', $sujet, $message, 'site', 'envoye');
    }

    Response::json(['ok' => true]);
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
    $empruntAvecLecteur = Database::fetchOne(
      "SELECT id FROM emprunts
       WHERE user_id = ? AND livre_id = ?
         AND statut IN ('actif','retard','prolonge','demande_prolongation')
       LIMIT 1",
      [$userId, $livreId]
    );
    if ($empruntAvecLecteur) {
      Response::json(['error' => 'Vous avez deja ce livre en emprunt. Veuillez le deposer d abord.'], 409);
    }
    $stockDisponible = (int)($livre['stock_disponible'] ?? 0);
    $disponiblesExemplaires = ExemplaireModel::countDisponibleByLivreId($livreId);
    $stockEffectif = max($stockDisponible, $disponiblesExemplaires);
    if ($stockEffectif > 0) {
      Response::json(['error' => "Livre disponible: utilisez une demande d'emprunt"], 409);
    }

    $settings = SettingsModel::getAll();
    $maxRes = (int)($settings['systeme']['reservations']['maxReservationsActivesParUtilisateur'] ?? 0);
    if ($maxRes > 0) {
      $actives = ReservationModel::countActiveByUserId($userId);
      if ($actives >= $maxRes) {
        Response::json(['error' => 'Limite de réservations atteinte'], 409);
      }
    }

    $interdireDouble = (bool)($settings['systeme']['reservations']['interdireDoubleReservationMemeLivre'] ?? false);
    if ($interdireDouble && ReservationModel::hasActiveForLivre($userId, $livreId)) {
      Response::json(['error' => 'Réservation déjà active pour ce livre'], 409);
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

    $codeDemande = 'RES-' . str_pad((string)$id, 6, '0', STR_PAD_LEFT);

    $tplResCreee = NotificationModel::compose('reservationCreeeSujet', 'reservationCreeeMessage', ['code_demande' => $codeDemande]);
    NotificationModel::notifyUser($userId, 'reservation_creee', $tplResCreee['subject'], $tplResCreee['message']);
    Response::json(['id' => $id], 201);
  }

  public static function updateMyReservationStatus($params): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $id = (int)$params['id'];
    $reservation = ReservationModel::findById($id);
    if (!$reservation || (int)$reservation['user_id'] !== $userId) {
      Response::json(['error' => 'Réservation introuvable'], 404);
    }

    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['statut']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $statut = (string)$input['statut'];
    if (!in_array($statut, ['confirmee', 'annulee'], true)) {
      Response::json(['errors' => ['statut' => 'Statut non autorisé']], 422);
    }

    if ($statut === 'confirmee' && !in_array($reservation['statut'], ['notifiee'], true)) {
      Response::json(['error' => 'Réservation non confirmable'], 409);
    }
    if ($statut === 'annulee' && !in_array($reservation['statut'], ['active', 'notifiee'], true)) {
      Response::json(['error' => 'Réservation non annulable'], 409);
    }

    $codeDemande = 'RES-' . str_pad((string)$id, 6, '0', STR_PAD_LEFT);
    $pdo = Database::connection();
    try {
      $pdo->beginTransaction();
      ReservationModel::updateStatus($id, $statut);

      if ($statut === 'confirmee') {
        $exp = trim((string)($reservation['expiration'] ?? ''));
        $today = date('Y-m-d');
        if ($exp !== '' && $exp < $today) {
          ReservationModel::updateStatus($id, 'expiree');
          $tplResExpiree = NotificationModel::compose('reservationExpireeSujet', 'reservationExpireeMessage', ['code_demande' => $codeDemande]);
          NotificationModel::notifyUser($userId, 'reservation_expiree', $tplResExpiree['subject'], $tplResExpiree['message']);
          $pdo->commit();
          Response::json(['error' => 'Le delai de confirmation est depasse'], 409);
        }

        $existing = Database::fetchOne(
          "SELECT id FROM emprunts
           WHERE user_id = ? AND livre_id = ? AND statut IN ('en_attente','en_attente_livraison','en_livraison','actif','retard','prolonge')
           ORDER BY id DESC LIMIT 1",
          [$userId, (int)$reservation['livre_id']]
        );
        if ($existing) {
          Database::execute('UPDATE reservations SET date_confirmation = ?, expiration = NULL WHERE id = ?', [date('Y-m-d H:i:s'), $id]);
          $tplResConf = NotificationModel::compose('reservationConfirmeeSujet', 'reservationConfirmeeMessage', ['code_demande' => $codeDemande]);
          NotificationModel::notifyUser($userId, 'reservation_confirmee', $tplResConf['subject'], $tplResConf['message']);
          $pdo->commit();
          Response::json(['ok' => true, 'already_exists' => true]);
        }

        $codeRetrait = 'EMP-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
        $empruntId = EmpruntModel::create([
          'user_id' => $userId,
          'livre_id' => (int)$reservation['livre_id'],
          'exemplaire_id' => null,
          'code_retrait' => $codeRetrait,
          'mode_retrait' => 'sur_place',
          'adresse_livraison' => null,
          'telephone_livraison' => null,
          'fenetre_livraison' => null,
          'date_demande' => date('Y-m-d H:i:s'),
          'date_validation' => null,
          'date_emprunt' => null,
          'retour_prevu' => null,
          'statut' => 'en_attente',
          'retard_jours' => 0
        ]);
        Database::execute('UPDATE reservations SET date_confirmation = ?, expiration = NULL WHERE id = ?', [date('Y-m-d H:i:s'), $id]);
        $tplResConf2 = NotificationModel::compose('reservationConfirmeeSujet', 'reservationConfirmeeMessage', [
          'code_demande' => $codeDemande,
          'code_retrait' => $codeRetrait
        ]);
        $tplEmpDemande = NotificationModel::compose('empruntDemandeSujet', 'empruntDemandeMessage', ['code_retrait' => $codeRetrait]);
        NotificationModel::notifyUser($userId, 'reservation_confirmee', $tplResConf2['subject'], $tplResConf2['message']);
        NotificationModel::notifyUser($userId, 'emprunt_demande', $tplEmpDemande['subject'], $tplEmpDemande['message']);
        $pdo->commit();
        Response::json(['ok' => true, 'emprunt_id' => $empruntId, 'code_retrait' => $codeRetrait]);
      }

      $tplResAnnulee = NotificationModel::compose('reservationAnnuleeSujet', 'reservationAnnuleeMessage', ['code_demande' => $codeDemande]);
      NotificationModel::notifyUser($userId, 'reservation_annulee', $tplResAnnulee['subject'], $tplResAnnulee['message']);
      $pdo->commit();
      Response::json(['ok' => true]);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      Response::json(['error' => 'Erreur traitement reservation'], 500);
    }
  }

  public static function myNotifications(): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 30;
    $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
    $canal = isset($_GET['canal']) ? trim((string)$_GET['canal']) : null;
    $statut = isset($_GET['statut']) ? trim((string)$_GET['statut']) : null;
    if ($canal === '' || $canal === 'tous' || $canal === 'all') $canal = null;
    if ($statut === '' || $statut === 'tous' || $statut === 'all') $statut = null;
    if ($limit <= 0 || $limit > 100) $limit = 30;
    if ($offset < 0) $offset = 0;
    $list = NotificationModel::listByUserId($userId, $limit, $offset, $canal, $statut);
    Response::json($list);
  }

  public static function myNotificationsUnreadCount(): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $canal = isset($_GET['canal']) ? trim((string)$_GET['canal']) : null;
    if ($canal === '' || $canal === 'tous' || $canal === 'all') $canal = null;
    $count = NotificationModel::countUnreadByUser($userId, $canal);
    Response::json(['count' => $count]);
  }

  public static function markMyNotificationRead($params): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $id = (int)($params['id'] ?? 0);
    if ($id <= 0) Response::json(['error' => 'Notification invalide'], 422);
    $n = NotificationModel::findById($id);
    if (!$n || (int)($n['user_id'] ?? 0) !== $userId) {
      Response::json(['error' => 'Notification introuvable'], 404);
    }
    NotificationModel::markReadByUserAndId($userId, $id);
    Response::json(['ok' => true]);
  }

  public static function markAllMyNotificationsRead(): void {
    AuthMiddleware::requireAuth();
    $userId = (int)(AuthMiddleware::getUserId() ?? 0);
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $canal = isset($input['canal']) ? trim((string)$input['canal']) : null;
    if ($canal === '' || $canal === 'tous' || $canal === 'all') $canal = null;
    NotificationModel::markAllReadByUser($userId, $canal);
    Response::json(['ok' => true]);
  }
}
