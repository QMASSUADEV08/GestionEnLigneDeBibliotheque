<?php
class EmpruntModel {
  private static bool $prolongationColumnReady = false;

  private static function ensureProlongationColumn(): void {
    if (self::$prolongationColumnReady) return;
    $config = require __DIR__ . '/../config/config.php';
    $dbName = (string)($config['db']['name'] ?? '');
    if ($dbName === '') {
      self::$prolongationColumnReady = true;
      return;
    }
    $hasColumn = Database::fetchOne(
      "SELECT COUNT(*) AS total
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'emprunts' AND COLUMN_NAME = 'prolongation_refusee'",
      [$dbName]
    );
    if ((int)($hasColumn['total'] ?? 0) === 0) {
      Database::execute("ALTER TABLE emprunts ADD COLUMN prolongation_refusee TINYINT(1) NOT NULL DEFAULT 0 AFTER retard_jours");
    }
    self::$prolongationColumnReady = true;
  }

  public static function findById(int $id): ?array {
    self::ensureProlongationColumn();
    return Database::fetchOne('SELECT * FROM emprunts WHERE id = ? LIMIT 1', [$id]);
  }
  public static function listAll(): array {
    self::ensureProlongationColumn();
    $rows = Database::fetchAll(
      'SELECT e.id, e.date_demande, e.date_emprunt, e.retour_prevu, e.statut, e.retard_jours, e.prolongation_refusee, e.exemplaire_id,
              e.code_retrait, e.mode_retrait, e.adresse_livraison, e.telephone_livraison, e.fenetre_livraison,
              u.id AS user_id, u.nom AS user_nom, u.email AS user_email, u.photo AS user_photo,
              l.id AS livre_id, l.titre AS livre_titre, l.categorie AS livre_categorie, l.couverture AS livre_couverture,
              ex.code_interne AS exemplaire_code
       FROM emprunts e
       LEFT JOIN users u ON u.id = e.user_id
       LEFT JOIN livres l ON l.id = e.livre_id
       LEFT JOIN exemplaires ex ON ex.id = e.exemplaire_id
       ORDER BY e.id DESC'
    );

    $out = [];
    foreach ($rows as $e) {
      $u = $e['user_id'] ? [
        'id' => (int)$e['user_id'],
        'nom' => $e['user_nom'],
        'email' => $e['user_email'],
        'photo' => $e['user_photo'] ?? null
      ] : null;
      $l = $e['livre_id'] ? [
        'id' => (int)$e['livre_id'],
        'titre' => $e['livre_titre'],
        'categorie' => $e['livre_categorie'],
        'image' => $e['livre_couverture'] ?? null
      ] : null;
      $out[] = [
        'id' => $e['id'],
        'utilisateur' => $u,
        'livre' => $l,
        'exemplaireCode' => $e['exemplaire_code'],
        'codeRetrait' => $e['code_retrait'],
        'modeRetrait' => $e['mode_retrait'],
        'adresseLivraison' => $e['adresse_livraison'],
        'telephoneLivraison' => $e['telephone_livraison'],
        'fenetreLivraison' => $e['fenetre_livraison'],
        'dateDemande' => $e['date_demande'],
        'dateEmprunt' => $e['date_emprunt'],
        'retourPrevu' => $e['retour_prevu'],
        'statut' => $e['statut'],
        'retardJours' => (int)$e['retard_jours'],
        'prolongationRefusee' => (int)($e['prolongation_refusee'] ?? 0)
      ];
    }
    return $out;
  }

