<?php
class LivreModel {
  private static function normalizeDuree($value): ?int {
    if ($value === null || $value === '') return null;
    $n = (int)$value;
    return $n > 0 ? $n : null;
  }

  public static function listAll(): array {
    return Database::fetchAll('SELECT * FROM livres ORDER BY id DESC');
  }

  public static function findById(int $id): ?array {
    return Database::fetchOne('SELECT * FROM livres WHERE id = ? LIMIT 1', [$id]);
  }

  public static function findByTitre(string $titre): ?array {
    return Database::fetchOne('SELECT * FROM livres WHERE LOWER(titre) = LOWER(?) LIMIT 1', [$titre]);
  }

  public static function create(array $data): int {
    Database::execute(
      'INSERT INTO livres (titre,auteur,categorie,isbn,description,couverture,duree_emprunt_jours,stock_total,stock_disponible,date_ajout)
       VALUES (?,?,?,?,?,?,?,?,?,?)',
      [
        $data['titre'],
        $data['auteur'],
        $data['categorie'],
        $data['isbn'] ?? null,
        $data['description'] ?? null,
        $data['couverture'] ?? null,
        self::normalizeDuree($data['duree_emprunt_jours'] ?? null),
        (int)$data['stock_total'],
        (int)$data['stock_disponible'],
        $data['date_ajout']
      ]
    );
    return Database::lastInsertId();
  }

  public static function update(int $id, array $data): void {
    Database::execute(
      'UPDATE livres SET titre = ?, auteur = ?, categorie = ?, isbn = ?, description = ?, couverture = ?, duree_emprunt_jours = ? WHERE id = ?',
      [
        $data['titre'],
        $data['auteur'],
        $data['categorie'],
        $data['isbn'] ?? null,
        $data['description'] ?? null,
        $data['couverture'] ?? null,
        self::normalizeDuree($data['duree_emprunt_jours'] ?? null),
        $id
      ]
    );
  }

  public static function delete(int $id): void {
    Database::execute('DELETE FROM livres WHERE id = ?', [$id]);
  }

  public static function countByCategorie(string $categorie): int {
    $row = Database::fetchOne('SELECT COUNT(*) AS total FROM livres WHERE categorie = ?', [$categorie]);
    return (int)($row['total'] ?? 0);
  }

  public static function updateStockDisponible(int $id, int $stockDisponible): void {
    $livre = self::findById($id);
    if (!$livre) return;
    $total = (int)($livre['stock_total'] ?? 0);
    $next = max(0, $stockDisponible);
    if ($total > 0 && $next > $total) $next = $total;
    Database::execute('UPDATE livres SET stock_disponible = ? WHERE id = ?', [$next, $id]);
  }
}
