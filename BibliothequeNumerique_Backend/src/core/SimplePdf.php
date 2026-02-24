<?php
class SimplePdf {
  private float $width;
  private float $height;
  private array $ops = [];
  private array $images = [];

  public function __construct(float $width = 595.28, float $height = 841.89) {
    $this->width = $width;
    $this->height = $height;
  }

  public function pageWidth(): float {
    return $this->width;
  }

  public function pageHeight(): float {
    return $this->height;
  }

  private function yFromTop(float $yTop): float {
    return $this->height - $yTop;
  }

  public function setFillColor(int $r, int $g, int $b): void {
    $this->ops[] = sprintf('%.3F %.3F %.3F rg', $r / 255, $g / 255, $b / 255);
  }

  public function setStrokeColor(int $r, int $g, int $b): void {
    $this->ops[] = sprintf('%.3F %.3F %.3F RG', $r / 255, $g / 255, $b / 255);
  }

  public function setLineWidth(float $w): void {
    $this->ops[] = sprintf('%.2F w', $w);
  }

  public function rect(float $x, float $yTop, float $w, float $h, string $style = 'S'): void {
    $y = $this->yFromTop($yTop) - $h;
    $styleOp = 'S';
    if ($style === 'F') $styleOp = 'f';
    if ($style === 'B') $styleOp = 'B';
    $this->ops[] = sprintf('%.2F %.2F %.2F %.2F re %s', $x, $y, $w, $h, $styleOp);
  }

  public function line(float $x1, float $y1Top, float $x2, float $y2Top): void {
    $y1 = $this->yFromTop($y1Top);
    $y2 = $this->yFromTop($y2Top);
    $this->ops[] = sprintf('%.2F %.2F m %.2F %.2F l S', $x1, $y1, $x2, $y2);
  }

  private static function escapeText(string $text): string {
    $text = str_replace(["\\", "(", ")"], ["\\\\", "\\(", "\\)"], $text);
    $latin = @iconv('UTF-8', 'ISO-8859-1//TRANSLIT', $text);
    return $latin !== false ? $latin : $text;
  }

  public function text(float $x, float $yTop, string $text, float $size = 12, bool $bold = false): void {
    $font = $bold ? 'F2' : 'F1';
    $y = $this->yFromTop($yTop);
    $escaped = self::escapeText($text);
    $this->ops[] = sprintf(
      'BT /%s %.2F Tf 1 0 0 1 %.2F %.2F Tm (%s) Tj ET',
      $font,
      $size,
      $x,
      $y,
      $escaped
    );
  }

  public function imageJpeg(string $path, float $x, float $yTop, float $w, float $h): bool {
    if (!is_file($path) || !is_readable($path)) return false;
    $info = @getimagesize($path);
    if (!$info || (($info[2] ?? null) !== IMAGETYPE_JPEG)) return false;
    $data = @file_get_contents($path);
    if ($data === false) return false;

    $alias = 'Im' . (count($this->images) + 1);
    $this->images[] = [
      'alias' => $alias,
      'width' => (int)$info[0],
      'height' => (int)$info[1],
      'data' => $data
    ];

    $y = $this->yFromTop($yTop) - $h;
    $this->ops[] = "q";
    $this->ops[] = sprintf('%.2F 0 0 %.2F %.2F %.2F cm', $w, $h, $x, $y);
    $this->ops[] = sprintf('/%s Do', $alias);
    $this->ops[] = "Q";
    return true;
  }

  public function output(): string {
    $content = implode("\n", $this->ops) . "\n";
    $objects = [];
    $objects[] = '<< /Type /Catalog /Pages 2 0 R >>';
    $objects[] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';

    $xObjectPart = '';
    if (count($this->images) > 0) {
      $xObjectPart = ' /XObject <<';
      foreach ($this->images as $idx => $img) {
        $objNum = 7 + $idx;
        $xObjectPart .= sprintf(' /%s %d 0 R', $img['alias'], $objNum);
      }
      $xObjectPart .= ' >>';
    }
    $objects[] = sprintf(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2F %.2F] /Resources << /Font << /F1 5 0 R /F2 6 0 R >>%s >> /Contents 4 0 R >>',
      $this->width,
      $this->height,
      $xObjectPart
    );
    $objects[] = sprintf("<< /Length %d >>\nstream\n%sendstream", strlen($content), $content);
    $objects[] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    $objects[] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
    foreach ($this->images as $img) {
      $objects[] = sprintf(
        "<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length %d >>\nstream\n",
        $img['width'],
        $img['height'],
        strlen($img['data'])
      ) . $img['data'] . "\nendstream";
    }

    $pdf = "%PDF-1.4\n";
    $offsets = [0];
    $count = count($objects);
    for ($i = 0; $i < $count; $i++) {
      $offsets[] = strlen($pdf);
      $pdf .= ($i + 1) . " 0 obj\n" . $objects[$i] . "\nendobj\n";
    }

    $xrefPos = strlen($pdf);
    $pdf .= "xref\n0 " . ($count + 1) . "\n";
    $pdf .= "0000000000 65535 f \n";
    for ($i = 1; $i <= $count; $i++) {
      $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
    }
    $pdf .= "trailer\n<< /Size " . ($count + 1) . " /Root 1 0 R >>\n";
    $pdf .= "startxref\n" . $xrefPos . "\n%%EOF";
    return $pdf;
  }
}
