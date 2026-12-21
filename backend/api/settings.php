<?php
require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function handleSettings(string $method): void
{
    $pdo = getDB();

    if ($method === 'GET') {
        $rows = $pdo->query('SELECT setting_key, setting_value FROM station_settings')->fetchAll();
        $settings = [];
        foreach ($rows as $row) {
            $settings[$row['setting_key']] = $row['setting_value'];
        }

        // Only expose safe non-secret gateway status
        $settings['sms_gateway_configured'] = env('SMS_API_KEY', '') !== '';
        $settings['sms_provider'] = env('SMS_PROVIDER', 'generic');
        $settings['sms_sender_id'] = env('SMS_SENDER_ID', 'AquaPure');

        jsonSuccess($settings);
    }

    if ($method === 'PUT') {
        requireAdmin();
        $input = getJsonInput();
        $allowedKeys = [
            'station_name',
            'station_phone',
            'station_address',
            'operating_hours',
            'delivery_fee',
            'free_delivery_threshold',
            'sms_enabled',
        ];

        $stmt = $pdo->prepare(
            'INSERT INTO station_settings (setting_key, setting_value) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
        );

        foreach ($allowedKeys as $key) {
            if (array_key_exists($key, $input)) {
                $stmt->execute([$key, trim((string)$input[$key])]);
            }
        }

        jsonSuccess(null, 'Station settings updated successfully.');
    }

    jsonError('Settings endpoint not found.', 404);
}
