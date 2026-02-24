<?php
class InventaireLigneModel {
  public static function createMany(int $inventaireId, array $lignes): void {
    foreach ($lignes as $l) {
      Database::execute(
        'INSERT INTO inventaire_lignes (inventaire_id, livre_id, stock_systeme, stock_physique, ecart, note)
         VALUES (?,?,?,?,?,?)',
        [
          $inventaireId,
          (int)$l['livre_id'],
          (int)$l['stock_systeme'],
          (int)$l['stock_physique'],
          (int)$l['ecart'],
          $l['note'] ?? null
        ]
      );
    }
  }
}
