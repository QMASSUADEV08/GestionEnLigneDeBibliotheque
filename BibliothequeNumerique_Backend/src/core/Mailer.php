<?php
class Mailer {
  private static string $lastError = '';

  public static function send(string $to, string $subject, string $message, array $attachments = []): bool {
    self::$lastError = '';
    $attachments = self::normalizeAttachments($attachments);
    $cfg = self::loadConfig();
    if (array_key_exists('enabled', $cfg) && !$cfg['enabled']) {
      self::$lastError = 'Envoi email desactive';
      return false;
    }
    if (is_array($cfg) && ($cfg['driver'] ?? '') === 'smtp') {
      $ok = self::sendWithSmtp($to, $subject, $message, $cfg, $attachments);
      if ($ok) return true;
      if (!empty($cfg['fallback_mail_function'])) {
        return self::sendWithMailFunction($to, $subject, $message, $cfg, $attachments);
      }
      return false;
    }
    return self::sendWithMailFunction($to, $subject, $message, $cfg, $attachments);
  }

  public static function lastError(): string {
    return self::$lastError;
  }

  private static function loadConfig(): array {
    $cfg = [];
    try {
      if (class_exists('SettingsModel')) {
        $all = SettingsModel::getAll();
        if (is_array($all['mail'] ?? null)) {
          $cfg = $all['mail'];
        }
      }
    } catch (Throwable $e) {
      // ignore and continue with file-based fallback
    }

    if (!is_array($cfg) || $cfg === []) {
      $configFile = __DIR__ . '/../../storage/config/mail.php';
      if (file_exists($configFile)) {
        $fromFile = include $configFile;
        if (is_array($fromFile)) {
          $cfg = $fromFile;
        }
      }
    }

    if (!is_array($cfg) || $cfg === []) {
      $mainConfigFile = __DIR__ . '/../config/config.php';
      if (file_exists($mainConfigFile)) {
        $main = include $mainConfigFile;
        if (is_array($main['mail'] ?? null)) {
          $m = $main['mail'];
          $smtp = is_array($m['smtp'] ?? null) ? $m['smtp'] : [];
          $cfg = [
            'enabled' => (bool)($m['enabled'] ?? false),
            'driver' => 'smtp',
            'from' => (string)($m['from_email'] ?? 'no-reply@bibliotheque.local'),
            'from_name' => (string)($m['from_name'] ?? 'Bibliotheque Numerique'),
            'fallback_mail_function' => false,
            'host' => (string)($smtp['host'] ?? ''),
            'port' => (int)($smtp['port'] ?? 587),
            'encryption' => (string)($smtp['secure'] ?? 'tls'),
            'username' => (string)($smtp['user'] ?? ''),
            'password' => (string)($smtp['pass'] ?? '')
          ];
        }
      }
    }

    return self::normalizeConfig($cfg);
  }

  private static function normalizeConfig(array $cfg): array {
    if (!array_key_exists('username', $cfg) && array_key_exists('user', $cfg)) {
      $cfg['username'] = $cfg['user'];
    }
    if (!array_key_exists('password', $cfg) && array_key_exists('pass', $cfg)) {
      $cfg['password'] = $cfg['pass'];
    }
    if (!array_key_exists('encryption', $cfg) && array_key_exists('secure', $cfg)) {
      $cfg['encryption'] = $cfg['secure'];
    }
    if (!array_key_exists('from', $cfg) && array_key_exists('from_email', $cfg)) {
      $cfg['from'] = $cfg['from_email'];
    }
    if (!array_key_exists('enabled', $cfg)) {
      $cfg['enabled'] = true;
    }
    if (!array_key_exists('driver', $cfg)) {
      $cfg['driver'] = 'smtp';
    }
    foreach (['from', 'from_name', 'host', 'username', 'password', 'driver', 'encryption'] as $k) {
      if (array_key_exists($k, $cfg) && is_string($cfg[$k])) {
        $cfg[$k] = trim($cfg[$k]);
      }
    }
    if (array_key_exists('port', $cfg)) {
      $cfg['port'] = (int)$cfg['port'];
    }
    if (array_key_exists('encryption', $cfg) && is_string($cfg['encryption'])) {
      $cfg['encryption'] = strtolower($cfg['encryption']);
    }
    return $cfg;
  }

  private static function sendWithMailFunction(string $to, string $subject, string $message, array $cfg = [], array $attachments = []): bool {
    $from = $cfg['from'] ?? 'no-reply@bibliotheque.local';
    $fromName = $cfg['from_name'] ?? 'Bibliotheque';
    $headers = "MIME-Version: 1.0\r\n";
    $headers .= "From: " . $fromName . " <" . $from . ">\r\n";
    $body = $message;
    if (count($attachments) === 0) {
      $headers .= "Content-type:text/plain;charset=UTF-8\r\n";
      $headers .= "Content-Transfer-Encoding: 8bit\r\n";
    } else {
      $boundary = 'bn_' . bin2hex(random_bytes(8));
      $headers .= 'Content-Type: multipart/mixed; boundary="' . $boundary . '"' . "\r\n";
      $body = self::buildMimeBody($message, $attachments, $boundary);
    }
    $ok = @mail($to, $subject, $body, $headers);
    if (!$ok) {
      self::$lastError = 'mail() failed';
      self::log("MAIL_FAIL to=$to subject=$subject");
    }
    return (bool)$ok;
  }

