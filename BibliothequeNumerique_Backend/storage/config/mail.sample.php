<?php
// Exemple de configuration SMTP. Copiez ce fichier vers mail.php et remplissez les valeurs.
return [
  'driver' => 'smtp',
  'host' => 'smtp.gmail.com',
  'port' => 587,
  'encryption' => 'tls',
  'username' => 'votre-email@gmail.com',
  'password' => 'mot-de-passe-app',
  'from' => 'votre-email@gmail.com',
  'from_name' => 'Bibliothèque Numérique',
  // Si SMTP échoue, basculer sur mail()
  'fallback_mail_function' => true
];
