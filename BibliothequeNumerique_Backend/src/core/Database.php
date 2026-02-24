<?php
class Database {
  private static ?PDO $pdo = null;

  public static function connection(): PDO {
    if (self::$pdo) return self::$pdo;
    $config = require __DIR__ . '/../config/config.php';
    $db = $config['db'];
    $dsn = sprintf(
      'mysql:host=%s;port=%d;dbname=%s;charset=%s',
      $db['host'],
      (int)$db['port'],
      $db['name'],
      $db['charset']
    );
    self::$pdo = new PDO($dsn, $db['user'], $db['pass'], [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
    return self::$pdo;
  }

  public static function fetchAll(string $sql, array $params = []): array {
    $stmt = self::connection()->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
  }

  public static function fetchOne(string $sql, array $params = []): ?array {
    $stmt = self::connection()->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    return $row ?: null;
  }

  public static function execute(string $sql, array $params = []): void {
    $stmt = self::connection()->prepare($sql);
    $stmt->execute($params);
  }

  public static function lastInsertId(): int {
    return (int)self::connection()->lastInsertId();
  }
}
