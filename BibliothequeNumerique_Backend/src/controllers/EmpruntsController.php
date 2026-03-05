<?php
class EmpruntsController {
  private const ALLOWED_STATUSES = [
    'en_attente',
    'en_attente_livraison',
    'en_livraison',
    'actif',
    'demande_prolongation',
    'retard',
    'prolonge',
    'retourne',
    'annule'
  ];

  private static function canTransitionStatus(string $from, string $to): bool {
    $map = [
      'en_attente' => ['annule'],
      'en_attente_livraison' => ['en_livraison', 'annule'],
      'en_livraison' => ['actif', 'retard', 'prolonge', 'annule'],
      'actif' => ['demande_prolongation', 'retard', 'prolonge', 'retourne'],
      'demande_prolongation' => ['actif', 'prolonge', 'retard', 'retourne'],
      'retard' => ['demande_prolongation', 'prolonge', 'retourne'],
      'prolonge' => ['demande_prolongation', 'retard', 'retourne'],
      'retourne' => [],
      'annule' => []
    ];
    return in_array($to, $map[$from] ?? [], true);
  }

  private static function getLoanDurationDays(?array $livre, array $settings): int {
    $dureeLivre = (int)(($livre ?? [])['duree_emprunt_jours'] ?? 0);
    if ($dureeLivre > 0) return $dureeLivre;
    $dureeDefault = (int)($settings['systeme']['emprunts']['dureeJours'] ?? 14);
    return $dureeDefault > 0 ? $dureeDefault : 14;
  }

