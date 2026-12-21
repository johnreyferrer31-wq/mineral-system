<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth.php';

function handleAuth(string $method, ?string $action): void
{
    $pdo = getDB();

    if ($method === 'POST' && $action === 'register') {
        $input = getJsonInput();
        $fullName = trim((string)($input['full_name'] ?? ''));
        $email = strtolower(trim((string)($input['email'] ?? '')));
        $phone = trim((string)($input['phone'] ?? ''));
        $password = (string)($input['password'] ?? '');

        if ($fullName === '' || $email === '' || $phone === '' || $password === '') {
            jsonError('Full name, email, phone, and password are required.', 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonError('Please provide a valid email address.', 422);
        }
        if (strlen($password) < 6) {
            jsonError('Password must be at least 6 characters long.', 422);
        }

        $check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $check->execute([$email]);
        if ($check->fetch()) {
            jsonError('An account with this email already exists.', 409);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $pdo->prepare(
            "INSERT INTO users (full_name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, 'customer', 1)"
        );
        $stmt->execute([$fullName, $email, $phone, $hash]);
        $userId = (int)$pdo->lastInsertId();

        $userStmt = $pdo->prepare('SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = ?');
        $userStmt->execute([$userId]);
        $user = $userStmt->fetch();

        $token = generateJwt($user);
        jsonSuccess(['token' => $token, 'user' => $user], 'Registration successful.', 201);
    }

    if ($method === 'POST' && $action === 'login') {
        $input = getJsonInput();
        $email = strtolower(trim((string)($input['email'] ?? '')));
        $password = (string)($input['password'] ?? '');

        if ($email === '' || $password === '') {
            jsonError('Email and password are required.', 422);
        }

        $stmt = $pdo->prepare('SELECT id, full_name, email, phone, password_hash, role, is_active, created_at FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            jsonError('Invalid email or password.', 401);
        }
        if (!(int)$user['is_active']) {
            jsonError('Your account has been deactivated. Please contact AquaPure support.', 403);
        }

        unset($user['password_hash']);
        $token = generateJwt($user);
        jsonSuccess(['token' => $token, 'user' => $user], 'Login successful.');
    }

    if ($method === 'GET' && $action === 'me') {
        $user = requireAuth();
        jsonSuccess(['user' => $user]);
    }

    if ($method === 'PUT' && $action === 'profile') {
        $user = requireAuth();
        $input = getJsonInput();
        $fullName = trim((string)($input['full_name'] ?? $user['full_name']));
        $phone = trim((string)($input['phone'] ?? $user['phone']));

        if ($fullName === '' || $phone === '') {
            jsonError('Full name and phone number are required.', 422);
        }

        $stmt = $pdo->prepare('UPDATE users SET full_name = ?, phone = ? WHERE id = ?');
        $stmt->execute([$fullName, $phone, (int)$user['id']]);

        $updated = $pdo->prepare('SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = ?');
        $updated->execute([(int)$user['id']]);
        jsonSuccess(['user' => $updated->fetch()], 'Profile updated successfully.');
    }

    if ($method === 'PUT' && $action === 'password') {
        $user = requireAuth();
        $input = getJsonInput();
        $currentPassword = (string)($input['current_password'] ?? '');
        $newPassword = (string)($input['new_password'] ?? '');

        if ($currentPassword === '' || strlen($newPassword) < 6) {
            jsonError('Current password and a new password (min 6 chars) are required.', 422);
        }

        $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ?');
        $stmt->execute([(int)$user['id']]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($currentPassword, $row['password_hash'])) {
            jsonError('Current password is incorrect.', 400);
        }

        $newHash = password_hash($newPassword, PASSWORD_BCRYPT);
        $update = $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
        $update->execute([$newHash, (int)$user['id']]);

        jsonSuccess(null, 'Password updated successfully.');
    }

    jsonError('Auth endpoint not found.', 404);
}
