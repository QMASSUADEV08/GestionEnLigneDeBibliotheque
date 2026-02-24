<?php
class InventaireController {
  public static function index(): void {
    AuthMiddleware::requireAdmin();
    $list = InventaireModel::listAll();
    Response::json($list);
  }

  public static function create(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['categorie_id','statut','admin_id','date_inventaire']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $id = InventaireModel::create($input);
    Response::json(['id' => $id], 201);
  }

  public static function apply(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['categorie_id','admin_id','date_inventaire','lignes']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (!is_array($input['lignes']) || count($input['lignes']) === 0) {
      Response::json(['errors' => ['lignes' => 'Aucune ligne fournie']], 422);
    }
    $pdo = Database::connection();
    try {
      $pdo->beginTransaction();
      $inventaireId = InventaireModel::create([
        'categorie_id' => (int)$input['categorie_id'],
        'statut' => $input['statut'] ?? 'Appliqué',
        'admin_id' => (int)$input['admin_id'],
        'date_inventaire' => $input['date_inventaire']
      ]);

      $lignes = [];
      foreach ($input['lignes'] as $l) {
        if (!isset($l['livre_id'])) continue;
        $stockSysteme = (int)($l['stock_systeme'] ?? 0);
        $stockPhysique = (int)($l['stock_physique'] ?? 0);
        $lignes[] = [
          'livre_id' => (int)$l['livre_id'],
          'stock_systeme' => $stockSysteme,
          'stock_physique' => $stockPhysique,
          'ecart' => $stockPhysique - $stockSysteme,
          'note' => $l['note'] ?? null
        ];
      }

      InventaireLigneModel::createMany($inventaireId, $lignes);

      foreach ($lignes as $l) {
        $livreId = (int)$l['livre_id'];
        $stockPhysique = (int)$l['stock_physique'];
        $totalEx = ExemplaireModel::countAllByLivreId($livreId);
        $retireCount = ExemplaireModel::countByStatut($livreId, 'retire');
        $actifs = $totalEx - $retireCount;
        $emprunte = ExemplaireModel::countByStatut($livreId, 'emprunte');

        if ($stockPhysique < $emprunte) {
          throw new RuntimeException('Stock physique inférieur aux emprunts en cours');
        }

        if ($stockPhysique > $actifs) {
          $add = $stockPhysique - $actifs;
          ExemplaireModel::createAdditionalForLivre($livreId, $add);
        } elseif ($stockPhysique < $actifs) {
          $remove = $actifs - $stockPhysique;
          ExemplaireModel::retireDisponibles($livreId, $remove, 'inventaire');
        }

        $disponible = $stockPhysique - $emprunte;
        Database::execute(
          'UPDATE livres SET stock_total = ?, stock_disponible = ? WHERE id = ?',
          [$stockPhysique, $disponible, $livreId]
        );
      }

      $pdo->commit();
      Response::json(['id' => $inventaireId], 201);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      if ($e instanceof RuntimeException) {
        Response::json(['error' => $e->getMessage()], 409);
      }
      Response::json(['error' => 'Erreur application inventaire'], 500);
    }
  }
}
