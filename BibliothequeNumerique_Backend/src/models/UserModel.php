<?php
class UserModel {
  private static bool $genreColumnReady = false;

  private static function ensureGenreColumn(): void {
    // Migration defensive: ajoute la colonne genre sur les bases deja existantes.
    if (self::$genreColumnReady) return;
    try {
      $col = Database::fetchOne("SHOW COLUMNS FROM users LIKE 'genre'");
      if (!$col) {
        Database::execute("ALTER TABLE users ADD COLUMN genre VARCHAR(20) NULL AFTER nom");
      }
    } catch (Throwable $e) {
      // Si la migration auto echoue, on ne bloque pas toute l'application.
    }
    self::$genreColumnReady = true;
  }

  public static function findByEmail(string $email): ?array {
    self::ensureGenreColumn();
    return Database::fetchOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [$email]);
  }

  public static function findById(int $id): ?array {
    self::ensureGenreColumn();
    return Database::fetchOne('SELECT * FROM users WHERE id = ? LIMIT 1', [$id]);
  }

  public static function create(array $data): int {
    self::ensureGenreColumn();
    Database::execute(
      'INSERT INTO users (nom,genre,email,role,statut,telephone,photo,password_hash,created_at) VALUES (?,?,?,?,?,?,?,?,?)',
      [
        $data['nom'],
        $data['genre'] ?? null,
        $data['email'],
        $data['role'],
        $data['statut'],
        $data['telephone'] ?? null,
        $data['photo'] ?? null,
        $data['password_hash'],
        date('Y-m-d H:i:s')
      ]
    );
    return Database::lastInsertId();
  }

  public static function listAll(): array {
    self::ensureGenreColumn();
    return Database::fetchAll('SELECT * FROM users ORDER BY id DESC');
  }

  public static function listAllWithStats(): array {
    self::ensureGenreColumn();
    return Database::fetchAll(
      "SELECT
         u.*,
         COALESCE(ea.total, 0) AS emprunts_actifs,
         COALESCE(er.total, 0) AS emprunts_retard,
         COALESCE(ra.total, 0) AS reservations_actives
       FROM users u
       LEFT JOIN (
         SELECT user_id, COUNT(*) AS total
         FROM emprunts
         WHERE statut IN ('en_attente','en_attente_livraison','en_livraison','actif','retard','prolonge')
         GROUP BY user_id
       ) ea ON ea.user_id = u.id
       LEFT JOIN (
         SELECT user_id, COUNT(*) AS total
         FROM emprunts
         WHERE statut = 'retard'
         GROUP BY user_id
       ) er ON er.user_id = u.id
       LEFT JOIN (
         SELECT user_id, COUNT(*) AS total
         FROM reservations
         WHERE statut IN ('active','notifiee','confirmee')
         GROUP BY user_id
       ) ra ON ra.user_id = u.id
       ORDER BY u.id DESC"
    );
  }

  public static function update(int $id, array $data): void {
    self::ensureGenreColumn();
    Database::execute(
      'UPDATE users SET nom = ?, genre = COALESCE(?, genre), email = ?, role = ?, statut = ?, telephone = ?, photo = ? WHERE id = ?',
      [
        $data['nom'],
        $data['genre'] ?? null,
        $data['email'],
        $data['role'],
        $data['statut'],
        $data['telephone'] ?? null,
        $data['photo'] ?? null,
        $id
      ]
    );
  }

  public static function delete(int $id): void {
    Database::execute('DELETE FROM users WHERE id = ?', [$id]);
  }

  public static function updateProfile(int $id, array $data): void {
    self::ensureGenreColumn();
    Database::execute(
      'UPDATE users SET nom = ?, genre = COALESCE(?, genre), email = ?, telephone = ?, photo = ? WHERE id = ?',
      [
        $data['nom'],
        $data['genre'] ?? null,
        $data['email'],
        $data['telephone'] ?? null,
        $data['photo'] ?? null,
        $id
      ]
    );
  }

  public static function sanitize(array $user): array {
    $safe = $user;
    unset($safe['password_hash']);
    return $safe;
  }

  public static function sanitizeList(array $users): array {
    return array_map([self::class, 'sanitize'], $users);
  }
}
