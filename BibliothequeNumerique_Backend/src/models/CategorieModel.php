<?php
class CategorieModel {
  public static function listAll(): array {
    return Database::fetchAll('SELECT * FROM categories ORDER BY nom ASC');
  }

  public static function findById(int $id): ?array {
    return Database::fetchOne('SELECT * FROM categories WHERE id = ? LIMIT 1', [$id]);
  }

  public static function findByName(string $nom): ?array {
    return Database::fetchOne('SELECT * FROM categories WHERE LOWER(nom) = LOWER(?) LIMIT 1', [$nom]);
  }

  public static function create(string $nom): int {
    Database::execute('INSERT INTO categories (nom) VALUES (?)', [$nom]);
    return Database::lastInsertId();
  }

  public static function update(int $id, string $nom): void {
    Database::execute('UPDATE categories SET nom = ? WHERE id = ?', [$nom, $id]);
  }

  public static function delete(int $id): void {
    Database::execute('DELETE FROM categories WHERE id = ?', [$id]);
  }
}