  private static function buildSortieSheetPdf(array $emprunt, array $livre, array $user, string $dateEmprunt, string $retourPrevu): string {
    $pdf = new SimplePdf();
    $w = $pdf->pageWidth();
    $h = $pdf->pageHeight();
    $blue = [22, 42, 96];
    $dark = [44, 50, 70];
    $grayBorder = [220, 224, 232];
    $danger = [152, 41, 53];

    $titreLivre = trim((string)($livre['titre'] ?? '-'));
    if (strlen($titreLivre) > 58) $titreLivre = substr($titreLivre, 0, 55) . '...';
    $codeRetrait = (string)($emprunt['code_retrait'] ?? '-');
    $lecteurNom = trim((string)($user['nom'] ?? ''));
    if ($lecteurNom === '') $lecteurNom = 'Lecteur';
    $logoUiyaPath = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'logo-uiya.jpeg';
    $logoBiblioPath = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'logo-bibliotheque.jpeg';

    // Lines + logos zone
    $pdf->setStrokeColor($blue[0], $blue[1], $blue[2]);
    $pdf->setLineWidth(3.0);
    $pdf->line(18, 20, $w - 18, 20);
    $pdf->line(18, 200, $w - 18, 200);
    $pdf->setStrokeColor(210, 214, 223);
    $pdf->setLineWidth(0.9);
    $pdf->line($w / 2, 86, $w / 2, 168);

    $leftLogoOk = $pdf->imageJpeg($logoUiyaPath, 76, 90, 150, 78);
    $rightLogoOk = $pdf->imageJpeg($logoBiblioPath, $w - 230, 90, 150, 78);
    if (!$leftLogoOk) {
      $pdf->setFillColor($blue[0], $blue[1], $blue[2]);
      $pdf->text(82, 116, "UIYA", 36, true);
      $pdf->text(82, 142, "UNIVERSITE INTERNATIONALE", 10, true);
      $pdf->text(82, 157, "DE YAMOUSSOUKRO", 10, true);
    }
    if (!$rightLogoOk) {
      $pdf->setFillColor($blue[0], $blue[1], $blue[2]);
      $pdf->text($w - 214, 118, "BIBLIOTHEQUE", 18, true);
      $pdf->text($w - 214, 141, "UNIVERSITAIRE", 18, true);
    }

    // Heading
    $pdf->setFillColor($blue[0], $blue[1], $blue[2]);
    $pdf->text(132, 250, "RECU OFFICIEL D'EMPRUNT", 20, true);
    $pdf->setFillColor($dark[0], $dark[1], $dark[2]);
    $pdf->text(238, 281, "Code :", 14, false);
    $pdf->setFillColor(191, 46, 62);
    $pdf->text(286, 281, $codeRetrait, 15, true);

    // Data table
    $tableX = 70;
    $tableY = 306;
    $leftW = 128;
    $rightW = $w - $tableX - 70 - $leftW;
    $rowH = 39;
    $rows = [
      ['Livre', $titreLivre],
      ["Date d'emprunt", self::formatDateLongFr($dateEmprunt)],
      ['Date limite de retour', self::formatDateLongFr($retourPrevu)],
      ['Reference', $codeRetrait]
    ];
    $pdf->setStrokeColor($grayBorder[0], $grayBorder[1], $grayBorder[2]);
    $pdf->setLineWidth(0.8);
    for ($i = 0; $i < count($rows); $i++) {
      $ry = $tableY + ($i * $rowH);
      $pdf->setFillColor($blue[0], $blue[1], $blue[2]);
      $pdf->rect($tableX, $ry, $leftW, $rowH, 'F');
      $pdf->setFillColor(255, 255, 255);
      $pdf->text($tableX + 14, $ry + 25, $rows[$i][0], 11, true);

      $pdf->setFillColor(250, 251, 253);
      $pdf->rect($tableX + $leftW, $ry, $rightW, $rowH, 'F');
      $pdf->rect($tableX + $leftW, $ry, $rightW, $rowH, 'S');
      $pdf->setFillColor($dark[0], $dark[1], $dark[2]);
      $pdf->text($tableX + $leftW + 14, $ry + 25, $rows[$i][1], 12, false);
    }

    // Letter body
    $bodyY = $tableY + (count($rows) * $rowH) + 42;
    $pdf->setFillColor($dark[0], $dark[1], $dark[2]);
    $pdf->text(34, $bodyY, "Madame, Monsieur " . $lecteurNom . ",", 14, true);
    $pdf->text(34, $bodyY + 34, "Nous vous confirmons l'enregistrement de votre emprunt au sein de", 12, false);
    $pdf->text(34, $bodyY + 53, "la Bibliotheque Universitaire de l'Universite Internationale de Yamoussoukro.", 12, false);
    $pdf->text(34, $bodyY + 88, "L'ouvrage \"" . $titreLivre . "\" vous a ete attribue en date du", 12, false);
    $pdf->text(34, $bodyY + 107, self::formatDateLongFr($dateEmprunt) . ".", 12, true);
    $pdf->text(34, $bodyY + 142, "Nous vous prions de bien vouloir proceder a son retour au plus tard le", 12, false);
    $pdf->text(34, $bodyY + 161, self::formatDateLongFr($retourPrevu) . ".", 12, true);
    $pdf->text(34, $bodyY + 196, "Nous vous souhaitons une excellente lecture et pleine reussite dans vos travaux", 12, false);
    $pdf->text(34, $bodyY + 215, "academiques.", 12, false);

    // Reminder
    $alertY = $bodyY + 242;
    $pdf->setFillColor(254, 245, 246);
    $pdf->rect(34, $alertY, $w - 68, 45, 'F');
    $pdf->setStrokeColor(238, 201, 207);
    $pdf->setLineWidth(0.9);
    $pdf->rect(34, $alertY, $w - 68, 45, 'S');
    $pdf->setFillColor($danger[0], $danger[1], $danger[2]);
    $pdf->text(48, $alertY + 28, "Rappels automatiques : J-3, J-1, le jour J, puis J+1 (penalite).", 11, true);

    // Signature
    $sigY = $alertY + 74;
    $pdf->setFillColor(70, 76, 95);
    $pdf->text(220, $sigY, "Signature du Bibliothecaire:", 12, false);
    $pdf->line(220, $sigY + 30, 415, $sigY + 30);

    // Footer
    $pdf->setFillColor(104, 109, 126);
    $pdf->text(76, $h - 48, "Document genere automatiquement - Merci de ne pas repondre a ce message.", 10, false);
    $pdf->setStrokeColor($blue[0], $blue[1], $blue[2]);
    $pdf->setLineWidth(3.0);
    $pdf->line(18, $h - 24, $w - 18, $h - 24);

    return $pdf->output();
  }

  private static function formatDateLongFr(string $isoDate): string {
    $ts = strtotime($isoDate);
    if ($ts === false) return $isoDate;
    $months = [
      1 => 'Janvier', 2 => 'Fevrier', 3 => 'Mars', 4 => 'Avril', 5 => 'Mai', 6 => 'Juin',
      7 => 'Juillet', 8 => 'Aout', 9 => 'Septembre', 10 => 'Octobre', 11 => 'Novembre', 12 => 'Decembre'
    ];
    $d = (int)date('j', $ts);
    $m = (int)date('n', $ts);
    $y = (int)date('Y', $ts);
    return $d . ' ' . ($months[$m] ?? '') . ' ' . $y;
  }

