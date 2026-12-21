<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';
require_once __DIR__ . '/../utils/inventory.php';
require_once __DIR__ . '/../utils/sms.php';
require_once __DIR__ . '/promotions.php';

const VALID_ORDER_STATUSES = [
    'Pending',
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Ready for Pickup',
    'Completed',
    'Cancelled',
    'Rejected',
];

const STOCK_DEDUCT_STATUSES = [
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Ready for Pickup',
    'Completed',
];

const SMS_NOTIFY_STATUSES = [
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Ready for Pickup',
    'Completed',
];

function hydrateOrderDetails(PDO $pdo, array $order): array
{
    $orderId = (int)$order['id'];

    $itemsStmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC');
    $itemsStmt->execute([$orderId]);
    $order['items'] = $itemsStmt->fetchAll();

    $histStmt = $pdo->prepare(
        'SELECT h.*, u.full_name AS changed_by_name
         FROM order_status_history h
         LEFT JOIN users u ON u.id = h.changed_by
         WHERE h.order_id = ?
         ORDER BY h.created_at ASC, h.id ASC'
    );
    $histStmt->execute([$orderId]);
    $order['status_history'] = $histStmt->fetchAll();

    $fbStmt = $pdo->prepare('SELECT id, rating, comment, created_at FROM feedback WHERE order_id = ? LIMIT 1');
    $fbStmt->execute([$orderId]);
    $order['feedback'] = $fbStmt->fetch() ?: null;

    return $order;
}

