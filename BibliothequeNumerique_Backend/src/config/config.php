<?php
return [
  'db' => [
    'host' => '127.0.0.1',
    'port' => 3306,
    'name' => 'bibliothequenumeriquebd',
    'user' => 'root',
    'pass' => '',
    'charset' => 'utf8mb4'
  ],
  'auth' => [
    'jwt_secret' => 'CHANGE_ME_SECRET',
    'token_ttl_minutes' => 30,
    'refresh_ttl_days' => 7,
    'reset_ttl_minutes' => 30
  ],
  'mail' => [
    'enabled' => false,
    'debug_return_token' => true,
    'from_email' => 'no-reply@bibliotheque.local',
    'from_name' => 'Bibliothèque Numérique',
    'smtp' => [
      'host' => '',
      'port' => 587,
      'user' => '',
      'pass' => '',
      'secure' => 'tls'
    ]
  ]
];
