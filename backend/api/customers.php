<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function handleCustomers(string $method, ?string $idParam, ?string $subAction): void
{
    requireAdmin();
    $pdo = getDB();

    if ($method === 'GET' && $idParam === null) {
        $search = trim((string)($_GET['search'] ?? ''));
        $sql = "SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
                       COUNT(o.id) AS total_orders,
                       COALESCE(SUM(CASE WHEN o.status = 'Completed' THEN o.total_amount ELSE 0 END), 0) AS total_spent
                FROM users u
                LEFT JOIN orders o ON o.user_id = u.id
                WHERE u.role = 'customer'";
        $params = [];

        if ($search !== '') {
            $sql .= ' AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
            $like = "%{$search}%";
            $params[] = $like;
            $params[] = $like;
            $params[] = $like;
        }

        $sql .= ' GROUP BY u.id ORDER BY u.created_at DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        jsonSuccess($stmt->fetchAll());
    }

    if ($method === 'PUT' && $idParam !== null && $subAction === 'status') {
        $id = (int)$idParam;
        $input = getJsonInput();
        $isActive = isset($input['is_active']) ? (int)(bool)$input['is_active'] : 1;

        $stmt = $pdo->prepare("UPDATE users SET is_active = ? WHERE id = ? AND role = 'customer'");
        $stmt->execute([$isActive, $id]);

        jsonSuccess(['id' => $id, 'is_active' => $isActive], 'Customer account status updated.');
    }

    jsonError('Customers endpoint not found.', 404);
}