  public static function listByUserId(int $userId): array {
    self::ensureProlongationColumn();
    $rows = Database::fetchAll(
      'SELECT e.id, e.date_demande, e.date_emprunt, e.retour_prevu, e.statut, e.retard_jours, e.prolongation_refusee, e.exemplaire_id,
              e.code_retrait, e.mode_retrait, e.adresse_livraison, e.telephone_livraison, e.fenetre_livraison,
              u.id AS user_id, u.nom AS user_nom, u.email AS user_email, u.photo AS user_photo,
              l.id AS livre_id, l.titre AS livre_titre, l.categorie AS livre_categorie, l.couverture AS livre_couverture,
              ex.code_interne AS exemplaire_code
       FROM emprunts e
       LEFT JOIN users u ON u.id = e.user_id
       LEFT JOIN livres l ON l.id = e.livre_id
       LEFT JOIN exemplaires ex ON ex.id = e.exemplaire_id
       WHERE e.user_id = ?
       ORDER BY e.id DESC',
      [$userId]
    );

    $out = [];
    foreach ($rows as $e) {
      $u = $e['user_id'] ? [
        'id' => (int)$e['user_id'],
        'nom' => $e['user_nom'],
        'email' => $e['user_email'],
        'photo' => $e['user_photo'] ?? null
      ] : null;
      $l = $e['livre_id'] ? [
        'id' => (int)$e['livre_id'],
        'titre' => $e['livre_titre'],
        'categorie' => $e['livre_categorie'],
        'image' => $e['livre_couverture'] ?? null
      ] : null;
      $out[] = [
        'id' => $e['id'],
        'utilisateur' => $u,
        'livre' => $l,
        'exemplaireCode' => $e['exemplaire_code'],
        'codeRetrait' => $e['code_retrait'],
        'modeRetrait' => $e['mode_retrait'],
        'adresseLivraison' => $e['adresse_livraison'],
        'telephoneLivraison' => $e['telephone_livraison'],
        'fenetreLivraison' => $e['fenetre_livraison'],
        'dateDemande' => $e['date_demande'],
        'dateEmprunt' => $e['date_emprunt'],
        'retourPrevu' => $e['retour_prevu'],
        'statut' => $e['statut'],
        'retardJours' => (int)$e['retard_jours'],
        'prolongationRefusee' => (int)($e['prolongation_refusee'] ?? 0)
      ];
    }
    return $out;
  }

  public static function create(array $data): int {
    self::ensureProlongationColumn();
    Database::execute(
      'INSERT INTO emprunts (user_id, livre_id, exemplaire_id, code_retrait, mode_retrait, adresse_livraison,
        telephone_livraison, fenetre_livraison, date_demande, date_validation, date_emprunt, retour_prevu, statut, retard_jours, prolongation_refusee)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [
        (int)$data['user_id'],
        (int)$data['livre_id'],
        $data['exemplaire_id'] ?? null,
        $data['code_retrait'],
        $data['mode_retrait'] ?? 'sur_place',
        $data['adresse_livraison'] ?? null,
        $data['telephone_livraison'] ?? null,
        $data['fenetre_livraison'] ?? null,
        $data['date_demande'] ?? null,
        $data['date_validation'] ?? null,
        $data['date_emprunt'] ?? null,
        $data['retour_prevu'] ?? null,
        $data['statut'] ?? 'en_attente',
        (int)($data['retard_jours'] ?? 0),
        (int)($data['prolongation_refusee'] ?? 0)
      ]
    );
    return Database::lastInsertId();
  }

  public static function updateStatus(int $id, string $statut): void {
    self::ensureProlongationColumn();
    Database::execute('UPDATE emprunts SET statut = ? WHERE id = ?', [$statut, $id]);
  }

  public static function findByCode(string $code): ?array {
    self::ensureProlongationColumn();
    return Database::fetchOne('SELECT * FROM emprunts WHERE code_retrait = ? LIMIT 1', [$code]);
  }

  public static function updateValidation(int $id, string $dateEmprunt, string $retourPrevu): void {
    self::ensureProlongationColumn();
    Database::execute(
      'UPDATE emprunts SET statut = ?, date_validation = ?, date_emprunt = ?, retour_prevu = ? WHERE id = ?',
      ['actif', date('Y-m-d H:i:s'), $dateEmprunt, $retourPrevu, $id]
    );
  }

  public static function setProlongationRefusee(int $id, bool $value): void {
    self::ensureProlongationColumn();
    Database::execute('UPDATE emprunts SET prolongation_refusee = ? WHERE id = ?', [$value ? 1 : 0, $id]);
  }

  public static function countActiveByUserId(int $userId): int {
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM emprunts WHERE user_id = ? AND statut != ?',
      [$userId, 'retourne']
    );
    return (int)($row['total'] ?? 0);
  }

  public static function countRetardByUserId(int $userId): int {
    $row = Database::fetchOne(
      'SELECT COUNT(*) AS total FROM emprunts WHERE user_id = ? AND statut = ?',
      [$userId, 'retard']
    );
    return (int)($row['total'] ?? 0);
  }
}
