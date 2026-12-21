<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function slugifyProduct(string $text): string
{
    $slug = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $text), '-'));
    return $slug !== '' ? $slug : 'product-' . time();
}

function handleProducts(string $method, ?string $idParam): void
{
    $pdo = getDB();

    if ($method === 'GET' && $idParam === null) {
        $category = trim((string)($_GET['category'] ?? ''));
        $search = trim((string)($_GET['search'] ?? ''));
        $includeUnavailable = ($_GET['include_unavailable'] ?? '') === '1';

        $sql = 'SELECT * FROM products WHERE 1=1';
        $params = [];

        if (!$includeUnavailable) {
            $sql .= ' AND is_available = 1';
        }
        if ($category !== '' && $category !== 'All') {
            $sql .= ' AND category = ?';
            $params[] = $category;
        }
        if ($search !== '') {
            $sql .= ' AND (name LIKE ? OR description LIKE ? OR volume_label LIKE ?)';
            $like = "%{$search}%";
            $params[] = $like;
            $params[] = $like;
            $params[] = $like;
        }
        $sql .= ' ORDER BY id ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $products = $stmt->fetchAll();

        jsonSuccess($products);
    }

    if ($method === 'GET' && $idParam !== null) {
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? OR slug = ? LIMIT 1');
        $stmt->execute([(int)$idParam, $idParam]);
        $product = $stmt->fetch();
        if (!$product) {
            jsonError('Product not found.', 404);
        }
        jsonSuccess($product);
    }

    if ($method === 'POST') {
        $admin = requireAdmin();
        $input = getJsonInput();

        $name = trim((string)($input['name'] ?? ''));
        $category = trim((string)($input['category'] ?? 'Refill'));
        $volumeLabel = trim((string)($input['volume_label'] ?? '5 Gallons (18.9L)'));
        $description = trim((string)($input['description'] ?? ''));
        $price = (float)($input['price'] ?? 0);
        $stock = max(0, (int)($input['stock_quantity'] ?? 0));
        $threshold = max(0, (int)($input['low_stock_threshold'] ?? 15));
        $imageUrl = trim((string)($input['image_url'] ?? 'gallon-round'));
        $isAvailable = isset($input['is_available']) ? (int)(bool)$input['is_available'] : 1;

        if ($name === '' || $description === '' || $price <= 0) {
            jsonError('Product name, description, and positive price are required.', 422);
        }

        $slug = slugifyProduct($name);
        $check = $pdo->prepare('SELECT id FROM products WHERE slug = ? LIMIT 1');
        $check->execute([$slug]);
        if ($check->fetch()) {
            $slug .= '-' . rand(100, 999);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO products (name, slug, category, volume_label, description, price, stock_quantity, low_stock_threshold, image_url, is_available)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$name, $slug, $category, $volumeLabel, $description, $price, $stock, $threshold, $imageUrl, $isAvailable]);
        $newId = (int)$pdo->lastInsertId();

        if ($stock > 0) {
            $mov = $pdo->prepare(
                "INSERT INTO inventory_movements (product_id, movement_type, quantity_change, previous_stock, new_stock, reason, created_by)
                 VALUES (?, 'stock_in', ?, 0, ?, 'Initial stock on product creation', ?)"
            );
            $mov->execute([$newId, $stock, $stock, (int)$admin['id']]);
        }

        $created = $pdo->prepare('SELECT * FROM products WHERE id = ?');
        $created->execute([$newId]);
        jsonSuccess($created->fetch(), 'Product created successfully.', 201);
    }

    if ($method === 'PUT' && $idParam !== null) {
        requireAdmin();
        $id = (int)$idParam;
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            jsonError('Product not found.', 404);
        }

        $input = getJsonInput();
        $name = trim((string)($input['name'] ?? $existing['name']));
        $category = trim((string)($input['category'] ?? $existing['category']));
        $volumeLabel = trim((string)($input['volume_label'] ?? $existing['volume_label']));
        $description = trim((string)($input['description'] ?? $existing['description']));
        $price = isset($input['price']) ? (float)$input['price'] : (float)$existing['price'];
        $threshold = isset($input['low_stock_threshold']) ? max(0, (int)$input['low_stock_threshold']) : (int)$existing['low_stock_threshold'];
        $imageUrl = trim((string)($input['image_url'] ?? $existing['image_url']));
        $isAvailable = isset($input['is_available']) ? (int)(bool)$input['is_available'] : (int)$existing['is_available'];

        if ($name === '' || $price <= 0) {
            jsonError('Product name and positive price are required.', 422);
        }

        $update = $pdo->prepare(
            'UPDATE products SET name = ?, category = ?, volume_label = ?, description = ?, price = ?, low_stock_threshold = ?, image_url = ?, is_available = ? WHERE id = ?'
        );
        $update->execute([$name, $category, $volumeLabel, $description, $price, $threshold, $imageUrl, $isAvailable, $id]);

        $updated = $pdo->prepare('SELECT * FROM products WHERE id = ?');
        $updated->execute([$id]);
        jsonSuccess($updated->fetch(), 'Product updated successfully.');
    }

    if ($method === 'DELETE' && $idParam !== null) {
        requireAdmin();
        $id = (int)$idParam;

        $inOrder = $pdo->prepare('SELECT COUNT(*) FROM order_items WHERE product_id = ?');
        $inOrder->execute([$id]);
        if ((int)$inOrder->fetchColumn() > 0) {
            // Soft-disable instead of breaking historical order foreign keys
            $disable = $pdo->prepare('UPDATE products SET is_available = 0 WHERE id = ?');
            $disable->execute([$id]);
            jsonSuccess(null, 'Product has existing orders and was marked unavailable instead of deleted.');
        }

        $del = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $del->execute([$id]);
        jsonSuccess(null, 'Product deleted successfully.');
    }

    jsonError('Products endpoint not found.', 404);
}
