-- ============================================================
-- AquaPure - Mineral Water Refilling Station Management System
-- MySQL Database Schema & Initial Seed Data
-- ============================================================

CREATE DATABASE IF NOT EXISTS `aquapure`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `aquapure`;

-- 1. Users (Customers & Administrators)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `phone` VARCHAR(30) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Customer Addresses
CREATE TABLE IF NOT EXISTS `customer_addresses` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `label` VARCHAR(60) NOT NULL DEFAULT 'Home',
  `street_address` VARCHAR(255) NOT NULL,
  `barangay` VARCHAR(100) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `landmark` VARCHAR(150) DEFAULT NULL,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Products (Mineral Water & Containers)
CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `slug` VARCHAR(160) NOT NULL UNIQUE,
  `category` ENUM('Refill', 'New Container', 'Bottled Water', 'Accessories') NOT NULL DEFAULT 'Refill',
  `volume_label` VARCHAR(50) NOT NULL,
  `description` TEXT NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `stock_quantity` INT NOT NULL DEFAULT 0,
  `low_stock_threshold` INT NOT NULL DEFAULT 15,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Promotions (Discount Codes)
CREATE TABLE IF NOT EXISTS `promotions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `description` VARCHAR(255) NOT NULL,
  `discount_type` ENUM('percentage', 'fixed') NOT NULL DEFAULT 'percentage',
  `discount_value` DECIMAL(10, 2) NOT NULL,
  `min_order_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `expires_at` DATETIME DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Orders
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `order_number` VARCHAR(30) NOT NULL UNIQUE,
  `user_id` INT UNSIGNED NOT NULL,
  `fulfillment_type` ENUM('delivery', 'pickup') NOT NULL DEFAULT 'delivery',
  `delivery_address` TEXT DEFAULT NULL,
  `contact_name` VARCHAR(120) NOT NULL,
  `contact_phone` VARCHAR(30) NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `payment_method` ENUM('cash') NOT NULL DEFAULT 'cash',
  `promotion_id` INT UNSIGNED DEFAULT NULL,
  `promo_code` VARCHAR(50) DEFAULT NULL,
  `subtotal` DECIMAL(10, 2) NOT NULL,
  `discount_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `delivery_fee` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(10, 2) NOT NULL,
  `status` ENUM(
    'Pending',
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Ready for Pickup',
    'Completed',
    'Cancelled',
    'Rejected'
  ) NOT NULL DEFAULT 'Pending',
  `inventory_deducted` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_orders_promotion` FOREIGN KEY (`promotion_id`) REFERENCES `promotions`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 6. Order Items
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `product_name` VARCHAR(150) NOT NULL,
  `unit_price` DECIMAL(10, 2) NOT NULL,
  `quantity` INT UNSIGNED NOT NULL,
  `line_total` DECIMAL(10, 2) NOT NULL,
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. Order Status History
CREATE TABLE IF NOT EXISTS `order_status_history` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT UNSIGNED NOT NULL,
  `status` VARCHAR(40) NOT NULL,
  `remarks` VARCHAR(255) DEFAULT NULL,
  `changed_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_status_history_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_status_history_user` FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 8. Inventory Movements
