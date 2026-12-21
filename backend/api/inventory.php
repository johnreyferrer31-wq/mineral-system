<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';
require_once __DIR__ . '/../utils/inventory.php';

function handleInventory(string $method, ?string $action): void
{
    $admin = requireAdmin();
    $pdo = getDB();

    if ($method === 'GET' && $action === null) {
        $products = $pdo->query(
            'SELECT id, name, category, volume_label, price, stock_quantity, low_stock_threshold, is_available,
                    (stock_quantity <= low_stock_threshold) AS is_low_stock
             FROM products
             ORDER BY is_low_stock DESC, stock_quantity ASC, id ASC'
        )->fetchAll();

        $lowStockCount = 0;
        $totalUnits = 0;
        foreach ($products as $p) {
            if ((int)$p['is_low_stock']) {
                $lowStockCount++;
            }
            $totalUnits += (int)$p['stock_quantity'];
        }

        jsonSuccess([
            'products' => $products,
            'summary' => [
                'total_products' => count($products),
                'total_units' => $totalUnits,
                'low_stock_count' => $lowStockCount,
            ],
        ]);
    }

    if ($method === 'GET' && $action === 'movements') {
        $productId = isset($_GET['product_id']) ? (int)$_GET['product_id'] : 0;
        $sql = 'SELECT m.*, p.name AS product_name, u.full_name AS actor_name, o.order_number
                FROM inventory_movements m
                JOIN products p ON p.id = m.product_id
                LEFT JOIN users u ON u.id = m.created_by
                LEFT JOIN orders o ON o.id = m.reference_order_id';
        $params = [];
        if ($productId > 0) {
            $sql .= ' WHERE m.product_id = ?';
            $params[] = $productId;
        }
        $sql .= ' ORDER BY m.created_at DESC, m.id DESC LIMIT 100';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        jsonSuccess($stmt->fetchAll());
    }

    if ($method === 'POST' && $action === 'adjust') {
        $input = getJsonInput();
        $productId = (int)($input['product_id'] ?? 0);
        $type = trim((string)($input['movement_type'] ?? 'stock_in'));
        $quantity = (int)($input['quantity'] ?? 0);
        $reason = trim((string)($input['reason'] ?? ''));

        if ($productId <= 0 || $quantity <= 0) {
            jsonError('Valid product and positive quantity are required.', 422);
        }
        if (!in_array($type, ['stock_in', 'stock_out', 'adjustment'], true)) {
            jsonError('Invalid movement type.', 422);
        }
        if ($reason === '') {
            $reason = $type === 'stock_in' ? 'Manual stock-in replenishment' : 'Manual stock-out adjustment';
        }

        $delta = $type === 'stock_out' ? -$quantity : $quantity;

        try {
            $pdo->beginTransaction();
            $result = applyStockChange($pdo, $productId, $delta, $type, $reason, null, (int)$admin['id']);
            $pdo->commit();
            jsonSuccess($result, 'Inventory updated successfully.');
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            jsonError($e->getMessage(), 400);
        }
    }

    jsonError('Inventory endpoint not found.', 404);
}
