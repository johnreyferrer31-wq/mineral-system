<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function handleAddresses(string $method, ?string $idParam): void
{
    $user = requireAuth();
    $pdo = getDB();
    $userId = (int)$user['id'];

    if ($method === 'GET' && $idParam === null) {
        $stmt = $pdo->prepare('SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC');
        $stmt->execute([$userId]);
        jsonSuccess($stmt->fetchAll());
    }

    if ($method === 'POST' && $idParam === null) {
        $input = getJsonInput();
        $label = trim((string)($input['label'] ?? 'Home'));
        $street = trim((string)($input['street_address'] ?? ''));
        $barangay = trim((string)($input['barangay'] ?? ''));
        $city = trim((string)($input['city'] ?? ''));
        $landmark = trim((string)($input['landmark'] ?? ''));
        $isDefault = !empty($input['is_default']) ? 1 : 0;

        if ($street === '' || $barangay === '' || $city === '') {
            jsonError('Street address, barangay, and city are required.', 422);
        }

        if ($isDefault) {
            $pdo->prepare('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?')->execute([$userId]);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO customer_addresses (user_id, label, street_address, barangay, city, landmark, is_default)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$userId, $label, $street, $barangay, $city, $landmark ?: null, $isDefault]);
        $newId = (int)$pdo->lastInsertId();

        $created = $pdo->prepare('SELECT * FROM customer_addresses WHERE id = ?');
        $created->execute([$newId]);
        jsonSuccess($created->fetch(), 'Address saved.', 201);
    }

    if ($method === 'DELETE' && $idParam !== null) {
        $stmt = $pdo->prepare('DELETE FROM customer_addresses WHERE id = ? AND user_id = ?');
        $stmt->execute([(int)$idParam, $userId]);
        jsonSuccess(null, 'Address removed.');
    }

    jsonError('Addresses endpoint not found.', 404);
}
