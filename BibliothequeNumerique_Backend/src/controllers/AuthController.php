<?php
class AuthController {
  public static function login(): void {
    self::handleLogin(true);
  }

  public static function loginUser(): void {
    self::handleLogin(false);
  }

  private static function handleLogin(bool $adminOnly): void {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['email','password']);
    if ($errors) Response::json(['errors' => $errors], 422);

    $user = UserModel::findByEmail($input['email']);
    $isValidPassword = false;
    if ($user) {
      $stored = (string)($user['password_hash'] ?? '');
      $algo = password_get_info($stored)['algo'] ?? null;
      if ($algo) {
        $isValidPassword = password_verify($input['password'], $stored);
        if ($isValidPassword && password_needs_rehash($stored, PASSWORD_BCRYPT)) {
          Database::execute('UPDATE users SET password_hash = ? WHERE id = ?', [
            password_hash($input['password'], PASSWORD_BCRYPT),
            (int)$user['id']
          ]);
        }
      } else {
        // Compatibilite legacy: certains anciens comptes etaient stockes en clair.
        $isValidPassword = hash_equals($stored, (string)$input['password']);
        if ($isValidPassword) {
          Database::execute('UPDATE users SET password_hash = ? WHERE id = ?', [
            password_hash($input['password'], PASSWORD_BCRYPT),
            (int)$user['id']
          ]);
        }
      }
    }
    if (!$user || !$isValidPassword) {
      Response::json(['error' => 'Identifiants invalides'], 401);
    }
    if (($user['statut'] ?? '') !== 'Actif') {
      Response::json(['error' => 'Compte inactif'], 403);
    }
    $role = strtolower(trim((string)($user['role'] ?? '')));
    if ($adminOnly) {
      if (!in_array($role, ['admin', 'administrateur'], true)) {
        Response::json(['error' => 'Acces administrateur requis'], 403);
      }
    } else {
      if (in_array($role, ['admin', 'administrateur'], true)) {
        Response::json(['error' => 'Ce compte administrateur doit se connecter sur la partie admin'], 403);
      }
    }
    $token = AuthMiddleware::generateToken((int)$user['id']);
    $refresh = self::generateRefreshToken((int)$user['id']);
    Response::json([
      'token' => $token,
      'refresh_token' => $refresh,
      'user' => UserModel::sanitize($user)
    ]);
  }

  public static function register(): void {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['nom','email','password']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $nom = trim((string)($input['nom'] ?? ''));
    if ($nom === '') {
      Response::json(['errors' => ['nom' => 'Nom invalide']], 422);
    }
    if (preg_match('/\d/', $nom) === 1) {
      Response::json(['errors' => ['nom' => 'Le nom ne doit pas contenir de chiffres']], 422);
    }
    if (!Validator::email($input['email'])) {
      Response::json(['errors' => ['email' => 'Email invalide']], 422);
    }
    if (strlen($input['password']) < 6) {
      Response::json(['errors' => ['password' => 'Mot de passe trop court (min 6)']], 422);
    }
    if (UserModel::findByEmail($input['email'])) {
      Response::json(['errors' => ['email' => 'Email déjà utilisé']], 409);
    }

    $id = UserModel::create([
      'nom' => $nom,
      'genre' => $input['genre'] ?? null,
      'email' => $input['email'],
      'role' => $input['role'] ?? 'Lecteur',
      'statut' => $input['statut'] ?? 'Actif',
      'photo' => $input['photo'] ?? null,
      'password_hash' => password_hash($input['password'], PASSWORD_BCRYPT)
    ]);

    $token = AuthMiddleware::generateToken($id);
    $refresh = self::generateRefreshToken($id);
    $user = UserModel::findById($id);
    Response::json([
      'token' => $token,
      'refresh_token' => $refresh,
      'user_id' => $id,
      'user' => $user ? UserModel::sanitize($user) : null
    ], 201);
  }

  public static function me(): void {
    AuthMiddleware::requireAuth();
    $userId = AuthMiddleware::getUserId();
    $user = $userId ? UserModel::findById($userId) : null;
    if (!$user) Response::json(['error' => 'Utilisateur introuvable'], 404);
    Response::json(['user' => UserModel::sanitize($user)]);
  }

  public static function logout(): void {
    $headers = getallheaders();
    $auth = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    if (preg_match('/Bearer\s+(.*)$/', $auth, $m)) {
      AuthTokenModel::revoke($m[1]);
    }
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    if (!empty($input['refresh_token'])) {
      AuthRefreshTokenModel::revoke($input['refresh_token']);
    }
    Response::json(['ok' => true]);
  }

  public static function refresh(): void {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['refresh_token']);
    if ($errors) Response::json(['errors' => $errors], 422);
    $row = AuthRefreshTokenModel::findValid($input['refresh_token']);
    if (!$row) Response::json(['error' => 'Refresh token invalide'], 401);
    AuthRefreshTokenModel::revoke($input['refresh_token']);
    $newRefresh = self::generateRefreshToken((int)$row['user_id']);
    $access = AuthMiddleware::generateToken((int)$row['user_id']);
    Response::json(['token' => $access, 'refresh_token' => $newRefresh]);
  }

  public static function requestPasswordReset(): void {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['email']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (!Validator::email($input['email'])) {
      Response::json(['errors' => ['email' => 'Email invalide']], 422);
    }
    $user = UserModel::findByEmail($input['email']);
    if (!$user) {
      Response::json(['ok' => true]);
    }
    $config = require __DIR__ . '/../config/config.php';
    $ttl = (int)$config['auth']['reset_ttl_minutes'];
    $token = bin2hex(random_bytes(24));
    PasswordResetModel::create((int)$user['id'], $token, time() + ($ttl * 60));
    $mail = $config['mail'] ?? [];
    if (!empty($mail['enabled'])) {
      self::sendResetEmail($user['email'], $token, $mail);
      Response::json(['ok' => true]);
    }
    if (!empty($mail['debug_return_token'])) {
      Response::json(['ok' => true, 'debug_token' => $token]);
    }
    Response::json(['ok' => true]);
  }

  public static function resetPassword(): void {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['token','password']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (strlen($input['password']) < 6) {
      Response::json(['errors' => ['password' => 'Mot de passe trop court (min 6)']], 422);
    }
    $row = PasswordResetModel::findValid($input['token']);
    if (!$row) Response::json(['error' => 'Lien invalide ou expiré'], 400);
    PasswordResetModel::markUsed((int)$row['id']);
    Database::execute('UPDATE users SET password_hash = ? WHERE id = ?', [
      password_hash($input['password'], PASSWORD_BCRYPT),
      (int)$row['user_id']
    ]);
    AuthTokenModel::revokeByUserId((int)$row['user_id']);
    AuthRefreshTokenModel::revokeByUserId((int)$row['user_id']);
    Response::json(['ok' => true]);
  }

  public static function updateProfile(): void {
    AuthMiddleware::requireAuth();
    $userId = AuthMiddleware::getUserId();
    if (!$userId) Response::json(['error' => 'Utilisateur introuvable'], 404);
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['nom','email']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (!Validator::email($input['email'])) {
      Response::json(['errors' => ['email' => 'Email invalide']], 422);
    }
    $exist = UserModel::findByEmail($input['email']);
    if ($exist && (int)$exist['id'] !== (int)$userId) {
      Response::json(['errors' => ['email' => 'Email déjà utilisé']], 409);
    }
    UserModel::updateProfile((int)$userId, [
      'nom' => $input['nom'],
      'genre' => $input['genre'] ?? null,
      'email' => $input['email'],
      'telephone' => $input['telephone'] ?? null,
      'photo' => $input['photo'] ?? null
    ]);
    $user = UserModel::findById((int)$userId);
    Response::json(['user' => UserModel::sanitize($user)]);
  }

  public static function changePassword(): void {
    AuthMiddleware::requireAuth();
    $userId = AuthMiddleware::getUserId();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['ancien','nouveau']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (strlen($input['nouveau']) < 6) {
      Response::json(['errors' => ['nouveau' => 'Mot de passe trop court (min 6)']], 422);
    }
    $user = UserModel::findById((int)$userId);
    if (!$user || !password_verify($input['ancien'], $user['password_hash'])) {
      Response::json(['error' => 'Ancien mot de passe incorrect'], 401);
    }
    Database::execute('UPDATE users SET password_hash = ? WHERE id = ?', [
      password_hash($input['nouveau'], PASSWORD_BCRYPT),
      (int)$userId
    ]);
    AuthTokenModel::revokeByUserId((int)$userId);
    AuthRefreshTokenModel::revokeByUserId((int)$userId);
    Response::json(['ok' => true]);
  }

  private static function generateRefreshToken(int $userId): string {
    $config = require __DIR__ . '/../config/config.php';
    $ttlDays = (int)$config['auth']['refresh_ttl_days'];
    $expiresAt = time() + ($ttlDays * 86400);
    $token = bin2hex(random_bytes(48));
    AuthRefreshTokenModel::create($userId, $token, $expiresAt);
    return $token;
  }

  private static function sendResetEmail(string $toEmail, string $token, array $mail): void {
    $subject = 'Réinitialisation du mot de passe';
    $body = "Bonjour,\n\nVoici votre token de réinitialisation : {$token}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.";
    $headers = 'From: ' . ($mail['from_name'] ?? 'Bibliothèque') . ' <' . ($mail['from_email'] ?? 'no-reply@localhost') . ">\r\n";
    @mail($toEmail, $subject, $body, $headers);
  }
}

