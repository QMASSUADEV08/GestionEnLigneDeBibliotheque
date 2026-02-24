<?php
class LivresController {
  public static function index(): void {
    AuthMiddleware::requireAdmin();
    $list = LivreModel::listAll();
    Response::json($list);
  }

  public static function create(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['titre','auteur','categorie','stock_total','stock_disponible','date_ajout']);
    $duree = $input['duree_emprunt_jours'] ?? null;
    if ($duree !== null && $duree !== '' && (int)$duree <= 0) {
      $errors['duree_emprunt_jours'] = 'Duree emprunt invalide';
    }
    if ($errors) Response::json(['errors' => $errors], 422);
    $pdo = Database::connection();
    try {
      $pdo->beginTransaction();
      $id = LivreModel::create($input);
      $stockTotal = (int)$input['stock_total'];
      if ($stockTotal > 0) {
        ExemplaireModel::createManyForLivre($id, $stockTotal);
      }
      $pdo->commit();
      Response::json(['id' => $id], 201);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      Response::json(['error' => 'Erreur création livre'], 500);
    }
  }

  public static function update($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['titre','auteur','categorie']);
    $duree = $input['duree_emprunt_jours'] ?? null;
    if ($duree !== null && $duree !== '' && (int)$duree <= 0) {
      $errors['duree_emprunt_jours'] = 'Duree emprunt invalide';
    }
    if ($errors) Response::json(['errors' => $errors], 422);
    LivreModel::update($id, $input);
    Response::json(['ok' => true]);
  }

  public static function delete($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];

    $livre = LivreModel::findById($id);
    if (!$livre) Response::json(['error' => 'Livre introuvable'], 404);

    $activeLoans = (int)(Database::fetchOne(
      "SELECT COUNT(*) AS total FROM emprunts WHERE livre_id = ? AND statut IN ('en_attente','en_attente_livraison','en_livraison','actif','retard','prolonge')",
      [$id]
    )['total'] ?? 0);
    if ($activeLoans > 0) {
      Response::json(['error' => 'Suppression impossible : emprunts en cours sur ce livre'], 409);
    }

    $activeReservations = (int)(Database::fetchOne(
      "SELECT COUNT(*) AS total FROM reservations WHERE livre_id = ? AND statut IN ('active','notifiee','confirmee')",
      [$id]
    )['total'] ?? 0);
    if ($activeReservations > 0) {
      Response::json(['error' => 'Suppression impossible : réservations actives sur ce livre'], 409);
    }

    $pdo = Database::connection();
    try {
      $pdo->beginTransaction();

      $rows = Database::fetchAll(
        "SELECT id, livre_id, exemplaire_id FROM emprunts WHERE livre_id = ?",
        [$id]
      );
      foreach ($rows as $row) {
        $exemplaireId = (int)($row['exemplaire_id'] ?? 0);
        if ($exemplaireId <= 0) continue;
        $ex = ExemplaireModel::findById($exemplaireId);
        if (!$ex) continue;
        if (($ex['statut'] ?? '') === 'emprunte') {
          ExemplaireModel::updateStatut($exemplaireId, 'disponible', 'suppression_livre');
        }
      }

      Database::execute('DELETE FROM inventaire_lignes WHERE livre_id = ?', [$id]);
      Database::execute('DELETE FROM reservations WHERE livre_id = ?', [$id]);
      Database::execute('DELETE FROM emprunts WHERE livre_id = ?', [$id]);
      LivreModel::delete($id);

      $pdo->commit();
      Response::json(['ok' => true]);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      Response::json(['error' => 'Erreur suppression livre'], 500);
    }
  }
}
