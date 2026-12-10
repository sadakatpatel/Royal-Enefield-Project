-- Royal Enfield Showroom Database Schema
-- Run this in MySQL to create the database structure

CREATE DATABASE IF NOT EXISTS royal_enfield CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE royal_enfield;

-- Bikes table
CREATE TABLE IF NOT EXISTS bikes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    model VARCHAR(50) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    engine_cc INT NOT NULL,
    mileage VARCHAR(20),
    color_options JSON,
    description TEXT,
    image_url VARCHAR(255),
    model_3d_url VARCHAR(255),
    rating DECIMAL(2,1) DEFAULT 4.8,
    review_count INT DEFAULT 0,
    feedback TEXT,
    is_featured BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_featured (is_featured),
    INDEX idx_model (model)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Test rides table
CREATE TABLE IF NOT EXISTS test_rides (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bike_id INT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    preferred_date DATE NOT NULL,
    preferred_time TIME NOT NULL,
    message TEXT,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_date (preferred_date),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contact messages table
CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    subject VARCHAR(200),
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_read (is_read),
    INDEX idx_created (created_at),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Admin users table
CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    role ENUM('admin', 'manager') DEFAULT 'admin',
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Gallery images table
CREATE TABLE IF NOT EXISTS gallery_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100),
    image_url VARCHAR(255) NOT NULL,
    category VARCHAR(50),
    display_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default admin user (password: admin123 - change in production!)
INSERT INTO admin_users (username, password_hash, email, role) VALUES 
('admin', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'admin@royalenfield-showroom.com', 'admin')
ON DUPLICATE KEY UPDATE username=username;

-- Insert sample bikes
INSERT INTO bikes (name, model, price, engine_cc, mileage, color_options, description, image_url, model_3d_url, is_featured) VALUES
('Classic 350', 'Classic 350', 193080, 349, '41 kmpl', 
 '["Chrome Black", "Chrome Red", "Dark Stealth Black", "Dark Gunmetal Grey", "Halcyon Green", "Halcyon Black", "Halcyon Blue", "Signals Marsh Grey", "Signals Desert Sand"]',
 'The Classic 350 is a timeless motorcycle that combines vintage styling with modern engineering. Built on the J-platform, it offers a refined ride with a distinctive thump.',
 '/static/images/classic350.jpg', '/static/models/classic350.glb', TRUE),

('Bullet 350', 'Bullet 350', 173562, 349, '37 kmpl',
 '["Black Gold", "Standard Black", "Standard Maroon", "Forest Green", "Regal Red"]',
 'The legendary Bullet 350 continues its legacy with the new J-series engine. Iconic design meets refined performance.',
 '/static/images/bullet350.jpg', '/static/models/bullet350.glb', TRUE),

('Hunter 350', 'Hunter 350', 149900, 349, '36 kmpl',
 '["Factory Black", "Factory Silver", "Rebel Black", "Rebel Blue", "Rebel Red", "Dapper White", "Dapper Ash", "Dapper Grey"]',
 'The Hunter 350 is a modern roadster built for the city. Lightweight, agile, and packed with character.',
 '/static/images/hunter350.jpg', '/static/models/hunter350.glb', TRUE);

-- Insert sample gallery images
INSERT INTO gallery_images (title, image_url, category, display_order) VALUES
('Classic 350 Chrome Black', '/static/images/gallery/classic350-chrome-black.jpg', 'bikes', 1),
('Bullet 350 Forest Green', '/static/images/gallery/bullet350-forest-green.jpg', 'bikes', 2),
('Hunter 350 Rebel Blue', '/static/images/gallery/hunter350-rebel-blue.jpg', 'bikes', 3),
('Showroom Interior', '/static/images/gallery/showroom-interior.jpg', 'showroom', 4),
('Himalayan Odyssey 2024', '/static/images/gallery/himalayan-odyssey.jpg', 'events', 5),
('Rider Meetup Bangalore', '/static/images/gallery/rider-meetup.jpg', 'events', 6),
('Classic Lifestyle', '/static/images/gallery/lifestyle-classic.jpg', 'lifestyle', 7),
('Bullet Heritage', '/static/images/gallery/bullet-heritage.jpg', 'lifestyle', 8);

-- Create views for common queries
CREATE OR REPLACE VIEW featured_bikes AS
SELECT * FROM bikes WHERE is_featured = TRUE ORDER BY created_at DESC;

CREATE OR REPLACE VIEW pending_test_rides AS
SELECT tr.*, b.name as bike_name, b.model as bike_model
FROM test_rides tr
LEFT JOIN bikes b ON tr.bike_id = b.id
WHERE tr.status = 'pending'
ORDER BY tr.created_at DESC;

CREATE OR REPLACE VIEW unread_messages AS
SELECT * FROM contact_messages WHERE is_read = FALSE ORDER BY created_at DESC;

-- Stored procedures
DELIMITER //

CREATE PROCEDURE GetBikeDetails(IN bike_id INT)
BEGIN
    SELECT * FROM bikes WHERE id = bike_id;
END //

CREATE PROCEDURE GetTestRidesByStatus(IN ride_status VARCHAR(20))
BEGIN
    SELECT tr.*, b.name as bike_name, b.model as bike_model
    FROM test_rides tr
    LEFT JOIN bikes b ON tr.bike_id = b.id
    WHERE tr.status = ride_status
    ORDER BY tr.created_at DESC;
END //

CREATE PROCEDURE MarkMessageAsRead(IN msg_id INT)
BEGIN
    UPDATE contact_messages SET is_read = TRUE WHERE id = msg_id;
END //

DELIMITER ;