  private static function computeRetardDays(?string $retourPrevu, ?string $referenceDate = null): int {
    $retour = trim((string)($retourPrevu ?? ''));
    if ($retour === '') return 0;
    $tsRetour = strtotime($retour);
    if ($tsRetour === false) return 0;
    $ref = trim((string)($referenceDate ?? ''));
    $tsReference = $ref !== '' ? strtotime($ref) : false;
    if ($tsReference === false) $tsReference = strtotime(date('Y-m-d'));
    $diff = (int)floor(($tsReference - $tsRetour) / 86400);
    return max(0, $diff);
  }

  private static function sendRetardReminder(array $emprunt, ?string $dateRelance = null): void {
    $userId = (int)($emprunt['user_id'] ?? 0);
    if ($userId <= 0) return;
    $livre = LivreModel::findById((int)($emprunt['livre_id'] ?? 0));
    $user = UserModel::findById($userId);
    $retourPrevu = (string)($emprunt['retour_prevu'] ?? date('Y-m-d'));
    $joursRetard = self::computeRetardDays($retourPrevu, $dateRelance);
    Database::execute('UPDATE emprunts SET retard_jours = ? WHERE id = ?', [$joursRetard, (int)$emprunt['id']]);

    $tplRetard = NotificationModel::compose('rappelRetardJ1Sujet', 'rappelRetardJ1Message', [
      'nom' => (string)(($user ?? [])['nom'] ?? 'Lecteur'),
      'titre' => (string)(($livre ?? [])['titre'] ?? 'cet ouvrage'),
      'jours_retard' => (string)$joursRetard,
      'retour_prevu' => self::formatDateLongFr($retourPrevu)
    ]);
    $created = NotificationModel::notifyUser($userId, 'rappel_retard_j1', $tplRetard['subject'], $tplRetard['message']);
    if (!($created['site'] ?? null)) {
      NotificationModel::create($userId, 'rappel_retard_j1', $tplRetard['subject'], $tplRetard['message'], 'site', 'envoye');
    }
  }

  private static function notifyWithSiteFallback(int $userId, string $type, string $subject, string $message): void {
    $created = NotificationModel::notifyUser($userId, $type, $subject, $message);
    if (!($created['site'] ?? null)) {
      NotificationModel::create($userId, $type, $subject, $message, 'site', 'envoye');
    }
  }

  public static function index(): void {
    AuthMiddleware::requireAdmin();
    $list = EmpruntModel::listAll();
    Response::json($list);
  }

  public static function create(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];

    $userId = $input['user_id'] ?? null;
    if (!$userId && !empty($input['email'])) {
      $u = UserModel::findByEmail($input['email']);
      $userId = $u['id'] ?? null;
    }

    $livreId = $input['livre_id'] ?? null;
    if (!$livreId && !empty($input['livre'])) {
      $livre = LivreModel::findByTitre($input['livre']);
      $livreId = $livre['id'] ?? null;
    }

    $input['user_id'] = $userId;
    $input['livre_id'] = $livreId;

    $modeRetrait = $input['mode_retrait'] ?? 'sur_place';
    $statut = $input['statut'] ?? 'en_attente';
    if ($modeRetrait === 'livraison' && $statut === 'en_attente') {
      $statut = 'en_attente_livraison';
    }
    $input['mode_retrait'] = $modeRetrait;
    $input['statut'] = $statut;

    $errors = Validator::required($input, ['user_id', 'livre_id', 'statut']);
    if ($errors) Response::json(['errors' => $errors], 422);
    if (!UserModel::findById((int)$userId)) Response::json(['error' => 'Utilisateur introuvable'], 404);
    $livre = LivreModel::findById((int)$livreId);
    if (!$livre) Response::json(['error' => 'Livre introuvable'], 404);
    if (in_array($statut, ['en_attente', 'en_attente_livraison'], true)) {
      $stockDisponible = (int)($livre['stock_disponible'] ?? 0);
      $disponiblesExemplaires = ExemplaireModel::countDisponibleByLivreId((int)$livreId);
      if ($stockDisponible > $disponiblesExemplaires) {
        ExemplaireModel::createAdditionalForLivre((int)$livreId, $stockDisponible - $disponiblesExemplaires);
        $disponiblesExemplaires = ExemplaireModel::countDisponibleByLivreId((int)$livreId);
      }
      $stockEffectif = max($stockDisponible, $disponiblesExemplaires);
      if ($stockEffectif <= 0) {
        Response::json(['error' => "Livre en rupture de stock. Veuillez faire une reservation."], 409);
      }
    }

