<?php
class ReservationModel {
  public static function listAll(): array {
    $rows = Database::fetchAll(
      'SELECT r.id, r.date_reservation, r.statut, r.file_attente, r.expiration, r.date_notification, r.date_confirmation,
              u.id AS user_id, u.nom AS user_nom, u.email AS user_email, u.photo AS user_photo,
              l.id AS livre_id, l.titre AS livre_titre, l.categorie AS livre_categorie, l.couverture AS livre_couverture
       FROM reservations r
       LEFT JOIN users u ON u.id = r.user_id
       LEFT JOIN livres l ON l.id = r.livre_id
       ORDER BY r.id DESC'
    );

    $out = [];
    foreach ($rows as $r) {
      $u = $r['user_id'] ? [
        'nom' => $r['user_nom'],
        'email' => $r['user_email'],
        'photo' => $r['user_photo'] ?? null
      ] : null;
      $l = $r['livre_id'] ? [
        'titre' => $r['livre_titre'],
        'categorie' => $r['livre_categorie'],
        'image' => $r['livre_couverture'] ?? null
      ] : null;
      $out[] = [
        'id' => $r['id'],
        'utilisateur' => $u,
        'livre' => $l,
        'date' => $r['date_reservation'],
        'statut' => $r['statut'],
        'file' => (int)$r['file_attente'],
        'expiration' => $r['expiration'] ?? null,
        'dateNotification' => $r['date_notification'] ?? null,
        'dateConfirmation' => $r['date_confirmation'] ?? null
      ];
    }
    return $out;
  }

  public static function listByUserId(int $userId): array {
    $rows = Database::fetchAll(
      'SELECT r.id, r.user_id, r.livre_id, r.date_reservation, r.statut, r.file_attente, r.expiration, r.date_notification, r.date_confirmation,
              u.nom AS user_nom, u.email AS user_email, u.photo AS user_photo,
              l.titre AS livre_titre, l.categorie AS livre_categorie, l.couverture AS livre_couverture
       FROM reservations r
       LEFT JOIN users u ON u.id = r.user_id
       LEFT JOIN livres l ON l.id = r.livre_id
       WHERE r.user_id = ?
       ORDER BY r.id DESC',
      [$userId]
    );

    $out = [];
    foreach ($rows as $r) {
      $u = [
        'nom' => $r['user_nom'],
        'email' => $r['user_email'],
        'photo' => $r['user_photo'] ?? null
      ];
      $l = [
        'titre' => $r['livre_titre'],
        'categorie' => $r['livre_categorie'],
        'image' => $r['livre_couverture'] ?? null
      ];
      $out[] = [
        'id' => $r['id'],
        'utilisateur' => $u,
        'livre' => $l,
        'date' => $r['date_reservation'],
        'statut' => $r['statut'],
        'file' => (int)$r['file_attente'],
        'expiration' => $r['expiration'] ?? null,
        'dateNotification' => $r['date_notification'] ?? null,
        'dateConfirmation' => $r['date_confirmation'] ?? null
      ];
    }
    return $out;
  }

  public static function create(array $data): int {
    Database::execute(
      'INSERT INTO reservations (user_id, livre_id, date_reservation, statut, file_attente, expiration)
       VALUES (?,?,?,?,?,?)',
      [
        (int)$data['user_id'],
        (int)$data['livre_id'],
        $data['date_reservation'],
        $data['statut'],
        (int)($data['file_attente'] ?? 1),
        $data['expiration'] ?? null
      ]
    );
    return Database::lastInsertId();
  }

  public static function updateStatus(int $id, string $statut): void {
    Database::execute('UPDATE reservations SET statut = ? WHERE id = ?', [$statut, $id]);
  }

  public static function findFirstActiveByLivreId(int $livreId): ?array {
    return Database::fetchOne(
      'SELECT * FROM reservations WHERE livre_id = ? AND statut = ? ORDER BY id ASC LIMIT 1',
      [$livreId, 'active']
    );
  }

  public static function findPriorityForBorrowByLivreId(int $livreId): ?array {
    return Database::fetchOne(
      "SELECT *
       FROM reservations
       WHERE livre_id = ? AND statut IN ('notifiee', 'active')
       ORDER BY CASE WHEN statut = 'notifiee' THEN 0 ELSE 1 END, id ASC
       LIMIT 1",
      [$livreId]
    );
  }

  public static function markNotified(int $id, ?string $expiration = null): void {
    Database::execute(
      'UPDATE reservations SET statut = ?, date_notification = ?, expiration = ? WHERE id = ?',
      ['notifiee', date('Y-m-d H:i:s'), $expiration, $id]
    );
  }

  public static function delete(int $id): void {
    Database::execute('DELETE FROM reservations WHERE id = ?', [$id]);
  }

  public static function findById(int $id): ?array {
    return Database::fetchOne('SELECT * FROM reservations WHERE id = ? LIMIT 1', [$id]);
  }

  public static function countQueueForLivre(int $livreId): int {
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM reservations WHERE livre_id = ? AND statut IN (?, ?, ?)',
      [$livreId, 'active', 'notifiee', 'confirmee']
    );
    return (int)($row['total'] ?? 0);
  }

  public static function countActiveByUserId(int $userId): int {
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM reservations WHERE user_id = ? AND statut IN (?,?)',
      [$userId, 'active', 'notifiee']
    );
    return (int)($row['total'] ?? 0);
  }

  public static function hasActiveForLivre(int $userId, int $livreId): bool {
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM reservations WHERE user_id = ? AND livre_id = ? AND statut IN (?,?)',
      [$userId, $livreId, 'active', 'notifiee']
    );
    return (int)($row['total'] ?? 0) > 0;
  }
}
