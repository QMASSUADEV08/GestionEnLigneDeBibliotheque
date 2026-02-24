<?php
class UtilisateursController {
  private static function sendWelcomeCredentialsMail(string $to, string $nom, string $password, ?string $genre = null): bool {
    $subject = 'Bienvenue - Vos acces Bibliotheque Numerique';
    $g = strtolower(trim((string)$genre));
    $civilite = 'Bonjour';
    if ($g === 'homme' || $g === 'm') $civilite = 'Cher Monsieur';
    if ($g === 'femme' || $g === 'f') $civilite = 'Chere Madame';

    $message = "{$civilite} {$nom},\n\n";
    $message .= "Bienvenue sur la Bibliotheque Numerique.\n";
    $message .= "Votre compte a ete cree avec succes.\n\n";
    $message .= "Identifiants de connexion:\n";
    $message .= "- Email: {$to}\n";
    $message .= "- Code de connexion: {$password}\n\n";
    $message .= "Merci de vous connecter puis de modifier votre mot de passe.\n\n";
    $message .= "Cordialement,\n";
    $message .= "Equipe Bibliotheque Numerique";
    return Mailer::send($to, $subject, $message);
  }

  public static function index(): void {
    AuthMiddleware::requireAdmin();
    $list = UserModel::sanitizeList(UserModel::listAllWithStats());
    Response::json($list);
  }

  public static function create(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['nom', 'email', 'role', 'statut', 'genre']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $genre = trim((string)($input['genre'] ?? ''));
    if (!in_array($genre, ['Homme', 'Femme'], true)) {
      Response::json(['errors' => ['genre' => 'Genre invalide']], 422);
    }
    if (!Validator::email($input['email'])) {
      Response::json(['errors' => ['email' => 'Email invalide']], 422);
    }
    if (UserModel::findByEmail($input['email'])) {
      Response::json(['errors' => ['email' => 'Email deja utilise']], 409);
    }

    $password = $input['password'] ?? bin2hex(random_bytes(4));
    $id = UserModel::create([
      'nom' => $input['nom'],
      'genre' => $genre,
      'email' => $input['email'],
      'role' => $input['role'],
      'statut' => $input['statut'],
      'telephone' => $input['telephone'] ?? null,
      'photo' => $input['photo'] ?? null,
      'password_hash' => password_hash($password, PASSWORD_BCRYPT)
    ]);

    $mailSent = self::sendWelcomeCredentialsMail(
      (string)$input['email'],
      (string)$input['nom'],
      (string)$password,
      $genre
    );
    $mailError = $mailSent ? null : Mailer::lastError();
    Response::json([
      'id' => $id,
      'generated_password' => $password,
      'mail_sent' => $mailSent,
      'mail_error' => $mailError
    ], 201);
  }

  public static function update($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['nom', 'email', 'role', 'statut']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (!Validator::email($input['email'])) {
      Response::json(['errors' => ['email' => 'Email invalide']], 422);
    }
    UserModel::update($id, $input);
    Response::json(['ok' => true]);
  }

  public static function delete($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];

    $user = UserModel::findById($id);
    if (!$user) Response::json(['error' => 'Utilisateur introuvable'], 404);

    $activeLoans = (int)(Database::fetchOne(
      "SELECT COUNT(*) AS total FROM emprunts WHERE user_id = ? AND statut IN ('en_attente','en_attente_livraison','en_livraison','actif','retard','prolonge')",
      [$id]
    )['total'] ?? 0);
    if ($activeLoans > 0) {
      Response::json(['error' => "Suppression impossible : utilisateur avec {$activeLoans} emprunt(s) en cours"], 409);
    }

    $activeReservations = (int)(Database::fetchOne(
      "SELECT COUNT(*) AS total FROM reservations WHERE user_id = ? AND statut IN ('active','notifiee','confirmee')",
      [$id]
    )['total'] ?? 0);
    if ($activeReservations > 0) {
      Response::json(['error' => "Suppression impossible : utilisateur avec {$activeReservations} reservation(s) active(s)"], 409);
    }

    $pdo = Database::connection();
    try {
      $pdo->beginTransaction();

      $rows = Database::fetchAll(
        'SELECT id, livre_id, exemplaire_id, statut FROM emprunts WHERE user_id = ?',
        [$id]
      );
      foreach ($rows as $row) {
        $exemplaireId = (int)($row['exemplaire_id'] ?? 0);
        if ($exemplaireId <= 0) continue;
        $ex = ExemplaireModel::findById($exemplaireId);
        if (!$ex) continue;
        if (($ex['statut'] ?? '') === 'emprunte') {
          ExemplaireModel::updateStatut($exemplaireId, 'disponible', 'suppression_utilisateur');
          $livre = LivreModel::findById((int)$row['livre_id']);
          if ($livre) {
            LivreModel::updateStockDisponible((int)$livre['id'], (int)$livre['stock_disponible'] + 1);
          }
        }
      }

      Database::execute('DELETE FROM emprunts WHERE user_id = ?', [$id]);
      Database::execute('DELETE FROM reservations WHERE user_id = ?', [$id]);
      Database::execute('DELETE FROM notifications WHERE user_id = ?', [$id]);
      AuthTokenModel::revokeByUserId($id);
      AuthRefreshTokenModel::revokeByUserId($id);
      UserModel::delete($id);

      $pdo->commit();
      Response::json(['ok' => true]);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      Response::json(['error' => 'Erreur suppression utilisateur'], 500);
    }
  }
}
