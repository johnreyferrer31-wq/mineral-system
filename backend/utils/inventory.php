<?php
require_once __DIR__ . '/../config/database.php';

/**
 * Records an inventory movement and updates product stock_quantity atomically.
 * Assumes caller manages DB transaction when part of a larger operation.
 */
function applyStockChange(
    PDO $pdo,
    int $productId,
    int $delta,
    string $movementType,
    string $reason,
    ?int $orderId = null,
    ?int $userId = null
): array {
    $stmt = $pdo->prepare('SELECT id, name, stock_quantity FROM products WHERE id = ? FOR UPDATE');
    $stmt->execute([$productId]);
    $product = $stmt->fetch();

    if (!$product) {
        throw new RuntimeException("Product ID {$productId} not found.");
    }

    $prevStock = (int)$product['stock_quantity'];
    $newStock = $prevStock + $delta;

    if ($newStock < 0) {
        throw new RuntimeException("Insufficient stock for {$product['name']}. Available: {$prevStock}.");
    }

    $update = $pdo->prepare('UPDATE products SET stock_quantity = ? WHERE id = ?');
    $update->execute([$newStock, $productId]);

    $log = $pdo->prepare(
        'INSERT INTO inventory_movements (product_id, movement_type, quantity_change, previous_stock, new_stock, reference_order_id, reason, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $log->execute([
        $productId,
        $movementType,
        $delta,
        $prevStock,
        $newStock,
        $orderId,
        $reason,
        $userId,
    ]);

    return [
        'product_id' => $productId,
        'previous_stock' => $prevStock,
        'new_stock' => $newStock,
    ];
}

function deductOrderInventory(PDO $pdo, int $orderId, string $orderNumber, ?int $adminId): void
{
    $itemsStmt = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
    $itemsStmt->execute([$orderId]);
    $items = $itemsStmt->fetchAll();

    foreach ($items as $item) {
        applyStockChange(
            $pdo,
            (int)$item['product_id'],
            -((int)$item['quantity']),
            'order_deduction',
            "Order {$orderNumber} confirmed",
            $orderId,
            $adminId
        );
    }

    $flag = $pdo->prepare('UPDATE orders SET inventory_deducted = 1 WHERE id = ?');
    $flag->execute([$orderId]);
}

function restoreOrderInventory(PDO $pdo, int $orderId, string $orderNumber, string $reasonStatus, ?int $actorId): void
{
    $itemsStmt = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
    $itemsStmt->execute([$orderId]);
    $items = $itemsStmt->fetchAll();

    foreach ($items as $item) {
        applyStockChange(
            $pdo,
            (int)$item['product_id'],
            (int)$item['quantity'],
            'order_restoration',
            "Order {$orderNumber} {$reasonStatus}",
            $orderId,
            $actorId
        );
    }

    $flag = $pdo->prepare('UPDATE orders SET inventory_deducted = 0 WHERE id = ?');
    $flag->execute([$orderId]);
}