    if ($modeRetrait === 'livraison') {
      $livraisonErrors = Validator::required($input, ['adresse_livraison', 'telephone_livraison']);
      if ($livraisonErrors) Response::json(['errors' => $livraisonErrors], 422);
    }

    $needsExemplaire = in_array($statut, ['actif', 'prolonge', 'retard'], true);
    if ($needsExemplaire) {
      $exemplaire = ExemplaireModel::getAvailableByLivreId((int)$livreId);
      if (!$exemplaire) Response::json(['error' => 'Aucun exemplaire disponible'], 409);
      $input['exemplaire_id'] = (int)$exemplaire['id'];
      if (empty($input['date_emprunt']) || empty($input['retour_prevu'])) {
        Response::json(['error' => 'Dates d emprunt manquantes'], 422);
      }
    } else {
      $input['exemplaire_id'] = null;
      $input['date_emprunt'] = $input['date_emprunt'] ?? null;
      $input['retour_prevu'] = $input['retour_prevu'] ?? null;
    }

    $settings = SettingsModel::getAll();
    $maxEmprunts = (int)($settings['systeme']['emprunts']['maxEmpruntsParUtilisateur'] ?? 0);
    if ($maxEmprunts > 0) {
      $actifs = EmpruntModel::countActiveByUserId((int)$userId);
      if ($actifs >= $maxEmprunts) Response::json(['error' => 'Limite d emprunts atteinte'], 409);
    }
    $bloquerSiRetard = (bool)($settings['systeme']['emprunts']['bloquerSiRetard'] ?? false);
    if ($bloquerSiRetard) {
      $retards = EmpruntModel::countRetardByUserId((int)$userId);
      if ($retards > 0) Response::json(['error' => 'Utilisateur en retard : emprunt bloque'], 409);
    }

    $input['code_retrait'] = $input['code_retrait'] ?? ('EMP-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3))));
    $input['date_demande'] = date('Y-m-d H:i:s');

    $pdo = Database::connection();
    try {
      $pdo->beginTransaction();
      $id = EmpruntModel::create($input);
      if ($needsExemplaire) {
        ExemplaireModel::updateStatut((int)$input['exemplaire_id'], 'emprunte', 'emprunt');
        LivreModel::updateStockDisponible((int)$livreId, (int)$livre['stock_disponible'] - 1);
      }
      $tpl = NotificationModel::compose('empruntDemandeSujet', 'empruntDemandeMessage', [
        'code_retrait' => $input['code_retrait'],
        'titre' => (string)($livre['titre'] ?? '')
      ]);
      $message = $tpl['message'] !== '' ? $tpl['message'] : ("Votre demande d'emprunt est enregistree. Code de retrait : " . $input['code_retrait'] . ".");
      if ($modeRetrait === 'livraison') $message .= " Mode de retrait : livraison.";
      NotificationModel::notifyUser((int)$userId, 'emprunt_demande', $tpl['subject'] !== '' ? $tpl['subject'] : 'Demande d emprunt', $message);
      $pdo->commit();
      Response::json(['id' => $id, 'code_retrait' => $input['code_retrait']], 201);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      Response::json(['error' => 'Erreur creation emprunt'], 500);
    }
  }

