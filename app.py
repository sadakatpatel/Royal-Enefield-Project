from flask import Flask, render_template, request, redirect, url_for, flash, session, jsonify
from config import config
import os
from database import get_db_connection, init_db, seed_bikes
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
import json
from datetime import datetime

app = Flask(__name__)
app.config.from_object(config[os.environ.get('FLASK_ENV', 'default')])

MODEL_DETAILS = {
    'Classic 350': {
        'category': 'classic',
        'tagline': 'Timeless character, refined for today',
        'purpose': ['heritage', 'touring'],
        'variants': [
            {'name': 'Classic 350', 'price_offset': 0, 'label': 'Essential'},
            {'name': 'Classic 350 Dual Channel', 'price_offset': 9000, 'label': 'Premium'},
            {'name': 'Classic 350 Chrome', 'price_offset': 16000, 'label': 'Chrome'}
        ],
        'specs': {
            'power': '20.2 bhp',
            'torque': '27 Nm',
            'weight': '195 kg',
            'seat_height': '805 mm',
            'tank': '13 litres',
            'brakes': 'Disc / Disc, Dual ABS'
        },
        'gallery': [
            'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/signature-white/signature-white1.png',
            'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/emerald/emerald1.png',
            'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/stealth-black/stealth-black1.png'
        ],
        'frame_prefix': 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/signature-white/signature-white',
        'frame_suffix': '.png',
        'frame_start': 1,
        'frame_pad': 0,
        'frame_count': 36
    },
    'Bullet 350': {
        'category': 'bullet',
        'tagline': 'The original road presence',
        'purpose': ['heritage', 'touring'],
        'variants': [
            {'name': 'Bullet 350', 'price_offset': 0, 'label': 'Standard'},
            {'name': 'Bullet 350 Military', 'price_offset': 6500, 'label': 'Military'},
            {'name': 'Bullet 350 Black Gold', 'price_offset': 14000, 'label': 'Black Gold'}
        ],
        'specs': {
            'power': '20.2 bhp',
            'torque': '27 Nm',
            'weight': '195 kg',
            'seat_height': '800 mm',
            'tank': '13 litres',
            'brakes': 'Disc / Drum, ABS'
        },
        'gallery': [
            'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/black-gold/black-gold-000.webp',
            'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/standard-maroon/standard-maroon-000.webp',
            'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/the-standard-black/the-standard-black-0000.webp'
        ],
        'frame_prefix': 'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/black-gold/black-gold-',
        'frame_suffix': '.webp',
        'frame_start': 0,
        'frame_pad': 3,
        'frame_count': 36
    },
    'Hunter 350': {
        'category': 'hunter',
        'tagline': 'Compact energy for the city',
        'purpose': ['city', 'daily'],
        'variants': [
            {'name': 'Hunter 350', 'price_offset': 0, 'label': 'Metro'},
            {'name': 'Hunter 350 Rebel', 'price_offset': 8500, 'label': 'Rebel'},
            {'name': 'Hunter 350 Dapper', 'price_offset': 15000, 'label': 'Dapper'}
        ],
        'specs': {
            'power': '20.2 bhp',
            'torque': '27 Nm',
            'weight': '181 kg',
            'seat_height': '790 mm',
            'tank': '13 litres',
            'brakes': 'Disc / Disc, Dual ABS'
        },
        'gallery': [
            'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/factory-black/factory-black1.png',
            'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/rebel-blue/rebel-blue1.png',
            'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/dapper-grey/dappergrey1.png'
        ],
        'frame_prefix': 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/factory-black/factory-black',
        'frame_suffix': '.png',
        'frame_start': 1,
        'frame_pad': 0,
        'frame_count': 36
    }
}

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'admin_id' not in session:
            return redirect(url_for('admin_login', next=request.url))
        return f(*args, **kwargs)
    return decorated_function

@app.route('/')
def index():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM bikes WHERE is_featured = TRUE ORDER BY created_at DESC LIMIT 3")
    featured_bikes = cursor.fetchall()
    cursor.close()
    conn.close()
    return render_template('index.html', featured_bikes=featured_bikes)

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/models')
def models():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM bikes ORDER BY created_at DESC")
    bikes = cursor.fetchall()
    cursor.close()
    conn.close()
    return render_template('models.html', bikes=bikes, model_details=MODEL_DETAILS)

