<?php
class AuthRefreshTokenModel {
  public static function create(int $userId, string $token, int $expiresAt): void {
    Database::execute(
      'INSERT INTO auth_refresh_tokens (user_id, token_hash, expires_at, created_at) VALUES (?,?,?,?)',
      [
        $userId,
        hash('sha256', $token),
        $expiresAt,
        time()
      ]
    );
  }

  public static function findValid(string $token): ?array {
    $hash = hash('sha256', $token);
    return Database::fetchOne(
      'SELECT * FROM auth_refresh_tokens WHERE token_hash = ? AND expires_at >= ? LIMIT 1',
      [$hash, time()]
    );
  }

  public static function revoke(string $token): void {
    $hash = hash('sha256', $token);
    Database::execute('DELETE FROM auth_refresh_tokens WHERE token_hash = ?', [$hash]);
  }

  public static function revokeByUserId(int $userId): void {
    Database::execute('DELETE FROM auth_refresh_tokens WHERE user_id = ?', [$userId]);
  }
}
