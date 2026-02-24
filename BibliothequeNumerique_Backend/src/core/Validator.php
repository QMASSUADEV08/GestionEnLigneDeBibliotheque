<?php
class Validator {
  public static function required(array $data, array $fields): array {
    $errors = [];
    foreach ($fields as $f) {
      if (!isset($data[$f]) || trim((string)$data[$f]) === '') {
        $errors[$f] = 'Champ obligatoire';
      }
    }
    return $errors;
  }

  public static function email(string $value): bool {
    return filter_var($value, FILTER_VALIDATE_EMAIL) !== false;
  }
}