  public static function validateCode(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $code = trim((string)($input['code'] ?? ''));
    if ($code === '') Response::json(['error' => 'Code requis'], 422);

    $emprunt = EmpruntModel::findByCode($code);
    if (!$emprunt) Response::json(['error' => 'Emprunt introuvable'], 404);
    if (!in_array($emprunt['statut'], ['en_attente', 'en_attente_livraison'], true)) {
      Response::json(['error' => 'Emprunt deja traite'], 409);
    }

    $livre = LivreModel::findById((int)$emprunt['livre_id']);
    if (!$livre) Response::json(['error' => 'Livre introuvable'], 404);
    $exemplaire = ExemplaireModel::getAvailableByLivreId((int)$emprunt['livre_id']);
    if (!$exemplaire) Response::json(['error' => 'Aucun exemplaire disponible pour ce livre'], 409);

    $settings = SettingsModel::getAll();
    $duree = self::getLoanDurationDays($livre, $settings);
    $dateEmprunt = date('Y-m-d');
    $retourPrevu = date('Y-m-d', strtotime('+' . $duree . ' day'));

    $pdo = Database::connection();
    $mailSent = false;
    $mailError = null;
    try {
      $pdo->beginTransaction();
      Database::execute('UPDATE emprunts SET exemplaire_id = ? WHERE id = ?', [(int)$exemplaire['id'], (int)$emprunt['id']]);
      EmpruntModel::updateValidation((int)$emprunt['id'], $dateEmprunt, $retourPrevu);
      ExemplaireModel::updateStatut((int)$exemplaire['id'], 'emprunte', 'validation');
      LivreModel::updateStockDisponible((int)$livre['id'], (int)$livre['stock_disponible'] - 1);
      $tplValide = NotificationModel::compose('empruntValideSujet', 'empruntValideMessage', [
        'code_retrait' => (string)($emprunt['code_retrait'] ?? ''),
        'retour_prevu' => self::formatDateLongFr($retourPrevu),
        'date_emprunt' => self::formatDateLongFr($dateEmprunt),
        'titre' => (string)($livre['titre'] ?? '')
      ]);
      self::notifyWithSiteFallback((int)$emprunt['user_id'], 'emprunt_valide', $tplValide['subject'], $tplValide['message']);

      $user = UserModel::findById((int)$emprunt['user_id']);
      if ($user && !empty($user['email'])) {
        $sujet = 'Fiche de sortie - Emprunt valide';
        $message = "Votre emprunt est valide.\n\nCode: " . ($emprunt['code_retrait'] ?? '-') .
          "\nLivre: " . ($livre['titre'] ?? '-') .
          "\nDate d'emprunt: " . $dateEmprunt .
          "\nRetour prevu: " . $retourPrevu;
        $fichePdf = self::buildSortieSheetPdf($emprunt, $livre, $user, $dateEmprunt, $retourPrevu);
        $nomFichier = 'fiche_sortie_' . preg_replace('/[^A-Za-z0-9_-]/', '_', (string)($emprunt['code_retrait'] ?? ('EMP_' . $emprunt['id']))) . '.pdf';
        $mailSent = Mailer::send((string)$user['email'], $sujet, $message, [[
          'filename' => $nomFichier,
          'content' => $fichePdf,
          'mime' => 'application/pdf'
        ]]);
        if (!$mailSent) $mailError = Mailer::lastError();
      } else {
        $mailError = 'Email utilisateur introuvable';
      }

      $pdo->commit();
      Response::json([
        'ok' => true,
        'id' => (int)$emprunt['id'],
        'code_retrait' => $emprunt['code_retrait'] ?? null,
        'mail_sent' => $mailSent,
        'mail_error' => $mailError
      ]);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      Response::json(['error' => 'Erreur validation emprunt'], 500);
    }
  }

  public static function previewSortiePdf(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $empruntId = (int)($input['emprunt_id'] ?? 0);
    if ($empruntId <= 0) {
      Response::json(['error' => 'emprunt_id requis'], 422);
    }

    $emprunt = EmpruntModel::findById($empruntId);
    if (!$emprunt) Response::json(['error' => 'Emprunt introuvable'], 404);

    $livre = LivreModel::findById((int)$emprunt['livre_id']);
    if (!$livre) Response::json(['error' => 'Livre introuvable'], 404);
    $user = UserModel::findById((int)$emprunt['user_id']);
    if (!$user) Response::json(['error' => 'Utilisateur introuvable'], 404);

    $settings = SettingsModel::getAll();
    $duree = self::getLoanDurationDays($livre, $settings);
    $dateEmprunt = (string)($emprunt['date_emprunt'] ?? date('Y-m-d'));
    $retourPrevu = (string)($emprunt['retour_prevu'] ?? date('Y-m-d', strtotime($dateEmprunt . ' +' . $duree . ' day')));

    $pdf = self::buildSortieSheetPdf($emprunt, $livre, $user, $dateEmprunt, $retourPrevu);
    $file = 'fiche_sortie_' . preg_replace('/[^A-Za-z0-9_-]/', '_', (string)($emprunt['code_retrait'] ?? ('EMP_' . $empruntId))) . '.pdf';

    header('Content-Type: application/pdf');
    header('Content-Disposition: inline; filename="' . $file . '"');
    echo $pdf;
    exit;
  }

