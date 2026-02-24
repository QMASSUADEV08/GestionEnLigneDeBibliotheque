<?php
class SettingsController {
  public static function show(): void {
    AuthMiddleware::requireAdmin();
    $data = SettingsModel::getAll();
    Response::json($data);
  }

  public static function update(): void {
    AuthMiddleware::requireAdmin();
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $systeme = $input['systeme'] ?? null;
    $notifications = $input['notifications'] ?? null;
    $mail = $input['mail'] ?? null;
    $apparence = $input['apparence'] ?? null;

    if (is_array($systeme)) SettingsModel::save('systeme', $systeme);
    if (is_array($notifications)) SettingsModel::save('notifications', $notifications);
    if (is_array($mail)) SettingsModel::save('mail', $mail);
    if (is_array($apparence)) SettingsModel::save('apparence', $apparence);

    Response::json(['ok' => true]);
  }
}