  private static function sendWithSmtp(string $to, string $subject, string $message, array $cfg, array $attachments = []): bool {
    $nativeError = '';
    if (!class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
      $autoload = __DIR__ . '/../../vendor/autoload.php';
      if (file_exists($autoload)) require_once $autoload;
    }
    if (!class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
      $okNative = self::sendWithNativeSmtp($to, $subject, $message, $cfg, $attachments);
      if ($okNative) return true;
      $nativeError = self::$lastError;
    }
    if (!class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
      self::$lastError = $nativeError !== '' ? $nativeError : 'PHPMailer not installed';
      self::log('SMTP_FAIL phpmailer_missing');
      return false;
    }

    try {
      $mail = new PHPMailer\PHPMailer\PHPMailer(true);
      $mail->isSMTP();
      $mail->Host = $cfg['host'] ?? 'smtp.gmail.com';
      $mail->SMTPAuth = true;
      $mail->Username = $cfg['username'] ?? '';
      $mail->Password = $cfg['password'] ?? '';
      $mail->SMTPSecure = $cfg['encryption'] ?? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
      $mail->Port = $cfg['port'] ?? 587;
      $from = $cfg['from'] ?? $cfg['username'] ?? 'no-reply@bibliotheque.local';
      $fromName = $cfg['from_name'] ?? 'Bibliotheque';
      $mail->setFrom($from, $fromName);
      $mail->addAddress($to);
      $mail->Subject = $subject;
      $mail->Body = $message;
      $mail->CharSet = 'UTF-8';
      foreach ($attachments as $a) {
        $mail->addStringAttachment($a['content'], $a['filename'], 'base64', $a['mime']);
      }
      $mail->send();
      return true;
    } catch (Throwable $e) {
      self::$lastError = $e->getMessage();
      self::log('SMTP_FAIL ' . self::$lastError);
      return false;
    }
  }

  private static function sendWithNativeSmtp(string $to, string $subject, string $message, array $cfg, array $attachments = []): bool {
    $host = $cfg['host'] ?? 'smtp.gmail.com';
    $port = (int)($cfg['port'] ?? 587);
    $username = (string)($cfg['username'] ?? '');
    $password = (string)($cfg['password'] ?? '');
    $from = (string)($cfg['from'] ?? $username);
    $fromName = (string)($cfg['from_name'] ?? 'Bibliotheque');
    $secure = strtolower((string)($cfg['encryption'] ?? 'tls'));

    if ($host === '' || $port <= 0 || $username === '' || $password === '' || $from === '') {
      self::$lastError = 'SMTP config incomplete';
      self::log('SMTP_NATIVE_FAIL config_incomplete');
      return false;
    }

    $context = stream_context_create([
      'ssl' => [
        'verify_peer' => false,
        'verify_peer_name' => false,
        'allow_self_signed' => true
      ]
    ]);
    $remote = ($secure === 'ssl' ? 'ssl://' : '') . $host . ':' . $port;
    $fp = @stream_socket_client($remote, $errno, $errstr, 20, STREAM_CLIENT_CONNECT, $context);
    if (!$fp) {
      self::$lastError = "SMTP connect failed: {$errstr} ({$errno})";
      self::log('SMTP_NATIVE_FAIL connect ' . self::$lastError);
      return false;
    }

    try {
      stream_set_timeout($fp, 20);
      self::smtpExpect($fp, 220);
      self::smtpCmd($fp, 'EHLO localhost', 250);

      if ($secure === 'tls') {
        self::smtpCmd($fp, 'STARTTLS', 220);
        // Certains environnements PHP/XAMPP n'acceptent pas la meme methode TLS.
        // On tente plusieurs methodes avant d'abandonner l'envoi SMTP.
        $cryptoMethods = [];
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) $cryptoMethods[] = STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT')) $cryptoMethods[] = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_1_CLIENT')) $cryptoMethods[] = STREAM_CRYPTO_METHOD_TLSv1_1_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLSv1_0_CLIENT')) $cryptoMethods[] = STREAM_CRYPTO_METHOD_TLSv1_0_CLIENT;
        if (defined('STREAM_CRYPTO_METHOD_TLS_CLIENT')) $cryptoMethods[] = STREAM_CRYPTO_METHOD_TLS_CLIENT;

