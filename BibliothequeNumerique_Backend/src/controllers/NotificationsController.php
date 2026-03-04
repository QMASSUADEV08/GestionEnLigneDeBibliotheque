<?php
class NotificationsController {
  private static function defaultTemplates(): array {
    return [
      'rappelAvantRetourJ3Sujet' => 'Rappel retour J-3',
      'rappelAvantRetourJ3Message' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu dans 3 jours ({retour_prevu}). Vous pouvez encore demander un prolongement avant la date limite.',
      'rappelAvantRetourSujet' => 'Rappel retour',
      'rappelAvantRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu demain ({retour_prevu}).',
      'rappelJourRetourSujet' => 'Rappel retour aujourd\'hui',
      'rappelJourRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu aujourd\'hui ({retour_prevu}).',
      'rappelRetardJ1Sujet' => 'Penalite retard J+1',
      'rappelRetardJ1Message' => 'Bonjour {nom}, votre emprunt "{titre}" est en retard de {jours_retard} jour. Des penalites peuvent s\'appliquer. Retour prevu: {retour_prevu}.',
      'reservationRappelExpirationSujet' => 'Rappel reservation - expiration proche',
      'reservationRappelExpirationMessage' => 'Bonjour {nom}, votre reservation du livre "{titre}" expire le {expiration}.',
      'reservationExpireeSujet' => 'Reservation expiree',
      'reservationExpireeMessage' => 'Bonjour {nom}, votre reservation du livre "{titre}" a expire.'
    ];
  }

  private static function notificationsSettings(): array {
    $settings = SettingsModel::getAll();
    $notif = is_array($settings['notifications'] ?? null) ? $settings['notifications'] : [];
    $notif['templates'] = array_merge(self::defaultTemplates(), is_array($notif['templates'] ?? null) ? $notif['templates'] : []);
    return $notif;
  }

  private static function isEnabled(array $notifSettings, string $channel, string $key): bool {
    if (isset($notifSettings['activer']) && !$notifSettings['activer']) {
      return false;
    }
    $bucket = $notifSettings[$channel] ?? [];
    if (!is_array($bucket)) return true;
    if (!array_key_exists($key, $bucket)) return true;
    return (bool)$bucket[$key];
  }

  private static function createReminderByChannel(
    int $userId,
    string $type,
    string $subject,
    string $message,
    string $ymd,
    array $notifSettings,
    string $settingKey
  ): int {
    $created = 0;

    if (
      self::isEnabled($notifSettings, 'email', $settingKey) &&
      !NotificationModel::existsForDate($userId, $type, $ymd, 'email')
    ) {
      NotificationModel::create($userId, $type, $subject, $message, 'email', 'cree');
      $created += 1;
    }

    if (
      self::isEnabled($notifSettings, 'site', $settingKey) &&
      !NotificationModel::existsForDate($userId, $type, $ymd, 'site')
    ) {
      // Canal site: visible immédiatement dans le compte lecteur.
      NotificationModel::create($userId, $type, $subject, $message, 'site', 'envoye');
      $created += 1;
    }

    return $created;
  }

  private static function renderTemplate(string $template, array $ctx): string {
    $replacements = [
      '{nom}' => (string)($ctx['nom'] ?? ''),
      '{titre}' => (string)($ctx['titre'] ?? ''),
      '{retour_prevu}' => (string)($ctx['retour_prevu'] ?? ''),
      '{jours_retard}' => (string)($ctx['jours_retard'] ?? ''),
      '{expiration}' => (string)($ctx['expiration'] ?? '')
    ];
    return strtr($template, $replacements);
  }

  public static function index(): void {
    AuthMiddleware::requireAdmin();
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 60;
    $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
    if ($limit <= 0 || $limit > 200) $limit = 60;
    if ($offset < 0) $offset = 0;
    $list = NotificationModel::listAll($limit, $offset);
    Response::json($list);
  }