  public static function updateStatus($params): void {
    AuthMiddleware::requireAdmin();
    $id = (int)$params['id'];
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $errors = Validator::required($input, ['statut']);
    if ($errors) Response::json(['errors' => $errors], 422);

    $emprunt = EmpruntModel::findById($id);
    if (!$emprunt) Response::json(['error' => 'Emprunt introuvable'], 404);

    $ancien = (string)$emprunt['statut'];
    $nouveau = trim((string)$input['statut']);
    if (!in_array($nouveau, self::ALLOWED_STATUSES, true)) {
      Response::json(['error' => 'Statut invalide'], 422);
    }
    $forceNotify = (bool)($input['force_notify'] ?? false);
    $dateRelanceRaw = trim((string)($input['date_relance'] ?? ''));
    if ($dateRelanceRaw !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateRelanceRaw)) {
      Response::json(['errors' => ['date_relance' => 'Format invalide (YYYY-MM-DD attendu)']], 422);
    }
    $dateRelance = $dateRelanceRaw !== '' ? $dateRelanceRaw : date('Y-m-d');
    if ($ancien === $nouveau) {
      if ($nouveau === 'retard' && $forceNotify) {
        self::sendRetardReminder($emprunt, $dateRelance);
        Response::json(['ok' => true, 'relance_sent' => true]);
      }
      Response::json(['ok' => true]);
    }
    if (!self::canTransitionStatus($ancien, $nouveau)) {
      Response::json(['error' => 'Transition de statut non autorisee'], 409);
    }

    $assignedExemplaireId = (int)($emprunt['exemplaire_id'] ?? 0);
    $assignedNow = false;

