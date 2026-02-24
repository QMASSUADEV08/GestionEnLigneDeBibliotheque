<?php
class AuthMiddleware {
  private static ?int $currentUserId = null;
  private static ?array $currentUser = null;

  public static function requireAuth(): void {
    $headers = getallheaders();
    $auth = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    if (!preg_match('/Bearer\s+(.*)$/', $auth, $m)) {
      Response::json(['error' => 'Unauthorized'], 401);
    }
    $token = $m[1];
    $row = self::verifyToken($token);
    if (!$row) {
      Response::json(['error' => 'Invalid token'], 401);
    }
    self::$currentUserId = (int)$row['user_id'];
    self::$currentUser = null;
  }

  public static function requireAdmin(): void {
    self::requireAuth();
    $user = self::getCurrentUser();
    $role = strtolower(trim((string)($user['role'] ?? '')));
    if (!in_array($role, ['admin', 'administrateur'], true)) {
      Response::json(['error' => 'Accès administrateur requis'], 403);
    }
  }

  public static function generateToken(int $userId): string {
    $config = require __DIR__ . '/../config/config.php';
    $ttl = (int)$config['auth']['token_ttl_minutes'];
    $expiresAt = time() + ($ttl * 60);
    $token = bin2hex(random_bytes(32));
    AuthTokenModel::create($userId, $token, $expiresAt);
    return $token;
  }

  public static function getUserId(): ?int {
    return self::$currentUserId;
  }

  public static function getCurrentUser(): ?array {
    if (!self::$currentUserId) return null;
    if (self::$currentUser !== null) return self::$currentUser;
    self::$currentUser = UserModel::findById((int)self::$currentUserId);
    return self::$currentUser;
  }

  private static function verifyToken(string $token): ?array {
    return AuthTokenModel::findValid($token);
  }
}
