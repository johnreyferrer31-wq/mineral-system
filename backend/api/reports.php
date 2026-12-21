<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function handleReports(string $method, ?string $type): void
{
    requireAdmin();
    $pdo = getDB();

    if ($method === 'GET' && $type === 'dashboard') {
        $salesRow = $pdo->query(
            "SELECT COALESCE(SUM(total_amount), 0) AS total_sales,
                    COUNT(*) AS completed_orders
             FROM orders WHERE status = 'Completed'"
        )->fetch();

        $ordersCount = (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
        $pendingCount = (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE status = 'Pending'")->fetchColumn();
        $customersCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'customer'")->fetchColumn();
        $stockUnits = (int)$pdo->query('SELECT COALESCE(SUM(stock_quantity), 0) FROM products')->fetchColumn();
        $lowStockProducts = $pdo->query(
            'SELECT id, name, stock_quantity, low_stock_threshold FROM products WHERE stock_quantity <= low_stock_threshold ORDER BY stock_quantity ASC'
        )->fetchAll();

        $recentOrders = $pdo->query(
            'SELECT o.id, o.order_number, o.contact_name, o.fulfillment_type, o.total_amount, o.status, o.created_at
             FROM orders o ORDER BY o.created_at DESC LIMIT 6'
        )->fetchAll();

        $statusBreakdown = $pdo->query(
            'SELECT status, COUNT(*) AS count FROM orders GROUP BY status'
        )->fetchAll();

        $last7Days = $pdo->query(
            "SELECT DATE(created_at) AS date_label,
                    COALESCE(SUM(CASE WHEN status NOT IN ('Cancelled', 'Rejected') THEN total_amount ELSE 0 END), 0) AS revenue,
                    COUNT(*) AS orders
             FROM orders
             WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
             GROUP BY DATE(created_at)
             ORDER BY DATE(created_at) ASC"
        )->fetchAll();

        jsonSuccess([
            'kpis' => [
                'total_sales' => (float)$salesRow['total_sales'],
                'completed_orders' => (int)$salesRow['completed_orders'],
                'total_orders' => $ordersCount,
                'pending_orders' => $pendingCount,
                'total_customers' => $customersCount,
                'available_inventory' => $stockUnits,
                'low_stock_count' => count($lowStockProducts),
            ],
            'low_stock_products' => $lowStockProducts,
            'recent_orders' => $recentOrders,
            'status_breakdown' => $statusBreakdown,
            'revenue_trend' => $last7Days,
        ]);
    }

    if ($method === 'GET' && $type === 'sales') {
        $period = trim((string)($_GET['period'] ?? 'daily'));

        $groupExpr = match ($period) {
            'weekly' => "CONCAT(YEAR(created_at), '-W', LPAD(WEEK(created_at, 1), 2, '0'))",
            'monthly' => "DATE_FORMAT(created_at, '%Y-%m')",
            default => 'DATE(created_at)',
        };

        $rangeCondition = match ($period) {
            'weekly' => 'created_at >= DATE_SUB(CURDATE(), INTERVAL 12 WEEK)',
            'monthly' => 'created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)',
            default => 'created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)',
        };

        $sql = "SELECT {$groupExpr} AS period_label,
                       COUNT(*) AS total_orders,
                       SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_orders,
                       COALESCE(SUM(CASE WHEN status = 'Completed' THEN total_amount ELSE 0 END), 0) AS completed_sales,
                       COALESCE(SUM(CASE WHEN status NOT IN ('Cancelled', 'Rejected') THEN total_amount ELSE 0 END), 0) AS gross_orders_value,
                       COALESCE(SUM(discount_amount), 0) AS total_discounts
                FROM orders
                WHERE {$rangeCondition}
                GROUP BY period_label
                ORDER BY period_label ASC";

        $rows = $pdo->query($sql)->fetchAll();

        $topProducts = $pdo->query(
            "SELECT oi.product_name, SUM(oi.quantity) AS units_sold, COALESCE(SUM(oi.line_total), 0) AS revenue
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             WHERE o.status NOT IN ('Cancelled', 'Rejected')
             GROUP BY oi.product_id, oi.product_name
             ORDER BY units_sold DESC
             LIMIT 6"
        )->fetchAll();

        jsonSuccess([
            'period' => $period,
            'series' => $rows,
            'top_products' => $topProducts,
        ]);
    }

    jsonError('Reports endpoint not found.', 404);
}