    $pdo = Database::connection();
    try {
      $pdo->beginTransaction();
      EmpruntModel::updateStatus($id, $nouveau);

      if (in_array($nouveau, ['actif', 'prolonge', 'retard'], true) && $assignedExemplaireId <= 0) {
        $ex = ExemplaireModel::getAvailableByLivreId((int)$emprunt['livre_id']);
        if (!$ex) Response::json(['error' => 'Aucun exemplaire disponible'], 409);
        $assignedExemplaireId = (int)$ex['id'];
        Database::execute('UPDATE emprunts SET exemplaire_id = ? WHERE id = ?', [$assignedExemplaireId, $id]);
        ExemplaireModel::updateStatut($assignedExemplaireId, 'emprunte', 'activation');

        $livre = LivreModel::findById((int)$emprunt['livre_id']);
        if ($livre) LivreModel::updateStockDisponible((int)$livre['id'], (int)$livre['stock_disponible'] - 1);

        $settings = SettingsModel::getAll();
        $duree = self::getLoanDurationDays($livre, $settings);
        $dateEmprunt = date('Y-m-d');
        $retourPrevu = date('Y-m-d', strtotime('+' . $duree . ' day'));
        Database::execute(
          'UPDATE emprunts SET date_validation = ?, date_emprunt = COALESCE(date_emprunt, ?), retour_prevu = COALESCE(retour_prevu, ?) WHERE id = ?',
          [date('Y-m-d H:i:s'), $dateEmprunt, $retourPrevu, $id]
        );
        $assignedNow = true;
      }

      if ($ancien !== 'retourne' && $nouveau === 'retourne') {
        $currentExemplaireId = $assignedExemplaireId > 0 ? $assignedExemplaireId : (int)($emprunt['exemplaire_id'] ?? 0);
        if ($currentExemplaireId > 0) {
          $livre = LivreModel::findById((int)$emprunt['livre_id']);
          if ($livre) LivreModel::updateStockDisponible((int)$livre['id'], (int)$livre['stock_disponible'] + 1);
          ExemplaireModel::updateStatut($currentExemplaireId, 'disponible', 'retour');
        }

        $res = ReservationModel::findFirstActiveByLivreId((int)$emprunt['livre_id']);
        if ($res) {
          $settings = SettingsModel::getAll();
          $delai = (int)($settings['systeme']['reservations']['delaiRetraitHeures'] ?? 48);
          $expiration = date('Y-m-d', strtotime('+' . $delai . ' hour'));
          ReservationModel::markNotified((int)$res['id'], $expiration);
          $codeDemande = 'RES-' . str_pad((string)$res['id'], 6, '0', STR_PAD_LEFT);
          $tplDispo = NotificationModel::compose('reservationDisponibleSujet', 'reservationDisponibleMessage', ['code_demande' => $codeDemande]);
          NotificationModel::notifyUser((int)$res['user_id'], 'reservation_disponible', $tplDispo['subject'], $tplDispo['message']);
        }
        $tplRetour = NotificationModel::compose('retourConfirmeSujet', 'retourConfirmeMessage');
        NotificationModel::notifyUser((int)$emprunt['user_id'], 'retour_confirme', $tplRetour['subject'], $tplRetour['message']);
      }

      if ($ancien === 'demande_prolongation' && in_array($nouveau, ['prolonge', 'actif', 'retard'], true)) {
        $livreNotif = LivreModel::findById((int)$emprunt['livre_id']);
        $titreLivre = (string)(($livreNotif ?? [])['titre'] ?? 'cet ouvrage');
        $retourActuel = (string)($emprunt['retour_prevu'] ?? date('Y-m-d'));
        $retourNotifie = $retourActuel;

        if ($nouveau === 'prolonge') {
          EmpruntModel::setProlongationRefusee($id, false);
          $settingsPro = SettingsModel::getAll();
          $dureeProlong = max(1, (int)($settingsPro['systeme']['emprunts']['dureeProlongationJours'] ?? 7));
          $tsRetour = strtotime($retourActuel);
          $tsToday = strtotime(date('Y-m-d'));
          if ($tsRetour === false || $tsRetour < $tsToday) $tsRetour = $tsToday;
          $retourNotifie = date('Y-m-d', strtotime('+' . $dureeProlong . ' day', $tsRetour));
          Database::execute('UPDATE emprunts SET retour_prevu = ? WHERE id = ?', [$retourNotifie, $id]);

          $tplProOk = NotificationModel::compose('prolongationAccepteeSujet', 'prolongationAccepteeMessage', [
            'titre' => $titreLivre,
            'retour_prevu' => self::formatDateLongFr($retourNotifie)
          ]);
          self::notifyWithSiteFallback((int)$emprunt['user_id'], 'prolongation_acceptee', $tplProOk['subject'], $tplProOk['message']);
        } else {
          EmpruntModel::setProlongationRefusee($id, true);
          $tplProNo = NotificationModel::compose('prolongationRefuseeSujet', 'prolongationRefuseeMessage', [
            'titre' => $titreLivre,
            'retour_prevu' => self::formatDateLongFr($retourNotifie)
          ]);
          self::notifyWithSiteFallback((int)$emprunt['user_id'], 'prolongation_refusee', $tplProNo['subject'], $tplProNo['message']);
        }
      }

      if ($nouveau === 'retard' && $ancien !== 'retard') {
        self::sendRetardReminder($emprunt, $dateRelance);
      }

      $shouldNotifyValidation = in_array($nouveau, ['actif', 'prolonge'], true)
        && in_array($ancien, ['en_attente', 'en_attente_livraison', 'en_livraison'], true);
      if ($shouldNotifyValidation) {
        $livreNotif = LivreModel::findById((int)$emprunt['livre_id']);
        $current = EmpruntModel::findById($id);
        $dateEmpNotif = (string)(($current ?? [])['date_emprunt'] ?? date('Y-m-d'));
        $retourNotif = (string)(($current ?? [])['retour_prevu'] ?? date('Y-m-d', strtotime('+14 day')));
        $tplValide2 = NotificationModel::compose('empruntValideSujet', 'empruntValideMessage', [
          'code_retrait' => (string)($emprunt['code_retrait'] ?? ''),
          'retour_prevu' => self::formatDateLongFr($retourNotif),
          'date_emprunt' => self::formatDateLongFr($dateEmpNotif),
          'titre' => (string)(($livreNotif ?? [])['titre'] ?? '')
        ]);
        self::notifyWithSiteFallback((int)$emprunt['user_id'], 'emprunt_valide', $tplValide2['subject'], $tplValide2['message']);
      }

      $pdo->commit();
      Response::json(['ok' => true]);
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) $pdo->rollBack();
      Response::json(['error' => 'Erreur mise a jour statut'], 500);
    }
  }
}
