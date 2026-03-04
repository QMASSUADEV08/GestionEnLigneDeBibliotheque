<?php
class NotificationModel {
  private static bool $readColumnsReady = false;
  private static array $defaultTemplates = [
    'empruntDemandeSujet' => 'Demande d emprunt enregistree',
    'empruntDemandeMessage' => 'Votre demande d emprunt est enregistree. Code de retrait: {code_retrait}.',
    'empruntAnnuleSujet' => 'Demande d emprunt annulee',
    'empruntAnnuleMessage' => 'Votre demande d emprunt a ete annulee. Code de retrait: {code_retrait}.',
    'empruntValideSujet' => 'Emprunt valide',
    'empruntValideMessage' => 'Votre emprunt est valide. Code de retrait: {code_retrait}. Retour prevu: {retour_prevu}.',
    'prolongationAccepteeSujet' => 'Prolongation acceptee',
    'prolongationAccepteeMessage' => 'Votre demande de prolongation a ete acceptee pour "{titre}". Nouvelle date limite: {retour_prevu}.',
    'prolongationRefuseeSujet' => 'Prolongation refusee',
    'prolongationRefuseeMessage' => 'Votre demande de prolongation a ete refusee pour "{titre}". Merci de respecter la date limite actuelle: {retour_prevu}.',
    'retourConfirmeSujet' => 'Retour confirme',
    'retourConfirmeMessage' => 'Le retour de votre emprunt a ete confirme.',
    'reservationCreeeSujet' => 'Reservation enregistree',
    'reservationCreeeMessage' => 'Votre reservation est enregistree.',
    'reservationDisponibleSujet' => 'Livre disponible',
    'reservationDisponibleMessage' => 'Votre reservation est disponible.',
    'reservationConfirmeeSujet' => 'Reservation confirmee',
    'reservationConfirmeeMessage' => 'Votre reservation est confirmee.',
    'reservationAnnuleeSujet' => 'Reservation annulee',
    'reservationAnnuleeMessage' => 'Votre reservation a ete annulee.',
    'reservationExpireeSujet' => 'Reservation expiree',
    'reservationExpireeMessage' => 'Votre reservation a expire.',
    'rappelAvantRetourJ3Sujet' => 'Rappel retour J-3',
    'rappelAvantRetourJ3Message' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu dans 3 jours ({retour_prevu}).',
    'rappelAvantRetourSujet' => 'Rappel retour',
    'rappelAvantRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu demain ({retour_prevu}).',
    'rappelJourRetourSujet' => 'Rappel retour aujourd hui',
    'rappelJourRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu aujourd hui ({retour_prevu}).',
    'rappelRetardJ1Sujet' => 'Penalite retard J+1',
    'rappelRetardJ1Message' => 'Bonjour {nom}, votre emprunt "{titre}" est en retard de {jours_retard} jour. Des penalites peuvent s appliquer. Retour prevu: {retour_prevu}.',
    'reservationRappelExpirationSujet' => 'Rappel reservation - expiration proche',
    'reservationRappelExpirationMessage' => 'Bonjour {nom}, votre reservation du livre "{titre}" expire le {expiration}.'
  ];

  private static function ensureReadColumns(): void {
    if (self::$readColumnsReady) return;
    $config = require __DIR__ . '/../config/config.php';
    $dbName = (string)($config['db']['name'] ?? '');
    if ($dbName === '') {
      self::$readColumnsReady = true;
      return;
    }

    $hasLu = Database::fetchOne(
      "SELECT COUNT(*) AS total
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'lu'",
      [$dbName]
    );
    if ((int)($hasLu['total'] ?? 0) === 0) {
      Database::execute("ALTER TABLE notifications ADD COLUMN lu TINYINT(1) NOT NULL DEFAULT 0 AFTER statut");
    }

    $hasLuAt = Database::fetchOne(
      "SELECT COUNT(*) AS total
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'notifications' AND COLUMN_NAME = 'lu_at'",
      [$dbName]
    );
    if ((int)($hasLuAt['total'] ?? 0) === 0) {
      Database::execute("ALTER TABLE notifications ADD COLUMN lu_at DATETIME NULL AFTER lu");
    }

    self::$readColumnsReady = true;
  }

