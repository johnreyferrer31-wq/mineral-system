<?php
require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/response.php';

function base64UrlEncode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string
{
    $remainder = strlen($data) % 4;
    if ($remainder > 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/')) ?: '';
}

function generateJwt(array $user): string
{
    $secret = env('JWT_SECRET', 'aquapure_dev_secret_change_me');
    $header = base64UrlEncode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $now = time();
    $payload = base64UrlEncode(json_encode([
        'sub' => (int)$user['id'],
        'role' => $user['role'],
        'email' => $user['email'],
        'iat' => $now,
        'exp' => $now + (60 * 60 * 24 * 7), // 7 days
    ]));

    $signature = base64UrlEncode(hash_hmac('sha256', "{$header}.{$payload}", $secret, true));
    return "{$header}.{$payload}.{$signature}";
}

function verifyJwt(string $token): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }

    [$header, $payload, $signature] = $parts;
    $secret = env('JWT_SECRET', 'aquapure_dev_secret_change_me');
    $expected = base64UrlEncode(hash_hmac('sha256', "{$header}.{$payload}", $secret, true));

    if (!hash_equals($expected, $signature)) {
        return null;
    }

    $decoded = json_decode(base64UrlDecode($payload), true);
    if (!is_array($decoded) || ($decoded['exp'] ?? 0) < time()) {
        return null;
    }

    return $decoded;
}

function getBearerToken(): ?string
{
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($authHeader === '' && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }
    if (preg_match('/Bearer\s+(.+)$/i', $authHeader, $matches)) {
        return trim($matches[1]);
    }
    return null;
}

function getCurrentUser(bool $required = true): ?array
{
    $token = getBearerToken();
    if (!$token) {
        if ($required) {
            jsonError('Authentication required.', 401);
        }
        return null;
    }

    $claims = verifyJwt($token);
    if (!$claims || empty($claims['sub'])) {
        if ($required) {
            jsonError('Invalid or expired session token.', 401);
        }
        return null;
    }

    $pdo = getDB();
    $stmt = $pdo->prepare('SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([(int)$claims['sub']]);
    $user = $stmt->fetch();

    if (!$user || !(int)$user['is_active']) {
        if ($required) {
            jsonError('Account is inactive or not found.', 401);
        }
        return null;
    }

    return $user;
}

function requireAuth(): array
{
    return getCurrentUser(true);
}

function requireAdmin(): array
{
    $user = requireAuth();
    if ($user['role'] !== 'admin') {
        jsonError('Administrator privileges required.', 403);
    }
    return $user;
}
