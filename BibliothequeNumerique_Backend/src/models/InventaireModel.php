<?php
class InventaireModel {
  public static function listAll(): array {
    return Database::fetchAll(
      'SELECT i.*,
              COUNT(l.id) AS livres_comptes,
              SUM(CASE WHEN l.ecart != 0 THEN 1 ELSE 0 END) AS livres_modifies,
              COALESCE(SUM(l.ecart), 0) AS ecart_total
       FROM inventaires i
       LEFT JOIN inventaire_lignes l ON l.inventaire_id = i.id
       GROUP BY i.id
       ORDER BY i.id DESC'
    );
  }

  public static function create(array $data): int {
    Database::execute(
      'INSERT INTO inventaires (categorie_id, statut, admin_id, date_inventaire) VALUES (?,?,?,?)',
      [
        (int)$data['categorie_id'],
        $data['statut'],
        (int)$data['admin_id'],
        $data['date_inventaire']
      ]
    );
    return Database::lastInsertId();
  }
}
