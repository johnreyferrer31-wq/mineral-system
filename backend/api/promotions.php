<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function computePromoDiscount(array $promo, float $subtotal): float
{
    if ($promo['discount_type'] === 'percentage') {
        $discount = round($subtotal * ((float)$promo['discount_value'] / 100), 2);
    } else {
        $discount = (float)$promo['discount_value'];
    }
    return min($discount, $subtotal);
}

function handlePromotions(string $method, ?string $param): void
{
    $pdo = getDB();

    // Public/Customer promo code validation for checkout
    if ($method === 'POST' && $param === 'validate') {
        $input = getJsonInput();
        $code = strtoupper(trim((string)($input['code'] ?? '')));
        $subtotal = (float)($input['subtotal'] ?? 0);

        if ($code === '') {
            jsonError('Please enter a promotional code.', 422);
        }

        $stmt = $pdo->prepare('SELECT * FROM promotions WHERE UPPER(code) = ? LIMIT 1');
        $stmt->execute([$code]);
        $promo = $stmt->fetch();

        if (!$promo || !(int)$promo['is_active']) {
            jsonError('Invalid or inactive promotional code.', 404);
        }

        if (!empty($promo['expires_at']) && strtotime($promo['expires_at']) < time()) {
            jsonError('This promotional code has expired.', 400);
        }

        if ($subtotal < (float)$promo['min_order_amount']) {
            jsonError('Minimum order amount of P' . number_format((float)$promo['min_order_amount'], 2) . ' is required for this code.', 400);
        }

        $discountAmount = computePromoDiscount($promo, $subtotal);
        jsonSuccess([
            'promotion' => $promo,
            'discount_amount' => $discountAmount,
        ], 'Promotional code applied!');
    }

    // Active promos list for homepage/checkout hints
    if ($method === 'GET' && $param === 'active') {
        $stmt = $pdo->query(
            'SELECT id, code, description, discount_type, discount_value, min_order_amount, expires_at
             FROM promotions
             WHERE is_active = 1 AND (expires_at IS NULL OR expires_at >= NOW())
             ORDER BY id DESC'
        );
        jsonSuccess($stmt->fetchAll());
    }

    // Admin CRUD
    if ($method === 'GET' && $param === null) {
        requireAdmin();
        $stmt = $pdo->query('SELECT * FROM promotions ORDER BY id DESC');
        jsonSuccess($stmt->fetchAll());
    }

    if ($method === 'POST' && $param === null) {
        requireAdmin();
        $input = getJsonInput();

        $code = strtoupper(trim((string)($input['code'] ?? '')));
        $description = trim((string)($input['description'] ?? ''));
        $discountType = ($input['discount_type'] ?? 'percentage') === 'fixed' ? 'fixed' : 'percentage';
        $discountValue = (float)($input['discount_value'] ?? 0);
        $minOrder = max(0, (float)($input['min_order_amount'] ?? 0));
        $expiresAt = trim((string)($input['expires_at'] ?? ''));
        $isActive = isset($input['is_active']) ? (int)(bool)$input['is_active'] : 1;

        if ($code === '' || $description === '' || $discountValue <= 0) {
            jsonError('Code, description, and a positive discount value are required.', 422);
        }
        if ($discountType === 'percentage' && $discountValue > 100) {
            jsonError('Percentage discount cannot exceed 100%.', 422);
        }

        $dup = $pdo->prepare('SELECT id FROM promotions WHERE UPPER(code) = ? LIMIT 1');
        $dup->execute([$code]);
        if ($dup->fetch()) {
            jsonError('Promotion code already exists.', 409);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO promotions (code, description, discount_type, discount_value, min_order_amount, expires_at, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $code,
            $description,
            $discountType,
            $discountValue,
            $minOrder,
            $expiresAt !== '' ? $expiresAt : null,
            $isActive,
        ]);

        $created = $pdo->prepare('SELECT * FROM promotions WHERE id = ?');
        $created->execute([(int)$pdo->lastInsertId()]);
        jsonSuccess($created->fetch(), 'Promotion created.', 201);
    }

    if ($method === 'PUT' && $param !== null) {
        requireAdmin();
        $id = (int)$param;
        $stmt = $pdo->prepare('SELECT * FROM promotions WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            jsonError('Promotion not found.', 404);
        }

        $input = getJsonInput();
        $code = strtoupper(trim((string)($input['code'] ?? $existing['code'])));
        $description = trim((string)($input['description'] ?? $existing['description']));
        $discountType = ($input['discount_type'] ?? $existing['discount_type']) === 'fixed' ? 'fixed' : 'percentage';
        $discountValue = isset($input['discount_value']) ? (float)$input['discount_value'] : (float)$existing['discount_value'];
        $minOrder = isset($input['min_order_amount']) ? max(0, (float)$input['min_order_amount']) : (float)$existing['min_order_amount'];
        $expiresAt = array_key_exists('expires_at', $input) ? trim((string)$input['expires_at']) : (string)$existing['expires_at'];
        $isActive = isset($input['is_active']) ? (int)(bool)$input['is_active'] : (int)$existing['is_active'];

        $update = $pdo->prepare(
            'UPDATE promotions SET code = ?, description = ?, discount_type = ?, discount_value = ?, min_order_amount = ?, expires_at = ?, is_active = ? WHERE id = ?'
        );
        $update->execute([
            $code,
            $description,
            $discountType,
            $discountValue,
            $minOrder,
            $expiresAt !== '' ? $expiresAt : null,
            $isActive,
            $id,
        ]);

        $updated = $pdo->prepare('SELECT * FROM promotions WHERE id = ?');
        $updated->execute([$id]);
        jsonSuccess($updated->fetch(), 'Promotion updated.');
    }

    if ($method === 'DELETE' && $param !== null) {
        requireAdmin();
        $stmt = $pdo->prepare('DELETE FROM promotions WHERE id = ?');
        $stmt->execute([(int)$param]);
        jsonSuccess(null, 'Promotion deleted.');
    }

    jsonError('Promotions endpoint not found.', 404);
}