  public static function create(
    int $userId,
    string $type,
    string $sujet,
    string $message,
    string $canal = 'email',
    string $statut = 'cree'
  ): int {
    self::ensureReadColumns();
    Database::execute(
      'INSERT INTO notifications (user_id, type, canal, sujet, message, statut, lu, lu_at, created_at)
       VALUES (?,?,?,?,?,?,?,?,?)',
      [
        $userId,
        $type,
        $canal,
        $sujet,
        $message,
        $statut,
        0,
        null,
        date('Y-m-d H:i:s')
      ]
    );
    return Database::lastInsertId();
  }

  private static function isChannelEnabled(array $notif, string $channel, ?string $settingKey): bool {
    if (!(bool)($notif['activer'] ?? true)) return false;
    if ($settingKey === null || $settingKey === '') return true;
    $bucket = $notif[$channel] ?? null;
    if (!is_array($bucket)) return true;
    if (!array_key_exists($settingKey, $bucket)) return true;
    return (bool)$bucket[$settingKey];
  }

  public static function settingKeyFromType(string $type): ?string {
    $map = [
      'emprunt_valide' => 'confirmationEmprunt',
      'prolongation_acceptee' => 'confirmationEmprunt',
      'prolongation_refusee' => 'confirmationEmprunt',
      'retour_confirme' => 'confirmationRetour',
      'reservation_disponible' => 'livreDisponibleApresReservation',
      'reservation_rappel_expiration' => 'livreDisponibleApresReservation',
      'reservation_expiree' => 'livreDisponibleApresReservation',
      'rappel_avant_retour_j3' => 'rappelAvantRetour24h',
      'rappel_avant_retour_j1' => 'rappelAvantRetour24h',
      'rappel_jour_retour' => 'rappelAvantRetour24h',
      'rappel_retard_j1' => 'alerteRetardEmprunt'
    ];
    return $map[$type] ?? null;
  }

  public static function getTemplates(): array {
    $settings = SettingsModel::getAll();
    $notif = is_array($settings['notifications'] ?? null) ? $settings['notifications'] : [];
    $custom = is_array($notif['templates'] ?? null) ? $notif['templates'] : [];
    $templates = array_merge(self::$defaultTemplates, $custom);
    foreach ([
      'reservationCreeeMessage',
      'reservationDisponibleMessage',
      'reservationConfirmeeMessage',
      'reservationAnnuleeMessage',
      'reservationExpireeMessage'
    ] as $k) {
      if (!isset($templates[$k])) continue;
      $msg = (string)$templates[$k];
      $msg = preg_replace('/\\s*Code\\s+demande\\s*:\\s*\\{code_demande\\}\\.?/i', '', $msg) ?? $msg;
      $msg = preg_replace('/\\s{2,}/', ' ', $msg) ?? $msg;
      $templates[$k] = trim($msg);
    }
    return $templates;
  }

  public static function renderTemplate(string $template, array $ctx = []): string {
    $replacements = [];
    foreach ($ctx as $k => $v) {
      $replacements['{' . $k . '}'] = (string)$v;
    }
    return strtr($template, $replacements);
  }

  public static function compose(string $subjectKey, string $messageKey, array $ctx = []): array {
    $templates = self::getTemplates();
    $subject = (string)($templates[$subjectKey] ?? $subjectKey);
    $message = (string)($templates[$messageKey] ?? '');
    return [
      'subject' => self::renderTemplate($subject, $ctx),
      'message' => self::renderTemplate($message, $ctx)
    ];
  }

  public static function notifyUser(int $userId, string $type, string $sujet, string $message, ?string $settingKey = null): array {
    $settings = SettingsModel::getAll();
    $notif = is_array($settings['notifications'] ?? null) ? $settings['notifications'] : [];
    $key = $settingKey !== null ? $settingKey : self::settingKeyFromType($type);
    $created = ['site' => null, 'email' => null];

    if (self::isChannelEnabled($notif, 'site', $key)) {
      $created['site'] = self::create($userId, $type, $sujet, $message, 'site', 'envoye');
    }
    if (self::isChannelEnabled($notif, 'email', $key)) {
      $created['email'] = self::create($userId, $type, $sujet, $message, 'email', 'cree');
    }

    return $created;
  }

  public static function listPending(int $limit = 25): array {
    self::ensureReadColumns();
    $limit = max(1, (int)$limit);
    return Database::fetchAll(
      "SELECT n.*, u.email AS user_email, u.nom AS user_nom
       FROM notifications n
       LEFT JOIN users u ON u.id = n.user_id
       WHERE n.statut = ? AND n.canal = ?
       ORDER BY n.id ASC
       LIMIT {$limit}",
      ['cree', 'email']
    );
  }