CREATE TABLE IF NOT EXISTS `inventory_movements` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `product_id` INT UNSIGNED NOT NULL,
  `movement_type` ENUM('stock_in', 'stock_out', 'order_deduction', 'order_restoration', 'adjustment') NOT NULL,
  `quantity_change` INT NOT NULL,
  `previous_stock` INT NOT NULL,
  `new_stock` INT NOT NULL,
  `reference_order_id` INT UNSIGNED DEFAULT NULL,
  `reason` VARCHAR(255) NOT NULL,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_inv_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_inv_order` FOREIGN KEY (`reference_order_id`) REFERENCES `orders`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_inv_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 9. Feedback & Ratings
CREATE TABLE IF NOT EXISTS `feedback` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `order_id` INT UNSIGNED DEFAULT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `comment` TEXT NOT NULL,
  `admin_reply` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_feedback_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_feedback_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 10. SMS Notification Logs
CREATE TABLE IF NOT EXISTS `notification_logs` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT UNSIGNED DEFAULT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `recipient_phone` VARCHAR(30) NOT NULL,
  `event_type` VARCHAR(60) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('sent', 'failed', 'simulated') NOT NULL DEFAULT 'simulated',
  `provider_response` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_notif_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. Station Settings (Optional key-value store for Admin Settings)
CREATE TABLE IF NOT EXISTS `station_settings` (
  `setting_key` VARCHAR(80) PRIMARY KEY,
  `setting_value` VARCHAR(255) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- SEED DATA (Initial Development & Testing)
-- Password for both demo accounts: "Password123!"
-- ============================================================

INSERT INTO `users` (`full_name`, `email`, `phone`, `password_hash`, `role`, `is_active`) VALUES
('AquaPure Admin', 'admin@aquapure.local', '+639171234567', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 1),
('Maria Santos', 'maria@example.com', '+639181112233', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', 1),
('Juan Dela Cruz', 'juan@example.com', '+639194445566', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', 1);

-- Note: The above bcrypt hash is the standard Laravel/PHP password_hash for "password".
-- Let's also allow our auth seed or README to note demo credentials:
-- Admin: admin@aquapure.local / password
-- Customer: maria@example.com / password

INSERT INTO `customer_addresses` (`user_id`, `label`, `street_address`, `barangay`, `city`, `landmark`, `is_default`) VALUES
(2, 'Home', '42 Sampaguita St.', 'Brgy. San Antonio', 'Makati City', 'Near Blue Gate Bakery', 1),
(3, 'Home', '18 Rizal Ave.', 'Brgy. Poblacion', 'Mandaluyong City', 'Beside City Pharmacy', 1);

INSERT INTO `products` (`name`, `slug`, `category`, `volume_label`, `description`, `price`, `stock_quantity`, `low_stock_threshold`, `image_url`, `is_available`) VALUES
('Purified Mineral Water Refill (5-Gallon)', 'purified-mineral-water-refill-5-gallon', 'Refill', '5 Gallons (18.9L)', '21-stage reverse osmosis and UV-sterilized purified mineral water refill for your clean 5-gallon container.', 35.00, 120, 20, 'gallon-round', 1),
('Alkaline Mineral Water Refill (5-Gallon)', 'alkaline-mineral-water-refill-5-gallon', 'Refill', '5 Gallons (18.9L)', 'pH-balanced 8.5+ alkaline mineral water enriched with essential electrolytes for daily hydration.', 50.00, 85, 15, 'gallon-alkaline', 1),
('Slim Container with Faucet Refill (5-Gallon)', 'slim-container-faucet-refill-5-gallon', 'Refill', '5 Gallons (18.9L)', 'Purified mineral water refill for slim-type rectangular containers with built-in dispenser faucet.', 35.00, 95, 20, 'gallon-slim', 1),
('Brand New 5-Gallon Round Container + Water', 'brand-new-5-gallon-round-container-water', 'New Container', '5 Gallons (18.9L)', 'Food-grade polycarbonate 5-gallon round dispenser bottle pre-filled with AquaPure purified mineral water.', 220.00, 30, 10, 'new-round', 1),
('Brand New 5-Gallon Slim Container + Water', 'brand-new-5-gallon-slim-container-water', 'New Container', '5 Gallons (18.9L)', 'BPA-free 5-gallon slim container with ergonomic handle and faucet, pre-filled with purified mineral water.', 240.00, 12, 10, 'new-slim', 1),
('AquaPure Bottled Mineral Water (500ml x 24)', 'aquapure-bottled-water-500ml-case', 'Bottled Water', '24 x 500ml Case', 'Convenient 500ml sealed mineral water bottles ideal for events, offices, and travel.', 280.00, 45, 10, 'bottled-case', 1);

INSERT INTO `promotions` (`code`, `description`, `discount_type`, `discount_value`, `min_order_amount`, `expires_at`, `is_active`) VALUES
('AQUA10', '10% off on orders P150 and above', 'percentage', 10.00, 150.00, '2027-12-31 23:59:59', 1),
('WELCOME20', 'P20 off your first water delivery', 'fixed', 20.00, 100.00, '2027-12-31 23:59:59', 1),
('BULK50', 'P50 off on bulk orders P500+', 'fixed', 50.00, 500.00, '2027-12-31 23:59:59', 1);

INSERT INTO `orders` (`order_number`, `user_id`, `fulfillment_type`, `delivery_address`, `contact_name`, `contact_phone`, `notes`, `payment_method`, `promotion_id`, `promo_code`, `subtotal`, `discount_amount`, `delivery_fee`, `total_amount`, `status`, `inventory_deducted`, `created_at`) VALUES
('AQP-20261210-001', 2, 'delivery', '42 Sampaguita St., Brgy. San Antonio, Makati City (Near Blue Gate Bakery)', 'Maria Santos', '+639181112233', 'Please ring the doorbell twice.', 'cash', 1, 'AQUA10', 175.00, 17.50, 20.00, 177.50, 'Completed', 1, DATE_SUB(NOW(), INTERVAL 4 DAY)),
('AQP-20261213-002', 3, 'pickup', NULL, 'Juan Dela Cruz', '+639194445566', 'Will pick up around 3 PM.', 'cash', NULL, NULL, 100.00, 0.00, 0.00, 100.00, 'Ready for Pickup', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
('AQP-20261215-003', 2, 'delivery', '42 Sampaguita St., Brgy. San Antonio, Makati City (Near Blue Gate Bakery)', 'Maria Santos', '+639181112233', 'Leave at guardhouse if unavailable.', 'cash', NULL, NULL, 140.00, 0.00, 20.00, 160.00, 'Pending', 0, NOW());

INSERT INTO `order_items` (`order_id`, `product_id`, `product_name`, `unit_price`, `quantity`, `line_total`) VALUES
(1, 1, 'Purified Mineral Water Refill (5-Gallon)', 35.00, 5, 175.00),
(2, 2, 'Alkaline Mineral Water Refill (5-Gallon)', 50.00, 2, 100.00),
(3, 1, 'Purified Mineral Water Refill (5-Gallon)', 35.00, 4, 140.00);

INSERT INTO `order_status_history` (`order_id`, `status`, `remarks`, `changed_by`, `created_at`) VALUES
(1, 'Pending', 'Order placed by customer.', 2, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(1, 'Confirmed', 'Order confirmed by station.', 1, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(1, 'Preparing', 'Gallons sanitized and refilled.', 1, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(1, 'Out for Delivery', 'Rider dispatched.', 1, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(1, 'Completed', 'Delivered and paid in cash.', 1, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(2, 'Pending', 'Order placed by customer.', 3, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'Confirmed', 'Order confirmed.', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'Ready for Pickup', 'Ready at AquaPure counter.', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(3, 'Pending', 'Order placed by customer.', 2, NOW());

INSERT INTO `inventory_movements` (`product_id`, `movement_type`, `quantity_change`, `previous_stock`, `new_stock`, `reference_order_id`, `reason`, `created_by`, `created_at`) VALUES
(1, 'stock_in', 125, 0, 125, NULL, 'Initial station stock', 1, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(1, 'order_deduction', -5, 125, 120, 1, 'Order AQP-20261210-001 confirmed', 1, DATE_SUB(NOW(), INTERVAL 4 DAY)),
(2, 'stock_in', 87, 0, 87, NULL, 'Initial alkaline tank stock', 1, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(2, 'order_deduction', -2, 87, 85, 2, 'Order AQP-20261213-002 confirmed', 1, DATE_SUB(NOW(), INTERVAL 1 DAY));

INSERT INTO `feedback` (`user_id`, `order_id`, `rating`, `comment`, `admin_reply`, `created_at`) VALUES
(2, 1, 5, 'Super clean taste and very fast delivery! The rider was polite and gallons were sealed properly.', 'Thank you for trusting AquaPure, Maria!', DATE_SUB(NOW(), INTERVAL 3 DAY));

INSERT INTO `notification_logs` (`order_id`, `user_id`, `recipient_phone`, `event_type`, `message`, `status`, `provider_response`, `created_at`) VALUES
(1, 2, '+639181112233', 'Completed', 'AquaPure: Your order AQP-20261210-001 has been completed. Thank you for choosing Clean Water, Delivered to Your Door!', 'simulated', 'SMS_API_KEY not configured; logged locally.', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(2, 3, '+639194445566', 'Ready for Pickup', 'AquaPure: Good news! Order AQP-20261213-002 is now Ready for Pickup at our station.', 'simulated', 'SMS_API_KEY not configured; logged locally.', DATE_SUB(NOW(), INTERVAL 1 DAY));

INSERT INTO `station_settings` (`setting_key`, `setting_value`) VALUES
('station_name', 'AquaPure Mineral Water Refilling Station'),
('station_phone', '+639171234567'),
('station_address', '123 Crystal Spring Ave., Brgy. San Antonio, Makati City'),
('operating_hours', 'Mon - Sun: 7:00 AM - 8:00 PM'),
('delivery_fee', '20.00'),
('free_delivery_threshold', '300.00'),
('sms_enabled', '1');
