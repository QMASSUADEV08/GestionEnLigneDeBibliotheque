<?php
class AdminController {
  public static function reset(): void {
    AuthMiddleware::requireAdmin();
    $admins = Database::fetchAll(
      "SELECT id FROM users WHERE role IN ('Admin', 'Administrateur')"
    );
    $adminIds = array_map(fn($r) => (int)$r['id'], $admins);

    Database::execute('SET FOREIGN_KEY_CHECKS=0');
    Database::execute('TRUNCATE TABLE password_resets');
    Database::execute('TRUNCATE TABLE auth_refresh_tokens');
    Database::execute('TRUNCATE TABLE auth_tokens');
    Database::execute('TRUNCATE TABLE inventaire_lignes');
    Database::execute('TRUNCATE TABLE reservations');
    Database::execute('TRUNCATE TABLE emprunts');
    Database::execute('TRUNCATE TABLE notifications');
    Database::execute('TRUNCATE TABLE exemplaire_historiques');
    Database::execute('TRUNCATE TABLE exemplaires');
    Database::execute('TRUNCATE TABLE inventaires');
    Database::execute('TRUNCATE TABLE livres');
    Database::execute('TRUNCATE TABLE categories');
    if (!empty($adminIds)) {
      $placeholders = implode(',', array_fill(0, count($adminIds), '?'));
      Database::execute("DELETE FROM users WHERE id NOT IN ($placeholders)", $adminIds);
    } else {
      Database::execute('TRUNCATE TABLE users');
    }
    Database::execute('TRUNCATE TABLE settings');
    Database::execute('SET FOREIGN_KEY_CHECKS=1');
    Response::json([
      'ok' => true,
      'admins_kept' => count($adminIds)
    ]);
  }

  public static function seedPendingEmprunts(): void {
    AuthMiddleware::requireAdmin();
    $seedEnabled = in_array(
      strtolower((string)(getenv('BN_ENABLE_DEMO_SEED') ?: 'false')),
      ['1', 'true', 'yes', 'on'],
      true
    );
    if (!$seedEnabled) {
      Response::json([
        'ok' => false,
        'error' => 'Route desactivee en production (BN_ENABLE_DEMO_SEED=false).'
      ], 403);
    }

    $items = self::loadDemoPendingEmprunts();
    if (!$items) {
      Response::json([
        'ok' => false,
        'error' => 'Aucune donnee de demo trouvee. Fichier attendu: storage/demo_pending_emprunts.json'
      ], 404);
    }

    $created = 0;
    $skipped = 0;
    foreach ($items as $item) {
      if (EmpruntModel::findByCode((string)$item['code_retrait'])) {
        $skipped += 1;
        continue;
      }
      $userId = self::ensureUser((string)$item['nom'], (string)$item['email']);
      $livreId = self::ensureLivre((string)$item['livre_titre'], (string)$item['livre_auteur'], (string)$item['categorie']);
      EmpruntModel::create([
        'user_id' => $userId,
        'livre_id' => $livreId,
        'exemplaire_id' => null,
        'code_retrait' => (string)$item['code_retrait'],
        'mode_retrait' => (string)$item['mode_retrait'],
        'adresse_livraison' => $item['adresse_livraison'] ?? null,
        'telephone_livraison' => $item['telephone_livraison'] ?? null,
        'fenetre_livraison' => $item['fenetre_livraison'] ?? null,
        'date_demande' => date('Y-m-d H:i:s'),
        'date_validation' => null,
        'date_emprunt' => null,
        'retour_prevu' => null,
        'statut' => ((string)$item['mode_retrait']) === 'livraison' ? 'en_attente_livraison' : 'en_attente',
        'retard_jours' => 0
      ]);
      $created += 1;
    }
    Response::json(['ok' => true, 'created' => $created, 'skipped' => $skipped, 'total' => count($items)]);
  }

  public static function testMail(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $to = trim((string)($input['to'] ?? ''));
    if ($to === '') {
      Response::json(['errors' => ['to' => 'Adresse email destinataire requise']], 422);
    }
    if (!Validator::email($to)) {
      Response::json(['errors' => ['to' => 'Adresse email invalide']], 422);
    }

    $subject = trim((string)($input['subject'] ?? 'Test email - Bibliotheque Numerique'));
    if ($subject === '') $subject = 'Test email - Bibliotheque Numerique';
    $message = trim((string)($input['message'] ?? 'Ceci est un test d\'envoi email SMTP depuis Bibliotheque Numerique.'));
    if ($message === '') {
      $message = 'Ceci est un test d\'envoi email SMTP depuis Bibliotheque Numerique.';
    }
    $message .= "\n\nDate: " . date('Y-m-d H:i:s');

    $sent = Mailer::send($to, $subject, $message);
    $mailError = $sent ? null : Mailer::lastError();
    Response::json([
      'ok' => $sent,
      'to' => $to,
      'subject' => $subject,
      'mail_sent' => $sent,
      'mail_error' => $mailError,
      'error' => $mailError
    ], $sent ? 200 : 502);
  }

  private static function ensureUser(string $nom, string $email): int {
    $user = UserModel::findByEmail($email);
    if ($user) return (int)$user['id'];
    return UserModel::create([
      'nom' => $nom,
      'email' => $email,
      'role' => 'Lecteur',
      'statut' => 'Actif',
      'telephone' => null,
      'photo' => null,
      'password_hash' => password_hash('User@123', PASSWORD_BCRYPT)
    ]);
  }

  private static function ensureLivre(string $titre, string $auteur, string $categorieNom): int {
    $cat = CategorieModel::findByName($categorieNom);
    if (!$cat) {
      CategorieModel::create($categorieNom);
    }
    $livre = LivreModel::findByTitre($titre);
    if ($livre) {
      $livreId = (int)$livre['id'];
      $totalEx = ExemplaireModel::countAllByLivreId($livreId);
      if ($totalEx <= 0) {
        ExemplaireModel::createManyForLivre($livreId, 3);
        Database::execute('UPDATE livres SET stock_total = ?, stock_disponible = ? WHERE id = ?', [3, 3, $livreId]);
      } else {
        $dispo = ExemplaireModel::countDisponibleByLivreId($livreId);
        if ($dispo <= 0) {
          ExemplaireModel::createAdditionalForLivre($livreId, 1);
          $dispo = 1;
        }
        Database::execute(
          'UPDATE livres SET stock_total = ?, stock_disponible = ? WHERE id = ?',
          [max((int)$livre['stock_total'], $totalEx), max((int)$livre['stock_disponible'], $dispo), $livreId]
        );
      }
      return $livreId;
    }

    $livreId = LivreModel::create([
      'titre' => $titre,
      'auteur' => $auteur,
      'categorie' => $categorieNom,
      'isbn' => null,
      'description' => null,
      'couverture' => null,
      'stock_total' => 3,
      'stock_disponible' => 3,
      'date_ajout' => date('Y-m-d')
    ]);
    ExemplaireModel::createManyForLivre($livreId, 3);
    return $livreId;
  }

  private static function loadDemoPendingEmprunts(): array {
    $path = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'demo_pending_emprunts.json';
    if (!is_file($path)) return [];
    $raw = file_get_contents($path);
    if ($raw === false || trim($raw) === '') return [];
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) return [];
    return array_values(array_filter($decoded, function ($item) {
      return is_array($item)
        && !empty($item['nom'])
        && !empty($item['email'])
        && !empty($item['livre_titre'])
        && !empty($item['livre_auteur'])
        && !empty($item['categorie'])
        && !empty($item['mode_retrait'])
        && !empty($item['code_retrait']);
    }));
  }
}