  public static function listAll(int $limit = 50, int $offset = 0): array {
    self::ensureReadColumns();
    $limit = max(1, (int)$limit);
    $offset = max(0, (int)$offset);
    return Database::fetchAll(
      "SELECT n.*, COALESCE(n.lu, 0) AS lu, n.lu_at, u.email AS user_email, u.nom AS user_nom
       FROM notifications n
       LEFT JOIN users u ON u.id = n.user_id
       ORDER BY n.id DESC
       LIMIT {$limit} OFFSET {$offset}"
    );
  }

  public static function findById(int $id): ?array {
    self::ensureReadColumns();
    return Database::fetchOne(
      'SELECT n.*, COALESCE(n.lu, 0) AS lu, n.lu_at, u.email AS user_email, u.nom AS user_nom
       FROM notifications n
       LEFT JOIN users u ON u.id = n.user_id
       WHERE n.id = ? LIMIT 1',
      [$id]
    );
  }

  public static function markSent(int $id): void {
    Database::execute('UPDATE notifications SET statut = ? WHERE id = ?', ['envoye', $id]);
  }

  public static function markFailed(int $id, string $error): void {
    Database::execute('UPDATE notifications SET statut = ?, last_error = ? WHERE id = ?', ['echec', $error, $id]);
  }

  public static function listByUserId(int $userId, int $limit = 50, int $offset = 0, ?string $canal = null, ?string $statut = null): array {
    self::ensureReadColumns();
    $limit = max(1, (int)$limit);
    $offset = max(0, (int)$offset);
    $sql = "SELECT n.*, COALESCE(n.lu, 0) AS lu, n.lu_at, u.email AS user_email, u.nom AS user_nom
       FROM notifications n
       LEFT JOIN users u ON u.id = n.user_id
       WHERE n.user_id = ?";
    $params = [$userId];
    if ($canal !== null && $canal !== '') {
      $sql .= ' AND n.canal = ?';
      $params[] = $canal;
    }
    if ($statut !== null && $statut !== '') {
      $sql .= ' AND n.statut = ?';
      $params[] = $statut;
    }
    $sql .= " ORDER BY n.id DESC
       LIMIT {$limit} OFFSET {$offset}";
    return Database::fetchAll(
      $sql,
      $params
    );
  }

  public static function markReadByUserAndId(int $userId, int $id): void {
    self::ensureReadColumns();
    Database::execute(
      'UPDATE notifications SET lu = 1, lu_at = COALESCE(lu_at, ?) WHERE id = ? AND user_id = ?',
      [date('Y-m-d H:i:s'), $id, $userId]
    );
  }

  public static function markAllReadByUser(int $userId, ?string $canal = null): void {
    self::ensureReadColumns();
    if ($canal !== null && $canal !== '') {
      Database::execute(
        'UPDATE notifications SET lu = 1, lu_at = COALESCE(lu_at, ?) WHERE user_id = ? AND canal = ? AND COALESCE(lu, 0) = 0',
        [date('Y-m-d H:i:s'), $userId, $canal]
      );
      return;
    }
    Database::execute(
      'UPDATE notifications SET lu = 1, lu_at = COALESCE(lu_at, ?) WHERE user_id = ? AND COALESCE(lu, 0) = 0',
      [date('Y-m-d H:i:s'), $userId]
    );
  }

  public static function countUnreadByUser(int $userId, ?string $canal = null): int {
    self::ensureReadColumns();
    if ($canal !== null && $canal !== '') {
      $row = Database::fetchOne(
        'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND canal = ? AND COALESCE(lu, 0) = 0',
        [$userId, $canal]
      );
      return (int)($row['total'] ?? 0);
    }
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND COALESCE(lu, 0) = 0',
      [$userId]
    );
    return (int)($row['total'] ?? 0);
  }

  public static function existsForDate(int $userId, string $type, string $ymd, ?string $canal = null): bool {
    if ($canal !== null && $canal !== '') {
      $row = Database::fetchOne(
        'SELECT COUNT(*) AS total
         FROM notifications
         WHERE user_id = ? AND type = ? AND DATE(created_at) = ? AND canal = ?',
        [$userId, $type, $ymd, $canal]
      );
      return (int)($row['total'] ?? 0) > 0;
    }
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total
       FROM notifications
       WHERE user_id = ? AND type = ? AND DATE(created_at) = ?',
      [$userId, $type, $ymd]
    );
    return (int)($row['total'] ?? 0) > 0;
  }
}
