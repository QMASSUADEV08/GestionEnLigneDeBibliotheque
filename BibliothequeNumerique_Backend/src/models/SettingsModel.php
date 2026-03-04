<?php
class SettingsModel {
  private static function defaults(): array {
    return [
      'systeme' => [
        'emprunts' => [
          'dureeJours' => 14,
          'maxEmpruntsParUtilisateur' => 3,
          'prolongationAutorisee' => true,
          'maxProlongations' => 1,
          'dureeProlongationJours' => 7,
          'bloquerSiRetard' => true
        ],
        'reservations' => [
          'delaiRetraitHeures' => 48,
          'maxReservationsActivesParUtilisateur' => 2,
          'interdireDoubleReservationMemeLivre' => true
        ],
        'penalites' => [
          'activerPenalite' => false,
          'montantParJour' => 100,
          'seuilBlocageJoursRetard' => 7
        ]
      ],
      'notifications' => [
        'activer' => true,
        'site' => [
          'livreDisponibleApresReservation' => true,
          'rappelAvantRetour24h' => true,
          'alerteRetardEmprunt' => true,
          'confirmationEmprunt' => true,
          'confirmationRetour' => true
        ],
        'email' => [
          'livreDisponibleApresReservation' => true,
          'rappelAvantRetour24h' => true,
          'alerteRetardEmprunt' => true,
          'confirmationEmprunt' => true,
          'confirmationRetour' => true
        ],
        'templates' => [
          'empruntDemandeSujet' => 'Demande d emprunt enregistree',
          'empruntDemandeMessage' => 'Votre demande d emprunt est enregistree. Code de retrait: {code_retrait}.',
          'empruntAnnuleSujet' => 'Demande d emprunt annulee',
          'empruntAnnuleMessage' => 'Votre demande d emprunt a ete annulee. Code de retrait: {code_retrait}.',
          'empruntValideSujet' => 'Emprunt valide',
          'empruntValideMessage' => "Nous vous confirmons l'enregistrement de votre emprunt au sein de la Bibliotheque Universitaire de l'Universite Internationale de Yamoussoukro.\nL'ouvrage \"{titre}\" vous a ete attribue en date du {date_emprunt}.\nNous vous prions de bien vouloir proceder a son retour au plus tard le {retour_prevu}.\nNous vous souhaitons une excellente lecture et pleine reussite dans vos travaux academiques.\nCode de retrait: {code_retrait}.",
          'prolongationAccepteeSujet' => 'Prolongation acceptee',
          'prolongationAccepteeMessage' => 'Votre demande de prolongation a ete acceptee pour "{titre}". Nouvelle date limite: {retour_prevu}.',
          'prolongationRefuseeSujet' => 'Prolongation refusee',
          'prolongationRefuseeMessage' => 'Votre demande de prolongation a ete refusee pour "{titre}". Merci de respecter la date limite actuelle: {retour_prevu}.',
          'retourConfirmeSujet' => 'Retour confirme',
          'retourConfirmeMessage' => 'Le retour de votre emprunt a ete confirme.',
          'reservationCreeeSujet' => 'Reservation enregistree',
          'reservationCreeeMessage' => 'Votre reservation est enregistree.',
          'reservationDisponibleSujet' => 'Livre disponible',
          'reservationDisponibleMessage' => 'Votre reservation est disponible.',
          'reservationConfirmeeSujet' => 'Reservation confirmee',
          'reservationConfirmeeMessage' => 'Votre reservation est confirmee.',
          'reservationAnnuleeSujet' => 'Reservation annulee',
          'reservationAnnuleeMessage' => 'Votre reservation a ete annulee.',
          'reservationExpireeSujet' => 'Reservation expiree',
          'reservationExpireeMessage' => 'Votre reservation a expire.',
          'rappelAvantRetourJ3Sujet' => 'Rappel retour J-3',
          'rappelAvantRetourJ3Message' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu dans 3 jours ({retour_prevu}). Vous pouvez encore demander un prolongement avant la date limite.',
          'rappelAvantRetourSujet' => 'Rappel retour',
          'rappelAvantRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu demain ({retour_prevu}).',
          'rappelJourRetourSujet' => 'Rappel retour aujourd\'hui',
          'rappelJourRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu aujourd\'hui ({retour_prevu}).',
          'rappelRetardJ1Sujet' => 'Penalite retard J+1',
          'rappelRetardJ1Message' => 'Bonjour {nom}, votre emprunt "{titre}" est en retard de {jours_retard} jour. Des penalites peuvent s\'appliquer. Retour prevu: {retour_prevu}.',
          'reservationRappelExpirationSujet' => 'Rappel reservation - expiration proche',
          'reservationRappelExpirationMessage' => 'Bonjour {nom}, votre reservation du livre "{titre}" expire le {expiration}.'
        ]
      ],
      'mail' => [
        'enabled' => false,
        'driver' => 'smtp',
        'from' => 'no-reply@bibliotheque.local',
        'from_name' => 'Bibliotheque Numerique',
        'fallback_mail_function' => false,
        'host' => '',
        'port' => 587,
        'encryption' => 'tls',
        'username' => '',
        'password' => ''
      ],
      'apparence' => [
        'langue' => 'Français',
        'formatDate' => 'JJ/MM/AAAA',
        'lignesParPage' => 10,
        'theme' => 'Clair'
      ]
    ];
  }

  public static function getAll(): array {
    $rows = Database::fetchAll('SELECT `key`, `value` FROM settings');
    $out = self::defaults();
    foreach ($rows as $row) {
      $key = $row['key'];
      $val = json_decode($row['value'] ?? 'null', true);
      if ($val !== null) {
        if (is_array($val) && is_array($out[$key] ?? null)) {
          $out[$key] = array_replace_recursive($out[$key], $val);
        } else {
          $out[$key] = $val;
        }
      }
    }
    return $out;
  }

  public static function save(string $key, array $value): void {
    $json = json_encode($value, JSON_UNESCAPED_UNICODE);
    Database::execute(
      'INSERT INTO settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
      [$key, $json]
    );
  }
}