        $crypto = false;
        foreach ($cryptoMethods as $method) {
          $crypto = @stream_socket_enable_crypto($fp, true, $method);
          if ($crypto === true) break;
        }
        if ($crypto !== true) throw new RuntimeException('STARTTLS failed');
        self::smtpCmd($fp, 'EHLO localhost', 250);
      }

      self::smtpCmd($fp, 'AUTH LOGIN', 334);
      self::smtpCmd($fp, base64_encode($username), 334);
      self::smtpCmd($fp, base64_encode($password), 235);

      self::smtpCmd($fp, 'MAIL FROM:<' . $from . '>', 250);
      self::smtpCmd($fp, 'RCPT TO:<' . $to . '>', [250, 251]);
      self::smtpCmd($fp, 'DATA', 354);

      $headers = [];
      $headers[] = 'Date: ' . date(DATE_RFC2822);
      $headers[] = 'From: ' . self::encodeHeaderName($fromName) . ' <' . $from . '>';
      $headers[] = 'To: <' . $to . '>';
      $headers[] = 'Subject: ' . self::encodeHeaderName($subject);
      $headers[] = 'MIME-Version: 1.0';

      if (count($attachments) === 0) {
        $headers[] = 'Content-Type: text/plain; charset=UTF-8';
        $headers[] = 'Content-Transfer-Encoding: 8bit';
        $body = preg_replace("/\r\n|\r|\n/", "\r\n", $message);
      } else {
        $boundary = 'bn_' . bin2hex(random_bytes(8));
        $headers[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';
        $body = self::buildMimeBody($message, $attachments, $boundary);
      }

      $body = preg_replace('/^\./m', '..', $body);
      $data = implode("\r\n", $headers) . "\r\n\r\n" . $body . "\r\n.\r\n";
      fwrite($fp, $data);
      self::smtpExpect($fp, 250);
      self::smtpCmd($fp, 'QUIT', 221);
      fclose($fp);
      return true;
    } catch (Throwable $e) {
      self::$lastError = $e->getMessage();
      self::log('SMTP_NATIVE_FAIL ' . self::$lastError);
      @fwrite($fp, "QUIT\r\n");
      @fclose($fp);
      return false;
    }
  }

  private static function smtpCmd($fp, string $cmd, $expected): void {
    fwrite($fp, $cmd . "\r\n");
    self::smtpExpect($fp, $expected);
  }

  private static function smtpExpect($fp, $expected): void {
    $line = self::smtpRead($fp);
    if ($line === '') {
      throw new RuntimeException('SMTP empty response');
    }
    $code = (int)substr($line, 0, 3);
    if (is_array($expected)) {
      if (!in_array($code, $expected, true)) {
        throw new RuntimeException('SMTP unexpected response: ' . trim($line));
      }
      return;
    }
    if ($code !== (int)$expected) {
      throw new RuntimeException('SMTP unexpected response: ' . trim($line));
    }
  }

  private static function smtpRead($fp): string {
    $data = '';
    while (($line = fgets($fp, 515)) !== false) {
      $data .= $line;
      if (strlen($line) < 4) break;
      if ($line[3] === ' ') break;
    }
    return $data;
  }

  private static function encodeHeaderName(string $value): string {
    if ($value === '') return '';
    if (preg_match('/^[\x20-\x7E]+$/', $value)) return $value;
    return '=?UTF-8?B?' . base64_encode($value) . '?=';
  }

  private static function normalizeAttachments(array $attachments): array {
    $out = [];
    foreach ($attachments as $a) {
      if (!is_array($a)) continue;
      $filename = trim((string)($a['filename'] ?? ''));
      $content = (string)($a['content'] ?? '');
      if ($filename === '' || $content === '') continue;
      $mime = trim((string)($a['mime'] ?? 'application/octet-stream'));
      $out[] = [
        'filename' => $filename,
        'content' => $content,
        'mime' => $mime !== '' ? $mime : 'application/octet-stream'
      ];
    }
    return $out;
  }

  private static function buildMimeBody(string $message, array $attachments, string $boundary): string {
    $body = '';
    $body .= '--' . $boundary . "\r\n";
    $body .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
    $body .= preg_replace("/\r\n|\r|\n/", "\r\n", $message) . "\r\n";

    foreach ($attachments as $a) {
      $safeName = str_replace('"', '', $a['filename']);
      $body .= '--' . $boundary . "\r\n";
      $body .= 'Content-Type: ' . $a['mime'] . '; name="' . $safeName . '"' . "\r\n";
      $body .= "Content-Transfer-Encoding: base64\r\n";
      $body .= 'Content-Disposition: attachment; filename="' . $safeName . '"' . "\r\n\r\n";
      $body .= chunk_split(base64_encode($a['content'])) . "\r\n";
    }

    $body .= '--' . $boundary . "--\r\n";
    return $body;
  }

  private static function log(string $line): void {
    $dir = __DIR__ . '/../../storage/logs';
    if (!is_dir($dir)) mkdir($dir, 0777, true);
    $file = $dir . '/mail.log';
    file_put_contents($file, '[' . date('Y-m-d H:i:s') . '] ' . $line . PHP_EOL, FILE_APPEND);
  }
}
