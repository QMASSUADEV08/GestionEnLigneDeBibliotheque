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
    $items = [
      [
        'nom' => 'Jean Dupont',
        'email' => 'jean@email.com',
        'livre_titre' => 'Clean Code',
        'livre_auteur' => 'Robert C. Martin',
        'categorie' => 'Informatique',
        'mode_retrait' => 'sur_place',
        'code_retrait' => 'EMP-2026-AB12CD'
      ],
      [
        'nom' => 'Aminata Traoré',
        'email' => 'aminata@email.com',
        'livre_titre' => 'Atomic Habits',
        'livre_auteur' => 'James Clear',
        'categorie' => 'Développement personnel',
        'mode_retrait' => 'livraison',
        'adresse_livraison' => 'Cocody Angré, Rue 124',
        'telephone_livraison' => '+2250102030405',
        'fenetre_livraison' => '14h-18h',
        'code_retrait' => 'EMP-2026-EF34GH'
      ],
      [
        'nom' => 'Clara Mendes',
        'email' => 'clara@email.com',
        'livre_titre' => 'Sapiens',
        'livre_auteur' => 'Yuval Noah Harari',
        'categorie' => 'Histoire',
        'mode_retrait' => 'sur_place',
        'code_retrait' => 'EMP-2026-IJ56KL'
      ],
      [
        'nom' => "David N'goran",
        'email' => 'david@email.com',
        'livre_titre' => 'The Pragmatic Programmer',
        'livre_auteur' => 'Andrew Hunt',
        'categorie' => 'Informatique',
        'mode_retrait' => 'livraison',
        'adresse_livraison' => 'Marcory Zone 4, Bd VGE',
        'telephone_livraison' => '+2250708091011',
        'fenetre_livraison' => '09h-12h',
        'code_retrait' => 'EMP-2026-MN78PQ'
      ]
    ];

    $created = 0;
    $skipped = 0;
    foreach ($items as $item) {
      if (EmpruntModel::findByCode($item['code_retrait'])) {
        $skipped += 1;
        continue;
      }
      $userId = self::ensureUser($item['nom'], $item['email']);
      $livreId = self::ensureLivre($item['livre_titre'], $item['livre_auteur'], $item['categorie']);
      EmpruntModel::create([
        'user_id' => $userId,
        'livre_id' => $livreId,
        'exemplaire_id' => null,
        'code_retrait' => $item['code_retrait'],
        'mode_retrait' => $item['mode_retrait'],
        'adresse_livraison' => $item['adresse_livraison'] ?? null,
        'telephone_livraison' => $item['telephone_livraison'] ?? null,
        'fenetre_livraison' => $item['fenetre_livraison'] ?? null,
        'date_demande' => date('Y-m-d H:i:s'),
        'date_validation' => null,
        'date_emprunt' => null,
        'retour_prevu' => null,
        'statut' => $item['mode_retrait'] === 'livraison' ? 'en_attente_livraison' : 'en_attente',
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

}
