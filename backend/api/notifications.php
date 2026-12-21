<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';
require_once __DIR__ . '/../utils/sms.php';

function handleNotifications(string $method, ?string $action): void
{
    $admin = requireAdmin();
    $pdo = getDB();

    if ($method === 'GET' && $action === null) {
        $status = trim((string)($_GET['status'] ?? ''));
        $sql = 'SELECT n.*, o.order_number
                FROM notification_logs n
                LEFT JOIN orders o ON o.id = n.order_id
                WHERE 1=1';
        $params = [];
        if ($status !== '' && $status !== 'All') {
            $sql .= ' AND n.status = ?';
            $params[] = $status;
        }
        $sql .= ' ORDER BY n.created_at DESC, n.id DESC LIMIT 100';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        jsonSuccess($stmt->fetchAll());
    }

    if ($method === 'POST' && $action === 'test') {
        $input = getJsonInput();
        $phone = trim((string)($input['phone'] ?? $admin['phone']));
        $message = trim((string)($input['message'] ?? 'AquaPure Test SMS: Gateway connection check.'));

        if ($phone === '') {
            jsonError('Recipient phone number is required.', 422);
        }

        $result = sendSmsNotification(null, (int)$admin['id'], $phone, 'Test', $message);
        jsonSuccess($result, 'Test SMS processed.');
    }

    jsonError('Notifications endpoint not found.', 404);
}
