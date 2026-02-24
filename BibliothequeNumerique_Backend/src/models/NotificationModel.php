<?php
class NotificationModel {
  public static function create(
    int $userId,
    string $type,
    string $sujet,
    string $message,
    string $canal = 'email',
    string $statut = 'cree'
  ): int {
    Database::execute(
      'INSERT INTO notifications (user_id, type, canal, sujet, message, statut, created_at)
       VALUES (?,?,?,?,?,?,?)',
      [
        $userId,
        $type,
        $canal,
        $sujet,
        $message,
        $statut,
        date('Y-m-d H:i:s')
      ]
    );
    return Database::lastInsertId();
  }

  public static function listPending(int $limit = 25): array {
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
    $limit = max(1, (int)$limit);
    $offset = max(0, (int)$offset);
    return Database::fetchAll(
      "SELECT n.*, u.email AS user_email, u.nom AS user_nom
       FROM notifications n
       LEFT JOIN users u ON u.id = n.user_id
       ORDER BY n.id DESC
       LIMIT {$limit} OFFSET {$offset}"
    );
  }

  public static function findById(int $id): ?array {
    return Database::fetchOne(
      'SELECT n.*, u.email AS user_email, u.nom AS user_nom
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

  public static function listByUserId(int $userId, int $limit = 50, int $offset = 0): array {
    $limit = max(1, (int)$limit);
    $offset = max(0, (int)$offset);
    return Database::fetchAll(
      "SELECT n.*, u.email AS user_email, u.nom AS user_nom
       FROM notifications n
       LEFT JOIN users u ON u.id = n.user_id
       WHERE n.user_id = ?
       ORDER BY n.id DESC
       LIMIT {$limit} OFFSET {$offset}",
      [$userId]
    );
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
