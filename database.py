import mysql.connector
from mysql.connector import pooling
from config import config
import os

db_config = config[os.environ.get('FLASK_ENV', 'default')]

connection_pool = pooling.MySQLConnectionPool(
    pool_name="royal_enfield_pool",
    pool_size=5,
    host=db_config.MYSQL_HOST,
    user=db_config.MYSQL_USER,
    password=db_config.MYSQL_PASSWORD,
    database=db_config.MYSQL_DB,
    port=db_config.MYSQL_PORT,
    autocommit=True
)

def get_db_connection():
    return connection_pool.get_connection()

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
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
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    required_columns = {
        'rating': 'DECIMAL(2,1) DEFAULT 4.8',
        'review_count': 'INT DEFAULT 0',
        'feedback': 'TEXT'
    }
    for column_name, column_definition in required_columns.items():
        cursor.execute("""
            SELECT COUNT(*)
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'bikes'
              AND COLUMN_NAME = %s
        """, (column_name,))
        if cursor.fetchone()[0] == 0:
            cursor.execute(
                f"ALTER TABLE bikes ADD COLUMN {column_name} {column_definition}"
            )
    
    cursor.execute("""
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
            FOREIGN KEY (bike_id) REFERENCES bikes(id) ON DELETE SET NULL
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL,
            phone VARCHAR(20),
            subject VARCHAR(200),
            message TEXT NOT NULL,
            is_read BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS admin_users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            email VARCHAR(150) UNIQUE NOT NULL,
            role ENUM('admin', 'manager') DEFAULT 'admin',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS gallery_images (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(100),
            image_url VARCHAR(255) NOT NULL,
            category VARCHAR(50),
            display_order INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.commit()
    cursor.close()
    conn.close()
    print("Database initialized successfully!")

def seed_bikes():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM bikes")
    count = cursor.fetchone()[0]
    
    bikes_data = [
            {
                'name': 'Classic 350',
                'model': 'Classic 350',
                'price': 193080,
                'engine_cc': 349,
                'mileage': '41 kmpl',
                'color_options': '["Chrome Black", "Chrome Red", "Dark Stealth Black", "Dark Gunmetal Grey", "Halcyon Green", "Halcyon Black", "Halcyon Blue", "Signals Marsh Grey", "Signals Desert Sand"]',
                'description': 'The Classic 350 is a timeless motorcycle that combines vintage styling with modern engineering. Built on the J-platform, it offers a refined ride with a distinctive thump.',
                'image_url': 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/signature-white/signature-white1.png',
                'model_3d_url': '/static/models/classic350.glb',
                'rating': 4.8,
                'review_count': 128,
                'feedback': 'Smooth J-platform ride, classic comfort and timeless styling.',
                'is_featured': True
            },
            {
                'name': 'Bullet 350',
                'model': 'Bullet 350',
                'price': 173562,
                'engine_cc': 349,
                'mileage': '37 kmpl',
                'color_options': '["Black Gold", "Standard Black", "Standard Maroon", "Forest Green", "Regal Red"]',
                'description': 'The legendary Bullet 350 continues its legacy with the new J-series engine. Iconic design meets refined performance.',
                'image_url': 'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/black-gold/black-gold-000.webp',
                'model_3d_url': '/static/models/bullet350.glb',
                'rating': 4.7,
                'review_count': 96,
                'feedback': 'Iconic road presence, familiar thump and easy everyday control.',
                'is_featured': True
            },
            {
                'name': 'Hunter 350',
                'model': 'Hunter 350',
                'price': 149900,
                'engine_cc': 349,
                'mileage': '36 kmpl',
                'color_options': '["Factory Black", "Factory Silver", "Rebel Black", "Rebel Blue", "Rebel Red", "Dapper White", "Dapper Ash", "Dapper Grey"]',
                'description': 'The Hunter 350 is a modern roadster built for the city. Lightweight, agile, and packed with character.',
                'image_url': 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/factory-black/factory-black1.png',
                'model_3d_url': '/static/models/hunter350.glb',
                'rating': 4.6,
                'review_count': 84,
                'feedback': 'Light, agile handling with a modern feel for city rides.',
                'is_featured': True
            }
        ]

    if count == 0:
        for bike in bikes_data:
            cursor.execute("""
                INSERT INTO bikes (name, model, price, engine_cc, mileage, color_options, description, image_url, model_3d_url, rating, review_count, feedback, is_featured)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (bike['name'], bike['model'], bike['price'], bike['engine_cc'], 
                  bike['mileage'], bike['color_options'], bike['description'],
                  bike['image_url'], bike['model_3d_url'], bike['rating'],
                  bike['review_count'], bike['feedback'], bike['is_featured']))
        
        conn.commit()
        print("Sample bikes seeded!")
    else:
        for bike in bikes_data:
            cursor.execute("""
                UPDATE bikes
                SET image_url = %s,
                    rating = %s,
                    review_count = %s,
                    feedback = %s
                WHERE name = %s
            """, (bike['image_url'], bike['rating'], bike['review_count'],
                  bike['feedback'], bike['name']))

        conn.commit()
        print("Bike images and feedback updated!")
    
    cursor.close()
    conn.close()