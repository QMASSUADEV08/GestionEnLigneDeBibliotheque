<?php
class ExemplaireModel {
  public static function createManyForLivre(int $livreId, int $count): void {
    self::createAdditionalForLivre($livreId, $count);
  }

  public static function createAdditionalForLivre(int $livreId, int $additional): void {
    if ($additional <= 0) return;
    $start = self::countAllByLivreId($livreId) + 1;
    for ($i = 0; $i < $additional; $i += 1) {
      $seq = $start + $i;
      $code = sprintf('EX-%d-%04d', $livreId, $seq);
      Database::execute(
        'INSERT INTO exemplaires (livre_id, code_interne, statut, created_at) VALUES (?,?,?,?)',
        [$livreId, $code, 'disponible', date('Y-m-d H:i:s')]
      );
      $exId = Database::lastInsertId();
      Database::execute(
        'INSERT INTO exemplaire_historiques (exemplaire_id, action, note, created_at) VALUES (?,?,?,?)',
        [$exId, 'creation', null, date('Y-m-d H:i:s')]
      );
    }
  }

  public static function countAllByLivreId(int $livreId): int {
    $row = Database::fetchOne('SELECT COUNT(*) AS total FROM exemplaires WHERE livre_id = ?', [$livreId]);
    return (int)($row['total'] ?? 0);
  }

  public static function countByStatut(int $livreId, string $statut): int {
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM exemplaires WHERE livre_id = ? AND statut = ?',
      [$livreId, $statut]
    );
    return (int)($row['total'] ?? 0);
  }

  public static function countDisponibleByLivreId(int $livreId): int {
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM exemplaires WHERE livre_id = ? AND statut = ?',
      [$livreId, 'disponible']
    );
    return (int)($row['total'] ?? 0);
  }

  public static function listDisponibleIdsByLivreId(int $livreId, int $limit): array {
    $rows = Database::fetchAll(
      'SELECT id FROM exemplaires WHERE livre_id = ? AND statut = ? ORDER BY id ASC LIMIT ?',
      [$livreId, 'disponible', $limit]
    );
    return array_map(fn($r) => (int)$r['id'], $rows);
  }

  public static function getAvailableByLivreId(int $livreId): ?array {
    return Database::fetchOne(
      'SELECT * FROM exemplaires WHERE livre_id = ? AND statut = ? ORDER BY id ASC LIMIT 1',
      [$livreId, 'disponible']
    );
  }

  public static function findById(int $id): ?array {
    return Database::fetchOne('SELECT * FROM exemplaires WHERE id = ? LIMIT 1', [$id]);
  }

  public static function updateStatut(int $id, string $statut, ?string $note = null): void {
    Database::execute('UPDATE exemplaires SET statut = ? WHERE id = ?', [$statut, $id]);
    Database::execute(
      'INSERT INTO exemplaire_historiques (exemplaire_id, action, note, created_at) VALUES (?,?,?,?)',
      [$id, $statut, $note, date('Y-m-d H:i:s')]
    );
  }

  public static function retireDisponibles(int $livreId, int $count, ?string $note = null): void {
    if ($count <= 0) return;
    $ids = self::listDisponibleIdsByLivreId($livreId, $count);
    if (count($ids) < $count) {
      throw new RuntimeException('Stock disponible insuffisant pour retrait');
    }
    foreach ($ids as $id) {
      self::updateStatut($id, 'retire', $note);
    }
  }
}