function handleOrders(string $method, ?string $param, ?string $subAction): void
{
    $pdo = getDB();

    // Track order by order_number: GET /orders/track/{order_number}
    if ($method === 'GET' && $param === 'track' && $subAction !== null) {
        $orderNumber = strtoupper(trim($subAction));
        $stmt = $pdo->prepare(
            'SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
             FROM orders o
             JOIN users u ON u.id = o.user_id
             WHERE UPPER(o.order_number) = ? LIMIT 1'
        );
        $stmt->execute([$orderNumber]);
        $order = $stmt->fetch();
        if (!$order) {
            jsonError("Order {$orderNumber} not found.", 404);
        }
        jsonSuccess(hydrateOrderDetails($pdo, $order));
    }

    // List orders: GET /orders
    if ($method === 'GET' && $param === null) {
        $user = requireAuth();
        $status = trim((string)($_GET['status'] ?? ''));
        $fulfillment = trim((string)($_GET['fulfillment_type'] ?? ''));
        $search = trim((string)($_GET['search'] ?? ''));

        $sql = 'SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
                FROM orders o
                JOIN users u ON u.id = o.user_id
                WHERE 1=1';
        $params = [];

        if ($user['role'] !== 'admin') {
            $sql .= ' AND o.user_id = ?';
            $params[] = (int)$user['id'];
        }
        if ($status !== '' && $status !== 'All') {
            $sql .= ' AND o.status = ?';
            $params[] = $status;
        }
        if ($fulfillment !== '' && $fulfillment !== 'All') {
            $sql .= ' AND o.fulfillment_type = ?';
            $params[] = $fulfillment;
        }
        if ($search !== '') {
            $sql .= ' AND (o.order_number LIKE ? OR o.contact_name LIKE ? OR o.contact_phone LIKE ?)';
            $like = "%{$search}%";
            $params[] = $like;
            $params[] = $like;
            $params[] = $like;
        }

        $sql .= ' ORDER BY o.created_at DESC, o.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $orders = $stmt->fetchAll();

        // Attach items count & items for convenience
        foreach ($orders as &$ord) {
            $itemsStmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ?');
            $itemsStmt->execute([(int)$ord['id']]);
            $ord['items'] = $itemsStmt->fetchAll();

            $fbStmt = $pdo->prepare('SELECT id, rating FROM feedback WHERE order_id = ? LIMIT 1');
            $fbStmt->execute([(int)$ord['id']]);
            $ord['has_feedback'] = (bool)$fbStmt->fetch();
        }

        jsonSuccess($orders);
    }

    // Single order: GET /orders/{id}
    if ($method === 'GET' && $param !== null && $subAction === null) {
        $user = requireAuth();
        $orderId = (int)$param;
        $stmt = $pdo->prepare(
            'SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
             FROM orders o
             JOIN users u ON u.id = o.user_id
             WHERE o.id = ? LIMIT 1'
        );
        $stmt->execute([$orderId]);
        $order = $stmt->fetch();

        if (!$order) {
            jsonError('Order not found.', 404);
        }
        if ($user['role'] !== 'admin' && (int)$order['user_id'] !== (int)$user['id']) {
            jsonError('Access denied.', 403);
        }

        jsonSuccess(hydrateOrderDetails($pdo, $order));
    }

    // Create order: POST /orders
    if ($method === 'POST' && $param === null) {
        $user = requireAuth();
        $input = getJsonInput();

        $items = $input['items'] ?? [];
        $fulfillment = ($input['fulfillment_type'] ?? 'delivery') === 'pickup' ? 'pickup' : 'delivery';
        $deliveryAddress = trim((string)($input['delivery_address'] ?? ''));
        $contactName = trim((string)($input['contact_name'] ?? $user['full_name']));
        $contactPhone = trim((string)($input['contact_phone'] ?? $user['phone']));
        $notes = trim((string)($input['notes'] ?? ''));
        $promoCode = strtoupper(trim((string)($input['promo_code'] ?? '')));

        if (!is_array($items) || count($items) === 0) {
            jsonError('Your cart is empty.', 422);
        }
        if ($contactName === '' || $contactPhone === '') {
            jsonError('Contact name and phone number are required.', 422);
        }
        if ($fulfillment === 'delivery' && $deliveryAddress === '') {
            jsonError('Delivery address is required for delivery orders.', 422);
        }

        try {
            $pdo->beginTransaction();

            $subtotal = 0.0;
            $resolvedItems = [];

            foreach ($items as $item) {
                $productId = (int)($item['product_id'] ?? 0);
                $qty = (int)($item['quantity'] ?? 0);
                if ($productId <= 0 || $qty <= 0) {
                    throw new RuntimeException('Invalid product or quantity in cart.');
                }

                $pStmt = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
                $pStmt->execute([$productId]);
                $product = $pStmt->fetch();

                if (!$product || !(int)$product['is_available']) {
                    throw new RuntimeException('One of the selected products is no longer available.');
                }
                if ((int)$product['stock_quantity'] < $qty) {
                    throw new RuntimeException("Insufficient stock for {$product['name']}. Available: {$product['stock_quantity']}.");
                }

                $unitPrice = (float)$product['price'];
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;

                $resolvedItems[] = [
                    'product_id' => $productId,
                    'product_name' => $product['name'],
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'line_total' => $lineTotal,
                ];
            }

            $promotionId = null;
            $discountAmount = 0.0;
            $appliedCode = null;

            if ($promoCode !== '') {
                $promoStmt = $pdo->prepare('SELECT * FROM promotions WHERE UPPER(code) = ? LIMIT 1');
                $promoStmt->execute([$promoCode]);
                $promo = $promoStmt->fetch();

                if (!$promo || !(int)$promo['is_active']) {
                    throw new RuntimeException('Invalid or inactive promotional code.');
                }
                if (!empty($promo['expires_at']) && strtotime($promo['expires_at']) < time()) {
                    throw new RuntimeException('This promotional code has expired.');
                }
                if ($subtotal < (float)$promo['min_order_amount']) {
                    throw new RuntimeException('Order subtotal does not meet the minimum amount for this promotion.');
                }

                $promotionId = (int)$promo['id'];
                $appliedCode = $promo['code'];
                $discountAmount = computePromoDiscount($promo, $subtotal);
            }

            // Delivery fee from station_settings
            $deliveryFee = 0.0;
            if ($fulfillment === 'delivery') {
                $settingsRows = $pdo->query("SELECT setting_key, setting_value FROM station_settings WHERE setting_key IN ('delivery_fee', 'free_delivery_threshold')")->fetchAll();
                $settingsMap = [];
                foreach ($settingsRows as $r) {
                    $settingsMap[$r['setting_key']] = (float)$r['setting_value'];
                }
                $baseFee = $settingsMap['delivery_fee'] ?? 20.0;
                $freeThreshold = $settingsMap['free_delivery_threshold'] ?? 300.0;
                $deliveryFee = $subtotal >= $freeThreshold ? 0.0 : $baseFee;
            }

            $totalAmount = max(0.0, round($subtotal - $discountAmount + $deliveryFee, 2));
            $orderNumber = 'AQP-' . date('Ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));

            $insertOrder = $pdo->prepare(
                "INSERT INTO orders (
                    order_number, user_id, fulfillment_type, delivery_address, contact_name, contact_phone,
                    notes, payment_method, promotion_id, promo_code, subtotal, discount_amount, delivery_fee, total_amount, status, inventory_deducted
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, 'cash', ?, ?, ?, ?, ?, ?, 'Pending', 0)"
            );
            $insertOrder->execute([
                $orderNumber,
                (int)$user['id'],
                $fulfillment,
                $fulfillment === 'delivery' ? $deliveryAddress : null,
                $contactName,
                $contactPhone,
                $notes ?: null,
                $promotionId,
                $appliedCode,
                $subtotal,
                $discountAmount,
                $deliveryFee,
                $totalAmount,
            ]);
            $orderId = (int)$pdo->lastInsertId();

            $itemInsert = $pdo->prepare(
                'INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            foreach ($resolvedItems as $ri) {
                $itemInsert->execute([
                    $orderId,
                    $ri['product_id'],
                    $ri['product_name'],
                    $ri['unit_price'],
                    $ri['quantity'],
                    $ri['line_total'],
                ]);
            }

            $histInsert = $pdo->prepare(
                "INSERT INTO order_status_history (order_id, status, remarks, changed_by) VALUES (?, 'Pending', 'Order placed by customer (Cash payment).', ?)"
            );
            $histInsert->execute([$orderId, (int)$user['id']]);

            $pdo->commit();

            $createdStmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
            $createdStmt->execute([$orderId]);
            $createdOrder = hydrateOrderDetails($pdo, $createdStmt->fetch());

            jsonSuccess($createdOrder, 'Order placed successfully!', 201);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            jsonError($e->getMessage(), 400);
        }
    }

    // Admin status update: PUT /orders/{id}/status
    if ($method === 'PUT' && $param !== null && $subAction === 'status') {
        $admin = requireAdmin();
        $orderId = (int)$param;
        $input = getJsonInput();
        $newStatus = trim((string)($input['status'] ?? ''));
        $remarks = trim((string)($input['remarks'] ?? ''));

        if (!in_array($newStatus, VALID_ORDER_STATUSES, true)) {
            jsonError('Invalid order status.', 422);
        }

        try {
            $pdo->beginTransaction();

            $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? FOR UPDATE');
            $stmt->execute([$orderId]);
            $order = $stmt->fetch();
            if (!$order) {
                throw new RuntimeException('Order not found.');
            }

            $alreadyDeducted = (int)$order['inventory_deducted'] === 1;

            if (in_array($newStatus, STOCK_DEDUCT_STATUSES, true) && !$alreadyDeducted) {
                deductOrderInventory($pdo, $orderId, $order['order_number'], (int)$admin['id']);
            } elseif (in_array($newStatus, ['Cancelled', 'Rejected'], true) && $alreadyDeducted) {
                restoreOrderInventory($pdo, $orderId, $order['order_number'], $newStatus, (int)$admin['id']);
            }

            $upd = $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?');
            $upd->execute([$newStatus, $orderId]);

            $hist = $pdo->prepare(
                'INSERT INTO order_status_history (order_id, status, remarks, changed_by) VALUES (?, ?, ?, ?)'
            );
            $hist->execute([
                $orderId,
                $newStatus,
                $remarks !== '' ? $remarks : "Status updated to {$newStatus}.",
                (int)$admin['id'],
            ]);

            $pdo->commit();

            // Send SMS notification outside transaction if applicable
            $smsResult = null;
            if (in_array($newStatus, SMS_NOTIFY_STATUSES, true)) {
                $smsMsg = buildOrderSmsMessage($order['order_number'], $newStatus);
                $smsResult = sendSmsNotification(
                    $orderId,
                    (int)$order['user_id'],
                    $order['contact_phone'],
                    $newStatus,
                    $smsMsg
                );
            }

            $updatedStmt = $pdo->prepare(
                'SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
                 FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?'
            );
            $updatedStmt->execute([$orderId]);
            $updatedOrder = hydrateOrderDetails($pdo, $updatedStmt->fetch());
            $updatedOrder['sms_notification'] = $smsResult;

            jsonSuccess($updatedOrder, "Order status updated to {$newStatus}.");
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            jsonError($e->getMessage(), 400);
        }
    }

    // Customer cancel order: PUT /orders/{id}/cancel
    if ($method === 'PUT' && $param !== null && $subAction === 'cancel') {
        $user = requireAuth();
        $orderId = (int)$param;

        try {
            $pdo->beginTransaction();

            $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? FOR UPDATE');
            $stmt->execute([$orderId]);
            $order = $stmt->fetch();

            if (!$order) {
                throw new RuntimeException('Order not found.');
            }
            if ($user['role'] !== 'admin' && (int)$order['user_id'] !== (int)$user['id']) {
                throw new RuntimeException('Access denied.');
            }
            if ($order['status'] !== 'Pending') {
                throw new RuntimeException('Only Pending orders can be cancelled.');
            }

            if ((int)$order['inventory_deducted'] === 1) {
                restoreOrderInventory($pdo, $orderId, $order['order_number'], 'Cancelled', (int)$user['id']);
            }

            $pdo->prepare("UPDATE orders SET status = 'Cancelled' WHERE id = ?")->execute([$orderId]);
            $pdo->prepare("INSERT INTO order_status_history (order_id, status, remarks, changed_by) VALUES (?, 'Cancelled', 'Cancelled by customer.', ?)")
                ->execute([$orderId, (int)$user['id']]);

            $pdo->commit();
            jsonSuccess(null, 'Order cancelled successfully.');
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            jsonError($e->getMessage(), 400);
        }
    }

    jsonError('Orders endpoint not found.', 404);
}
