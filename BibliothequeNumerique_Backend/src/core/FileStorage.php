<?php
class FileStorage {
  public static function read(string $file): array {
    if (!file_exists($file)) {
      self::write($file, []);
      return [];
    }
    $content = file_get_contents($file);
    $data = json_decode($content ?: '[]', true);
    return is_array($data) ? $data : [];
  }

  public static function write(string $file, array $data): void {
    $dir = dirname($file);
    if (!is_dir($dir)) mkdir($dir, 0777, true);
    file_put_contents($file, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
  }

  public static function nextId(array $items): int {
    $max = 0;
    foreach ($items as $it) {
      if (isset($it['id']) && (int)$it['id'] > $max) $max = (int)$it['id'];
    }
    return $max + 1;
  }
}
