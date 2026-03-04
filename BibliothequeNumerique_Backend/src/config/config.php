<?php
$env = static function (string $key, $default = null) {
  $value = getenv($key);
  if ($value === false || $value === '') return $default;
  return $value;
};

$envBool = static function (string $key, bool $default = false) use ($env): bool {
  $raw = $env($key, null);
  if ($raw === null) return $default;
  return in_array(strtolower((string)$raw), ['1', 'true', 'yes', 'on'], true);
};

$appEnv = strtolower((string)$env('BN_APP_ENV', 'development'));
$jwtSecret = (string)$env('BN_JWT_SECRET', 'CHANGE_ME_SECRET');
if ($appEnv === 'production' && ($jwtSecret === '' || $jwtSecret === 'CHANGE_ME_SECRET')) {
  throw new RuntimeException('BN_JWT_SECRET invalide pour la production.');
}

return [
  'app' => [
    'env' => $appEnv
  ],
  'db' => [
    'host' => $env('BN_DB_HOST', '127.0.0.1'),
    'port' => (int)$env('BN_DB_PORT', 3306),
    'name' => $env('BN_DB_NAME', 'bibliothequenumeriquebd'),
    'user' => $env('BN_DB_USER', 'root'),
    'pass' => $env('BN_DB_PASS', ''),
    'charset' => $env('BN_DB_CHARSET', 'utf8mb4')
  ],
  'auth' => [
    'jwt_secret' => $jwtSecret,
    'token_ttl_minutes' => (int)$env('BN_TOKEN_TTL_MINUTES', 30),
    'refresh_ttl_days' => (int)$env('BN_REFRESH_TTL_DAYS', 7),
    'reset_ttl_minutes' => (int)$env('BN_RESET_TTL_MINUTES', 30)
  ],
  'mail' => [
    'enabled' => $envBool('BN_MAIL_ENABLED', false),
    'debug_return_token' => $envBool('BN_MAIL_DEBUG_RETURN_TOKEN', false),
    'from_email' => $env('BN_MAIL_FROM_EMAIL', 'no-reply@bibliotheque.local'),
    'from_name' => $env('BN_MAIL_FROM_NAME', 'Bibliotheque Numerique'),
    'smtp' => [
      'host' => $env('BN_MAIL_HOST', ''),
      'port' => (int)$env('BN_MAIL_PORT', 587),
      'user' => $env('BN_MAIL_USER', ''),
      'pass' => $env('BN_MAIL_PASS', ''),
      'secure' => $env('BN_MAIL_SECURE', 'tls')
    ]
  ]
];
