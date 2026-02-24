<?php
class CategoriesController {
  public static function index(): void {
    AuthMiddleware::requireAdmin();
    $list = CategorieModel::listAll();
    Response::json($list);
  }

  public static function create(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['nom']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $nom = trim((string)$input['nom']);
    if ($nom === '') Response::json(['errors' => ['nom' => 'Nom invalide']], 422);
    if (CategorieModel::findByName($nom)) {
      Response::json(['errors' => ['nom' => 'Catégorie déjà existante']], 409);
    }
    $id = CategorieModel::create($nom);
    Response::json(['id' => $id], 201);
  }

  public static function update($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['nom']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $nom = trim((string)$input['nom']);
    if ($nom === '') Response::json(['errors' => ['nom' => 'Nom invalide']], 422);
    $exist = CategorieModel::findByName($nom);
    if ($exist && (int)$exist['id'] !== $id) {
      Response::json(['errors' => ['nom' => 'Catégorie déjà existante']], 409);
    }
    CategorieModel::update($id, $nom);
    Response::json(['ok' => true]);
  }

  public static function delete($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    $cat = CategorieModel::findById($id);
    if (!$cat) Response::json(['error' => 'Catégorie introuvable'], 404);
    $count = LivreModel::countByCategorie($cat['nom']);
    if ($count > 0) {
      Response::json(['error' => 'Suppression impossible : des livres utilisent cette catégorie'], 409);
    }
    CategorieModel::delete($id);
    Response::json(['ok' => true]);
  }
}
