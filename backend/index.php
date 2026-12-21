<?php
require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/utils/response.php';
require_once __DIR__ . '/api/auth.php';
require_once __DIR__ . '/api/products.php';
require_once __DIR__ . '/api/addresses.php';
require_once __DIR__ . '/api/promotions.php';
require_once __DIR__ . '/api/orders.php';
require_once __DIR__ . '/api/inventory.php';
require_once __DIR__ . '/api/customers.php';
require_once __DIR__ . '/api/feedback.php';
require_once __DIR__ . '/api/reports.php';
require_once __DIR__ . '/api/notifications.php';
require_once __DIR__ . '/api/settings.php';

sendCorsHeaders();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Support running from /aquapure-api/..., /backend/..., or root /api/...
$scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
if ($scriptDir !== '' && $scriptDir !== '/' && str_starts_with($uriPath, $scriptDir)) {
    $uriPath = substr($uriPath, strlen($scriptDir));
}

$uriPath = trim($uriPath, '/');
if (str_starts_with($uriPath, 'api/')) {
    $uriPath = substr($uriPath, 4);
} elseif ($uriPath === 'api') {
    $uriPath = '';
}

$segments = $uriPath === '' ? [] : explode('/', $uriPath);
$resource = $segments[0] ?? '';
$param1 = $segments[1] ?? null;
$param2 = $segments[2] ?? null;

if ($resource === '' || $resource === 'health') {
    jsonSuccess([
        'app' => 'AquaPure Mineral Water Refilling Station API',
        'status' => 'healthy',
        'timestamp' => date('c'),
    ]);
}

match ($resource) {
    'auth' => handleAuth($method, $param1),
    'products' => handleProducts($method, $param1),
    'addresses' => handleAddresses($method, $param1),
    'promotions' => handlePromotions($method, $param1),
    'orders' => handleOrders($method, $param1, $param2),
    'inventory' => handleInventory($method, $param1),
    'customers' => handleCustomers($method, $param1, $param2),
    'feedback' => handleFeedback($method, $param1),
    'reports' => handleReports($method, $param1),
    'notifications' => handleNotifications($method, $param1),
    'settings' => handleSettings($method),
    default => jsonError("Endpoint '/{$uriPath}' not found.", 404),
};