@app.route('/bike/<int:bike_id>')
def bike_details(bike_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM bikes WHERE id = %s", (bike_id,))
    bike = cursor.fetchone()
    cursor.execute("SELECT id, name, model, image_url, price FROM bikes WHERE id != %s ORDER BY name", (bike_id,))
    related_bikes = cursor.fetchall()
    cursor.close()
    conn.close()
    
    if not bike:
        flash('Bike not found', 'error')
        return redirect(url_for('models'))
    
    bike['color_options'] = json.loads(bike['color_options']) if bike['color_options'] else []
    details = MODEL_DETAILS.get(bike['name'], {})
    return render_template(
        'bike_details.html',
        bike=bike,
        details=details,
        related_bikes=related_bikes
    )

@app.route('/gallery')
def gallery():
    model_collection = [
        {'name': 'Classic 350', 'series': '350cc Series', 'image_url': '/static/images/gallery/models/converted/classic-350.png', 'colours': [('Signature White', '#ecebe6', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/signature-white/signature-white1.png'), ('Emerald', '#2f5c43', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/emerald/emerald1.png'), ('Stealth Black', '#171717', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/new-classic-350/revamp/colors/stealth-black/stealth-black1.png')]},
        {'name': 'Bullet 350', 'series': '350cc Series', 'image_url': '/static/images/gallery/models/converted/bullet-350.png', 'colours': [('Black Gold', '#151515', 'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/black-gold/black-gold-000.webp'), ('Standard Maroon', '#7a2828', 'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/standard-maroon/standard-maroon-000.webp'), ('Standard Black', '#242424', 'https://www.royalenfield.com/content/dam/royal-enfield/bullet/colours/the-standard-black/the-standard-black-0000.webp')]},
        {'name': 'Hunter 350', 'series': '350cc Series', 'image_url': '/static/images/gallery/models/converted/hunter-350.png', 'colours': [('Factory Black', '#181818', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/factory-black/factory-black1.png'), ('Rebel Blue', '#35658a', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/rebel-blue/rebel-blue1.png'), ('Dapper Grey', '#777978', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/hunter/colors/dapper-grey/dappergrey1.png')]},
        {'name': 'Meteor 350', 'series': '350cc Series', 'image_url': '/static/images/gallery/models/converted/meteor-350.png', 'colours': [('Supernova Halycon Black', '#151515', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/meteor/product-shots/supernova-halycon-black/supernova-halycon-black1.png'), ('Aurora Petrol Green', '#355247', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/meteor/product-shots/aurora-petrol-green/aurora-petrol-green1.png'), ('Stellar Marine Blue', '#345670', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/meteor/product-shots/stellar-marine-blue/stellar-marine-blue1.png')]},
        {'name': 'Goan Classic 350', 'series': '350cc Series', 'image_url': '/static/images/gallery/models/converted/goan-classic-350.png', 'colours': [('Purple Haze', '#644a70', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/goan-classic-350/colours/360-view/purple-haze/purple-haze1.png'), ('Shack Black', '#181818', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/goan-classic-350/colours/360-view/shack-black/shack-black1.png'), ('Trip Teal', '#355640', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/goan-classic-350/colours/360-view/trip-teal/trip-teal1.png')]},
        {'name': 'Scram 440', 'series': '440cc Series', 'image_url': '/static/images/gallery/models/converted/scram-440.png', 'colours': [('Trail Green', '#3f5d48', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/scram-440/colours/product-shots/new/trail-green/trail-green1.png'), ('Flash Blue', '#345670', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/scram-440/colours/product-shots/new/flash-blue/flash-blue1.png'), ('Flash Grey', '#777978', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/scram-440/colours/product-shots/new/flash-grey/flash-grey1.png')]},
        {'name': 'Himalayan 440', 'series': '440cc Series', 'image_url': '/static/images/gallery/models/converted/himalayan-440.png', 'colours': [('Mustang Brown', '#765744', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-440/colour/360-images/mustang-brown/mustang-brown1.png'), ('Sela Black', '#202020', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-440/colour/360-images/sela-black/sela-black1.png'), ('Nelong White', '#d9d8d2', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-440/colour/360-images/nelong-white/nelong-white1.png')]},
        {'name': 'Himalayan 450', 'series': '450cc Series', 'image_url': '/static/images/gallery/models/converted/himalayan-450.png', 'colours': [('Kaza Brown', '#765744', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-450/colours/kaza-brown/kaza-brown1.png'), ('Slate Poppy Blue', '#4d6e8a', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-450/colours/slate-poppy-blue/slate-poppy-blue1.png'), ('Hanle Black', '#202020', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-450/colours/hanle-black/hanle-black1.png')]},
        {'name': 'Guerrilla 450', 'series': '450cc Series', 'image_url': '/static/images/gallery/models/converted/guerrilla-450.png', 'colours': [('Apex Red', '#9d302e', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/guerrilla-450/new/product-shots/apex-red/apex-red1.png'), ('Shadow Ash', '#777978', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/guerrilla-450/new/product-shots/shadow-ash/shadow-ash1.png'), ('Peix Bronze', '#8a6a49', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/guerrilla-450/new/product-shots/peix-bronze/peix-bronze1.png')]},
        {'name': 'Interceptor 650', 'series': '650cc Series', 'image_url': '/static/images/gallery/models/converted/interceptor-650.png', 'colours': [('Canyon Red', '#9a332f', 'https://www.royalenfield.com/content/dam/royal-enfield/india/motorcycles/interceptor/new/colours/studio-shots/canyon-red/canyon_red_000.png'), ('Sunset Strip', '#c3a85c', 'https://www.royalenfield.com/content/dam/royal-enfield/india/motorcycles/interceptor/new/colours/studio-shots/sunset-strip/sunset_strip_000.png'), ('Black Ray', '#171717', 'https://www.royalenfield.com/content/dam/royal-enfield/india/motorcycles/interceptor/new/colours/studio-shots/black-ray/black_ray_000.png')]},
        {'name': 'Continental GT 650', 'series': '650cc Series', 'image_url': '/static/images/gallery/models/converted/continental-gt-650.png', 'colours': [('Rocker Red', '#92312e', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/continental-gt/revamp/color/360-images/rocker-red/rocker-red1.png'), ('British Racing Green', '#29483b', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/continental-gt/revamp/color/360-images/british-racing-green/british-racing-green1.png'), ('Mr Clean', '#e8e6df', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/continental-gt/revamp/color/360-images/mr-clean/mr-clean1.png')]},
        {'name': 'Super Meteor 650', 'series': '650cc Series', 'image_url': '/static/images/gallery/models/converted/super-meteor-650.png', 'colours': [('Celestial Red', '#9d3431', 'https://www.royalenfield.com/content/dam/royal-enfield/super-meteor-650/motorcycles/colors/studio-shots/celestial-red/new/celestial_red_000.webp'), ('Astral Black', '#191919', 'https://www.royalenfield.com/content/dam/royal-enfield/super-meteor-650/motorcycles/colors/studio-shots/astral-black/new/astral_black_000.webp'), ('Interstellar Green', '#31534a', 'https://www.royalenfield.com/content/dam/royal-enfield/super-meteor-650/motorcycles/colors/studio-shots/interstellar-green/new/interstellar_green_000.webp')]},
        {'name': 'Shotgun 650', 'series': '650cc Series', 'image_url': '/static/images/gallery/models/converted/shotgun-650.png', 'colours': [('Plasma Blue', '#3a5e7a', 'https://www.royalenfield.com/content/dam/royal-enfield/shotgun-650/colors/plasma-blue/plasma-blue-000.webp'), ('Stencil White', '#e8e6df', 'https://www.royalenfield.com/content/dam/royal-enfield/shotgun-650/colors/stencil-white/stencil-white-000.png'), ('Sheet Metal Grey', '#777b7c', 'https://www.royalenfield.com/content/dam/royal-enfield/shotgun-650/colors/sheet-metal-grey/metal-grey-000.png')]},
        {'name': 'Bear 650', 'series': '650cc Series', 'image_url': '/static/images/gallery/models/converted/bear-650.png', 'colours': [('Wild Honey', '#c9b27c', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/bear-650/colors/product-shots/new/wild-honey/wild-honey1.png'), ('Golden Shadow', '#8b754c', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/bear-650/colors/product-shots/new/golden-shadow-black/golden-shadow-black1.png'), ('Boardwalk White', '#e8e6df', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/bear-650/colors/product-shots/new/boardwalk-white/boardwalk-white1.png')]},
        {'name': 'Classic 650', 'series': '650cc Series', 'image_url': '/static/images/gallery/models/converted/classic-650.png', 'colours': [('Vallam Red', '#8f3230', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/classic-650/colors/new/vallam-red/vallum-red1.png'), ('Bruntingthorpe Blue', '#385169', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/classic-650/colors/new/bruntingthorpe-blue/bruntingthorpe-blue1.png'), ('Teal', '#35696a', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/classic-650/colors/new/teal/teal1.png')]},
        {'name': 'Bullet 650', 'series': '650cc Series', 'image_url': '/static/images/gallery/models/converted/bullet-650.png', 'colours': [('Cannon Black', '#171717', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/bullet-650/varients/cannon-black/canon-black1.png'), ('Battleship Blue', '#385169', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/bullet-650/varients/battleship-blue/battleship-blue1.png')]},
        {'name': 'Himalayan 750', 'series': 'Upcoming Model', 'image_url': '/static/images/gallery/models/converted/himalayan-750.png', 'colours': [('Siberia White', '#deded8', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-750/colours/product-shots/siberia-white/siberia-white1.png'), ('Viking Bronze', '#765744', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-750/colours/product-shots/viking-bronze/viking-bronze1.png'), ('Tectonic Black', '#202020', 'https://www.royalenfield.com/content/dam/royal-enfield/motorcycles/himalayan-750/colours/product-shots/tectonic-black/tectonic-black1.png')]},
        {'name': 'Flying Flea C6', 'series': 'Electric Motorcycle', 'image_url': '/static/images/gallery/models/converted/flying-flea-c6.png', 'colours': [('Dual Flea Green', '#355247', 'https://www.royalenfield.com/content/dam/flying-flea/c6-product-page/desktop/image/dual-flea-green.png'), ('Dual Black', '#181818', 'https://www.royalenfield.com/content/dam/flying-flea/c6-product-page/desktop/image/dual-black.png'), ('Dual Para White', '#e9e8e2', 'https://www.royalenfield.com/content/dam/flying-flea/c6-product-page/desktop/image/dual-para-white.png')]}
    ]
    gallery_items = [
        {'title': 'Classic 350 — Road Profile', 'category': 'bikes', 'section': 'collection', 'image_url': '/static/images/gallery/bikes/classic-1.jpg', 'size': 'wide'},
        {'title': 'Classic 350 — Heritage Detail', 'category': 'bikes', 'section': 'collection', 'image_url': '/static/images/gallery/bikes/classic-2.jpg', 'size': 'tall'},
        {'title': 'Classic 350 — Evening Ride', 'category': 'bikes', 'section': 'collection', 'image_url': '/static/images/gallery/bikes/classic-3.jpg', 'size': 'standard'},
        {'title': 'Classic 350 — Crafted Lines', 'category': 'bikes', 'section': 'collection', 'image_url': '/static/images/gallery/bikes/classic-4.jpg', 'size': 'standard'},
        {'title': 'Classic 350 — Final Detail', 'category': 'bikes', 'section': 'collection', 'image_url': '/static/images/gallery/bikes/classic-5.jpg', 'size': 'wide'},
        {'title': 'Front View', 'category': 'bikes', 'section': 'photography', 'image_url': '/static/images/gallery/bikes/view-18.png', 'size': 'standard'},
        {'title': 'Side View', 'category': 'bikes', 'section': 'photography', 'image_url': '/static/images/gallery/bikes/view-1.png', 'size': 'standard'},
        {'title': 'Rear View', 'category': 'bikes', 'section': 'photography', 'image_url': '/static/images/gallery/bikes/view-9.png', 'size': 'standard'},
        {'title': 'Engine Detail', 'category': 'bikes', 'section': 'photography', 'image_url': '/static/images/gallery/bikes/engine.png', 'size': 'standard'},
        {'title': 'Royal Enfield Gymkhana', 'category': 'adventures', 'section': 'adventure', 'image_url': '/static/images/gallery/adventure/adventure-1.jpg', 'size': 'wide'},
        {'title': 'Wandering Sombarais', 'category': 'adventures', 'section': 'adventure', 'image_url': '/static/images/gallery/adventure/adventure-2.jpg', 'size': 'standard'},
        {'title': 'Rides & Events', 'category': 'adventures', 'section': 'adventure', 'image_url': '/static/images/gallery/adventure/adventure-3.jpg', 'size': 'tall'},
        {'title': 'Rental Rides', 'category': 'adventures', 'section': 'adventure', 'image_url': '/static/images/gallery/adventure/adventure-4.jpg', 'size': 'standard'},
        {'title': 'Royal Enfield Showroom', 'category': 'showroom', 'section': 'showroom', 'image_url': '/static/images/gallery/shared/shared-1.jpg', 'size': 'wide'},
        {'title': 'The Premium Showroom Experience', 'category': 'showroom', 'section': 'showroom', 'image_url': '/static/images/gallery/shared/shared-2.jpg', 'size': 'tall'},
        {'title': 'Made Like a Gun', 'category': 'showroom', 'section': 'showroom', 'image_url': '/static/images/gallery/shared/shared-3.jpg', 'size': 'standard'},
        {'title': 'Signature White', 'category': 'colours', 'section': 'colours', 'image_url': '/static/images/gallery/colours/colour-1.jpg', 'size': 'standard'},
        {'title': 'Emerald Green', 'category': 'colours', 'section': 'colours', 'image_url': '/static/images/gallery/colours/colour-2.jpg', 'size': 'standard'},
        {'title': 'Stealth Black', 'category': 'colours', 'section': 'colours', 'image_url': '/static/images/gallery/colours/colour-3.jpg', 'size': 'standard'}
    ]
    videos = [
        {
            'title': 'The Art of Sliding',
            'subtitle': 'Royal Enfield Slide School',
            'category': 'videos',
            'image_url': '/static/images/gallery/videos/video-1.jpg',
            'video_url': 'https://www.youtube.com/embed/KINuwsH2xkc?autoplay=1&rel=0'
        },
        {
            'title': 'Yokohama Hot Rod Custom Show 2026',
            'subtitle': 'Royal Enfield custom culture',
            'category': 'videos',
            'image_url': '/static/images/gallery/videos/video-2.jpg',
            'video_url': 'https://www.youtube.com/embed/txptW9a7ubo?autoplay=1&rel=0'
        },
        {
            'title': 'Kochi, The Streets Were Yours',
            'subtitle': 'HunterHood city story',
            'category': 'videos',
            'image_url': '/static/images/gallery/videos/video-3.jpg',
            'video_url': 'https://www.youtube.com/embed/VYlLvJKM7Uk?autoplay=1&rel=0'
        }
    ]
    return render_template(
        'gallery.html',
        gallery_items=gallery_items,
        model_collection=model_collection,
        videos=videos
    )

@app.route('/contact', methods=['GET', 'POST'])
def contact():
    if request.method == 'POST':
        name = request.form.get('name')
        email = request.form.get('email')
        phone = request.form.get('phone')
        subject = request.form.get('subject')
        message = request.form.get('message')
        
        if not all([name, email, message]):
            flash('Please fill all required fields', 'error')
        else:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO contact_messages (name, email, phone, subject, message)
                VALUES (%s, %s, %s, %s, %s)
            """, (name, email, phone, subject, message))
            conn.commit()
            cursor.close()
            conn.close()
            flash('Message sent successfully! We will get back to you soon.', 'success')
            return redirect(url_for('contact'))
    
    return render_template('contact.html')

@app.route('/test-ride', methods=['GET', 'POST'])
def test_ride():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id, name, model FROM bikes ORDER BY name")
    bikes = cursor.fetchall()
    
    if request.method == 'POST':
        bike_id = request.form.get('bike_id')
        name = request.form.get('name')
        email = request.form.get('email')
        phone = request.form.get('phone')
        preferred_date = request.form.get('preferred_date')
        preferred_time = request.form.get('preferred_time')
        message = request.form.get('message')
        
        if not all([bike_id, name, email, phone, preferred_date, preferred_time]):
            flash('Please fill all required fields', 'error')
        else:
            cursor.execute("""
                INSERT INTO test_rides (bike_id, name, email, phone, preferred_date, preferred_time, message)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, (bike_id, name, email, phone, preferred_date, preferred_time, message))
            conn.commit()
            flash('Test ride booked successfully! Our team will confirm your booking.', 'success')
            return redirect(url_for('test_ride'))
    
    cursor.close()
    conn.close()
    return render_template('test_ride.html', bikes=bikes)

@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM admin_users WHERE username = %s", (username,))
        admin = cursor.fetchone()
        cursor.close()
        conn.close()
        
        if admin and check_password_hash(admin['password_hash'], password):
            session['admin_id'] = admin['id']
            session['admin_username'] = admin['username']
            session['admin_role'] = admin['role']
            next_page = request.args.get('next')
            return redirect(next_page or url_for('admin_dashboard'))
        else:
            flash('Invalid credentials', 'error')
    
    return render_template('admin/login.html')

@app.route('/admin/logout')
def admin_logout():
    session.clear()
    return redirect(url_for('admin_login'))

@app.route('/admin/dashboard')
@login_required
def admin_dashboard():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT COUNT(*) as count FROM bikes")
    bike_count = cursor.fetchone()['count']
    
    cursor.execute("SELECT COUNT(*) as count FROM test_rides WHERE status = 'pending'")
    pending_rides = cursor.fetchone()['count']
    
    cursor.execute("SELECT COUNT(*) as count FROM contact_messages WHERE is_read = FALSE")
    unread_messages = cursor.fetchone()['count']
    
    cursor.close()
    conn.close()
    
    return render_template('admin/dashboard.html', 
                         bike_count=bike_count, 
                         pending_rides=pending_rides, 
                         unread_messages=unread_messages)

@app.route('/admin/bookings')
@login_required
def admin_bookings():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT tr.*, b.name as bike_name, b.model as bike_model
        FROM test_rides tr
        LEFT JOIN bikes b ON tr.bike_id = b.id
        ORDER BY tr.created_at DESC
    """)
    bookings = cursor.fetchall()
    cursor.close()
    conn.close()
    return render_template('admin/bookings.html', bookings=bookings)

@app.route('/admin/messages')
@login_required
def admin_messages():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM contact_messages ORDER BY created_at DESC")
    messages = cursor.fetchall()
    cursor.close()
    conn.close()
    return render_template('admin/messages.html', messages=messages)

@app.route('/admin/bike/<int:bike_id>/toggle-featured', methods=['POST'])
@login_required
def toggle_featured(bike_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE bikes SET is_featured = NOT is_featured WHERE id = %s", (bike_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/bikes')
def api_bikes():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM bikes WHERE is_featured = TRUE")
    bikes = cursor.fetchall()
    for bike in bikes:
        bike['color_options'] = json.loads(bike['color_options']) if bike['color_options'] else []
    cursor.close()
    conn.close()
    return jsonify(bikes)


@app.route('/admin/booking/<int:booking_id>/status', methods=['POST'])
@login_required
def update_booking_status(booking_id):
    data = request.get_json()
    status = data.get('status')
    
    if status not in ['pending', 'confirmed', 'completed', 'cancelled']:
        return jsonify({'success': False, 'error': 'Invalid status'}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE test_rides SET status = %s WHERE id = %s", (status, booking_id))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True})


@app.route('/admin/message/<int:message_id>/read', methods=['POST'])
@login_required
def toggle_message_read(message_id):
    data = request.get_json()
    is_read = data.get('is_read', False)
    
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE contact_messages SET is_read = %s WHERE id = %s", (is_read, message_id))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True})


@app.route('/admin/message/<int:message_id>', methods=['DELETE'])
@login_required
def delete_message(message_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM contact_messages WHERE id = %s", (message_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'success': True})


@app.route('/admin/api/message/<int:message_id>')
@login_required
def api_message(message_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM contact_messages WHERE id = %s", (message_id,))
    message = cursor.fetchone()
    cursor.close()
    conn.close()
    
    if not message:
        return jsonify({'error': 'Message not found'}), 404
    
    message['created_at'] = message['created_at'].strftime('%Y-%m-%d %H:%M:%S')
    return jsonify(message)


@app.route('/admin/bikes')
@login_required
def admin_bikes():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM bikes ORDER BY created_at DESC")
    bikes = cursor.fetchall()
    cursor.close()
    conn.close()
    return render_template('admin/bikes.html', bikes=bikes)


@app.route('/admin/gallery')
@login_required
def admin_gallery():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM gallery_images ORDER BY display_order, created_at DESC")
    images = cursor.fetchall()
    cursor.close()
    conn.close()
    return render_template('admin/gallery.html', images=images)


if __name__ == '__main__':
    init_db()
    seed_bikes()
    app.run(debug=True, host='0.0.0.0', port=5000)