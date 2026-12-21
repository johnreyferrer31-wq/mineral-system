<?php

function sendCorsHeaders(): void
{
    $origin = env('FRONTEND_ORIGIN', 'http://localhost:5173');
    $requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if ($requestOrigin !== '' && ($requestOrigin === $origin || str_starts_with($requestOrigin, 'http://localhost:') || str_starts_with($requestOrigin, 'http://127.0.0.1:'))) {
        header("Access-Control-Allow-Origin: {$requestOrigin}");
    } else {
        header("Access-Control-Allow-Origin: {$origin}");
    }

    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    header('Access-Control-Allow-Credentials: true');
    header('Content-Type: application/json; charset=utf-8');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function jsonResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function jsonSuccess($data = null, string $message = 'OK', int $status = 200): void
{
    $response = [
        'success' => true,
        'message' => $message,
    ];
    if ($data !== null) {
        $response['data'] = $data;
    }
    jsonResponse($response, $status);
}

function jsonError(string $message, int $status = 400, array $errors = []): void
{
    $response = [
        'success' => false,
        'message' => $message,
    ];
    if (!empty($errors)) {
        $response['errors'] = $errors;
    }
    jsonResponse($response, $status);
}

function getJsonInput(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonError('Invalid JSON request body.', 400);
    }
    return $decoded;
}
