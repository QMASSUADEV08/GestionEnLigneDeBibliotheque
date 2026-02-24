<?php
class PasswordResetModel {
  public static function create(int $userId, string $token, int $expiresAt): void {
    Database::execute(
      'INSERT INTO password_resets (user_id, token_hash, expires_at, used_at, created_at) VALUES (?,?,?,?,?)',
      [
        $userId,
        hash('sha256', $token),
        $expiresAt,
        null,
        time()
      ]
    );
  }

  public static function findValid(string $token): ?array {
    $hash = hash('sha256', $token);
    return Database::fetchOne(
      'SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at >= ? LIMIT 1',
      [$hash, time()]
    );
  }

  public static function markUsed(int $id): void {
    Database::execute('UPDATE password_resets SET used_at = ? WHERE id = ?', [time(), $id]);
  }
}
