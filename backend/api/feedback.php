<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function handleFeedback(string $method, ?string $idParam): void
{
    $pdo = getDB();

    // Public/Admin list feedback
    if ($method === 'GET' && $idParam === null) {
        $ratingFilter = isset($_GET['rating']) && $_GET['rating'] !== '' ? (int)$_GET['rating'] : 0;
        $sql = 'SELECT f.*, u.full_name AS customer_name, o.order_number
                FROM feedback f
                JOIN users u ON u.id = f.user_id
                LEFT JOIN orders o ON o.id = f.order_id
                WHERE 1=1';
        $params = [];
        if ($ratingFilter >= 1 && $ratingFilter <= 5) {
            $sql .= ' AND f.rating = ?';
            $params[] = $ratingFilter;
        }
        $sql .= ' ORDER BY f.created_at DESC, f.id DESC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $avgStmt = $pdo->query('SELECT COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating, COUNT(*) AS total_reviews FROM feedback');
        $stats = $avgStmt->fetch();

        jsonSuccess([
            'items' => $rows,
            'stats' => $stats,
        ]);
    }

    // Customer submits feedback
    if ($method === 'POST' && $idParam === null) {
        $user = requireAuth();
        $input = getJsonInput();

        $rating = (int)($input['rating'] ?? 0);
        $comment = trim((string)($input['comment'] ?? ''));
        $orderId = !empty($input['order_id']) ? (int)$input['order_id'] : null;

        if ($rating < 1 || $rating > 5 || $comment === '') {
            jsonError('Rating (1-5) and feedback comment are required.', 422);
        }

        if ($orderId !== null) {
            $ordStmt = $pdo->prepare('SELECT id, user_id, status FROM orders WHERE id = ? LIMIT 1');
            $ordStmt->execute([$orderId]);
            $order = $ordStmt->fetch();
            if (!$order || (int)$order['user_id'] !== (int)$user['id']) {
                jsonError('Invalid order selected.', 403);
            }
            if ($order['status'] !== 'Completed') {
                jsonError('You can only submit feedback for completed orders.', 400);
            }
            $dup = $pdo->prepare('SELECT id FROM feedback WHERE order_id = ? LIMIT 1');
            $dup->execute([$orderId]);
            if ($dup->fetch()) {
                jsonError('Feedback has already been submitted for this order.', 409);
            }
        }

        $stmt = $pdo->prepare('INSERT INTO feedback (user_id, order_id, rating, comment) VALUES (?, ?, ?, ?)');
        $stmt->execute([(int)$user['id'], $orderId, $rating, $comment]);
        $newId = (int)$pdo->lastInsertId();

        $created = $pdo->prepare(
            'SELECT f.*, u.full_name AS customer_name, o.order_number
             FROM feedback f
             JOIN users u ON u.id = f.user_id
             LEFT JOIN orders o ON o.id = f.order_id
             WHERE f.id = ?'
        );
        $created->execute([$newId]);
        jsonSuccess($created->fetch(), 'Thank you for your feedback!', 201);
    }

    // Admin reply to feedback
    if ($method === 'PUT' && $idParam !== null) {
        requireAdmin();
        $input = getJsonInput();
        $reply = trim((string)($input['admin_reply'] ?? ''));
        $stmt = $pdo->prepare('UPDATE feedback SET admin_reply = ? WHERE id = ?');
        $stmt->execute([$reply !== '' ? $reply : null, (int)$idParam]);
        jsonSuccess(null, 'Reply saved.');
    }

    jsonError('Feedback endpoint not found.', 404);
}
