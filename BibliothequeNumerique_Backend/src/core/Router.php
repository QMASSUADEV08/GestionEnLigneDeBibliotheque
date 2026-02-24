<?php
class Router {
  private array $routes = [];

  public function get(string $path, callable $handler): void { $this->map('GET', $path, $handler); }
  public function post(string $path, callable $handler): void { $this->map('POST', $path, $handler); }
  public function put(string $path, callable $handler): void { $this->map('PUT', $path, $handler); }
  public function delete(string $path, callable $handler): void { $this->map('DELETE', $path, $handler); }

  private function map(string $method, string $path, callable $handler): void {
    $this->routes[] = [$method, $this->normalize($path), $handler];
  }

  public function dispatch(string $method, string $uri): void {
    $path = $this->normalize(parse_url($uri, PHP_URL_PATH) ?? '/');
    $path = $this->stripFrontController($path);

    foreach ($this->routes as [$m, $routePath, $handler]) {
      if ($m !== $method) continue;
      $params = $this->match($routePath, $path);
      if ($params !== null) {
        call_user_func($handler, $params);
        return;
      }
    }

    Response::json(['error' => 'Route not found'], 404);
  }

  private function match(string $routePath, string $path): ?array {
    $routeParts = explode('/', trim($routePath, '/'));
    $pathParts = explode('/', trim($path, '/'));
    if (count($routeParts) !== count($pathParts)) return null;

    $params = [];
    foreach ($routeParts as $i => $rp) {
      if (preg_match('/^\{(.+)\}$/', $rp, $m)) {
        $params[$m[1]] = $pathParts[$i];
      } elseif ($rp !== $pathParts[$i]) {
        return null;
      }
    }
    return $params;
  }

  private function normalize(string $path): string {
    if ($path === '') return '/';
    return '/' . trim($path, '/');
  }

  private function stripFrontController(string $path): string {
    $marker = '/public/index.php';
    $pos = strpos($path, $marker);
    if ($pos === false) return $path;
    $after = substr($path, $pos + strlen($marker));
    if ($after === '') return '/';
    return $this->normalize($after);
  }
}