  public static function runReminders(): void {
    AuthMiddleware::requireAdmin();
    $today = date('Y-m-d');
    $tomorrow = date('Y-m-d', strtotime('+1 day'));
    $inThreeDays = date('Y-m-d', strtotime('+3 day'));
    $notifSettings = self::notificationsSettings();

    $emprunts = Database::fetchAll(
      'SELECT e.id, e.user_id, e.retour_prevu, e.statut, u.nom AS user_nom, l.titre AS livre_titre
       FROM emprunts e
       LEFT JOIN users u ON u.id = e.user_id
       LEFT JOIN livres l ON l.id = e.livre_id
       WHERE e.statut IN (?, ?) AND e.retour_prevu IS NOT NULL',
      ['actif', 'prolonge']
    );

    $created = 0;
    foreach ($emprunts as $e) {
      $userId = (int)$e['user_id'];
      $retour = (string)$e['retour_prevu'];
      $ctx = [
        'nom' => (string)($e['user_nom'] ?? ''),
        'titre' => (string)($e['livre_titre'] ?? ''),
        'retour_prevu' => $retour
      ];
      if ($retour === $inThreeDays) {
        $created += self::createReminderByChannel(
          $userId,
          'rappel_avant_retour_j3',
          self::renderTemplate((string)$notifSettings['templates']['rappelAvantRetourJ3Sujet'], $ctx),
          self::renderTemplate((string)$notifSettings['templates']['rappelAvantRetourJ3Message'], $ctx),
          $today,
          $notifSettings,
          'rappelAvantRetour24h'
        );
      } elseif ($retour === $tomorrow) {
        $created += self::createReminderByChannel(
          $userId,
          'rappel_avant_retour_j1',
          self::renderTemplate((string)$notifSettings['templates']['rappelAvantRetourSujet'], $ctx),
          self::renderTemplate((string)$notifSettings['templates']['rappelAvantRetourMessage'], $ctx),
          $today,
          $notifSettings,
          'rappelAvantRetour24h'
        );
      } elseif ($retour === $today) {
        $created += self::createReminderByChannel(
          $userId,
          'rappel_jour_retour',
          self::renderTemplate((string)$notifSettings['templates']['rappelJourRetourSujet'], $ctx),
          self::renderTemplate((string)$notifSettings['templates']['rappelJourRetourMessage'], $ctx),
          $today,
          $notifSettings,
          'rappelAvantRetour24h'
        );
      } elseif ($retour < $today) {
        $retardJours = max(1, (int)floor((strtotime($today) - strtotime($retour)) / 86400));
        if ($retardJours === 1) {
          $ctx['jours_retard'] = (string)$retardJours;
          $created += self::createReminderByChannel(
            $userId,
            'rappel_retard_j1',
            self::renderTemplate((string)$notifSettings['templates']['rappelRetardJ1Sujet'], $ctx),
            self::renderTemplate((string)$notifSettings['templates']['rappelRetardJ1Message'], $ctx),
            $today,
            $notifSettings,
            'alerteRetardEmprunt'
          );
        }
      }
    }

    $reservationsSoon = Database::fetchAll(
      'SELECT r.id, r.user_id, r.expiration, u.nom AS user_nom, l.titre AS livre_titre
       FROM reservations r
       LEFT JOIN users u ON u.id = r.user_id
       LEFT JOIN livres l ON l.id = r.livre_id
       WHERE r.statut = ? AND r.expiration = ?',
      ['notifiee', $tomorrow]
    );
    foreach ($reservationsSoon as $r) {
      $userId = (int)$r['user_id'];
      $ctx = [
        'nom' => (string)($r['user_nom'] ?? ''),
        'titre' => (string)($r['livre_titre'] ?? ''),
        'expiration' => (string)($r['expiration'] ?? '')
      ];
      $created += self::createReminderByChannel(
        $userId,
        'reservation_rappel_expiration',
        self::renderTemplate((string)$notifSettings['templates']['reservationRappelExpirationSujet'], $ctx),
        self::renderTemplate((string)$notifSettings['templates']['reservationRappelExpirationMessage'], $ctx),
        $today,
        $notifSettings,
        'livreDisponibleApresReservation'
      );
    }

    $reservationsExp = Database::fetchAll(
      'SELECT r.id, r.user_id, u.nom AS user_nom, l.titre AS livre_titre
       FROM reservations r
       LEFT JOIN users u ON u.id = r.user_id
       LEFT JOIN livres l ON l.id = r.livre_id
       WHERE r.statut = ? AND r.expiration IS NOT NULL AND r.expiration < ?',
      ['notifiee', $today]
    );
    foreach ($reservationsExp as $r) {
      $reservationId = (int)$r['id'];
      $userId = (int)$r['user_id'];
      $ctx = [
        'nom' => (string)($r['user_nom'] ?? ''),
        'titre' => (string)($r['livre_titre'] ?? ''),
        'retour_prevu' => ''
      ];
      ReservationModel::updateStatus($reservationId, 'expiree');
      $created += self::createReminderByChannel(
        $userId,
        'reservation_expiree',
        self::renderTemplate((string)$notifSettings['templates']['reservationExpireeSujet'], $ctx),
        self::renderTemplate((string)$notifSettings['templates']['reservationExpireeMessage'], $ctx),
        $today,
        $notifSettings,
        'livreDisponibleApresReservation'
      );
    }

    Response::json(['ok' => true, 'count' => $created]);
  }

  public static function dispatch(): void {
    AuthMiddleware::requireAdmin();
    $pending = NotificationModel::listPending(50);
    $sent = 0;
    $failed = 0;
    foreach ($pending as $n) {
      $to = $n['user_email'] ?? '';
      if ($to === '') {
        NotificationModel::markFailed((int)$n['id'], 'Email introuvable');
        $failed += 1;
        continue;
      }
      $ok = Mailer::send($to, $n['sujet'], $n['message']);
      if ($ok) {
        NotificationModel::markSent((int)$n['id']);
        $sent += 1;
      } else {
        $err = Mailer::lastError();
        NotificationModel::markFailed((int)$n['id'], $err !== '' ? $err : 'Echec envoi');
        $failed += 1;
      }
    }
    Response::json(['ok' => true, 'sent' => $sent, 'failed' => $failed]);
  }

  public static function resend($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    $n = NotificationModel::findById($id);
    if (!$n) Response::json(['error' => 'Notification introuvable'], 404);
    $to = $n['user_email'] ?? '';
    if ($to === '') {
      NotificationModel::markFailed((int)$n['id'], 'Email introuvable');
      Response::json(['error' => 'Email introuvable'], 409);
    }
    $ok = Mailer::send($to, $n['sujet'], $n['message']);
    if ($ok) {
      NotificationModel::markSent((int)$n['id']);
      Response::json(['ok' => true]);
    }
    $err = Mailer::lastError();
    NotificationModel::markFailed((int)$n['id'], $err !== '' ? $err : 'Echec envoi');
    Response::json(['error' => 'Echec envoi'], 500);
  }
}
