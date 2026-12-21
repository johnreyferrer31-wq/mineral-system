<?php
require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';

/**
 * Builds an SMS message for order status updates and dispatches/logs it.
 */
function buildOrderSmsMessage(string $orderNumber, string $status): string
{
    return match ($status) {
        'Confirmed' => "AquaPure: Your order {$orderNumber} has been CONFIRMED. Thank you for ordering Clean Water, Delivered to Your Door!",
        'Preparing' => "AquaPure: Your order {$orderNumber} is now being PREPARED and sanitized at our station.",
        'Out for Delivery' => "AquaPure: Our rider is OUT FOR DELIVERY with your order {$orderNumber}. Please prepare cash payment.",
        'Ready for Pickup' => "AquaPure: Good news! Order {$orderNumber} is now READY FOR PICKUP at the AquaPure station.",
        'Completed' => "AquaPure: Order {$orderNumber} is COMPLETED. Thank you for choosing AquaPure! We'd love your feedback.",
        default => "AquaPure: Order {$orderNumber} status updated to {$status}.",
    };
}

function sendSmsNotification(?int $orderId, ?int $userId, string $phone, string $eventType, string $message): array
{
    $pdo = getDB();

    // Check if SMS notifications are enabled in station_settings
    $settingStmt = $pdo->prepare("SELECT setting_value FROM station_settings WHERE setting_key = 'sms_enabled' LIMIT 1");
    $settingStmt->execute();
    $smsEnabled = $settingStmt->fetchColumn();
    if ($smsEnabled === '0') {
        return [
            'status' => 'disabled',
            'message' => 'SMS notifications are disabled in station settings.',
        ];
    }

    $apiKey = env('SMS_API_KEY', '');
    $apiUrl = env('SMS_API_URL', '');
    $senderId = env('SMS_SENDER_ID', 'AquaPure');
    $provider = strtolower(env('SMS_PROVIDER', 'generic'));

    $status = 'simulated';
    $providerResponse = 'SMS_API_KEY not configured; logged locally in simulation mode.';

    if ($apiKey !== '' && $apiUrl !== '' && function_exists('curl_init')) {
        $payload = match ($provider) {
            'semaphore' => [
                'apikey' => $apiKey,
                'number' => $phone,
                'message' => $message,
                'sendername' => $senderId,
            ],
            default => [
                'to' => $phone,
                'sender' => $senderId,
                'message' => $message,
            ],
        };

        $ch = curl_init($apiUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 10);

        if ($provider === 'semaphore') {
            curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($payload));
        } else {
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Authorization: Bearer ' . $apiKey,
            ]);
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
        }

        $responseBody = curl_exec($ch);
        $curlError = curl_error($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($curlError !== '' || $httpCode < 200 || $httpCode >= 300) {
            $status = 'failed';
            $providerResponse = $curlError !== '' ? $curlError : "HTTP {$httpCode}: {$responseBody}";
        } else {
            $status = 'sent';
            $providerResponse = (string)$responseBody;
        }
    }

    $logStmt = $pdo->prepare(
        'INSERT INTO notification_logs (order_id, user_id, recipient_phone, event_type, message, status, provider_response)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $logStmt->execute([$orderId, $userId, $phone, $eventType, $message, $status, $providerResponse]);

    return [
        'id' => (int)$pdo->lastInsertId(),
        'status' => $status,
        'provider_response' => $providerResponse,
    ];
}
