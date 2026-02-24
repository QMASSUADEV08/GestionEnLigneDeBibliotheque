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
          'confirmationEmprunt' => false,
          'confirmationRetour' => false
        ],
        'email' => [
          'livreDisponibleApresReservation' => true,
          'rappelAvantRetour24h' => true,
          'alerteRetardEmprunt' => true,
          'confirmationEmprunt' => true,
          'confirmationRetour' => true
        ],
        'templates' => [
          'rappelAvantRetourJ3Sujet' => 'Rappel retour J-3',
          'rappelAvantRetourJ3Message' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu dans 3 jours ({retour_prevu}).',
          'rappelAvantRetourSujet' => 'Rappel retour',
          'rappelAvantRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu demain ({retour_prevu}).',
          'rappelJourRetourSujet' => 'Rappel retour aujourd\'hui',
          'rappelJourRetourMessage' => 'Bonjour {nom}, votre retour du livre "{titre}" est prevu aujourd\'hui ({retour_prevu}).',
          'rappelRetardJ1Sujet' => 'Penalite retard J+1',
          'rappelRetardJ1Message' => 'Bonjour {nom}, votre emprunt "{titre}" est en retard de {jours_retard} jour. Des penalites peuvent s\'appliquer. Retour prevu: {retour_prevu}.',
          'reservationRappelExpirationSujet' => 'Rappel reservation - expiration proche',
          'reservationRappelExpirationMessage' => 'Bonjour {nom}, votre reservation du livre "{titre}" expire le {expiration}.',
          'reservationExpireeSujet' => 'Reservation expiree',
          'reservationExpireeMessage' => 'Bonjour {nom}, votre reservation du livre "{titre}" a expire.'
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
        'langue' => 'FranÃ§ais',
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
