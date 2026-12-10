# Royal Enfield Showroom Website

![Royal Enfield Showroom](static/images/models/models-hero.jpg)

A little thump, a lot of character, and a whole lot of Royal Enfield magic — this project turns a regular showroom website into a premium motorcycle experience. Built with Flask and MySQL, it lets riders explore legendary models, switch colours, enjoy 360-degree views, browse a rich gallery, and book a test ride without leaving the smile behind.

From a luxury showroom homepage to detailed bike pages and a complete admin dashboard, every part is made to feel modern, easy to explore, and proudly Royal Enfield. It works smoothly on desktop and mobile, and is ready to grow into a real dealership website.

## Features

- **Frontend**: Modern, responsive design with HTML5, CSS3, and vanilla JavaScript
- **3D Animations**: Three.js powered 3D bike models (.glb format) with interactive viewers
- **Admin Panel**: Complete dashboard for managing bikes, bookings, messages, and gallery
- **Database**: MySQL with connection pooling
- **Test Ride Booking**: Full booking system with date/time selection
- **Contact Forms**: With server-side validation
- **Gallery**: Filterable photo and video gallery with modals

## Tech Stack

- **Backend**: Python 3.9+, Flask 3.0
- **Database**: MySQL 8.0+ with mysql-connector-python
- **Frontend**: HTML5, CSS3 (custom properties, Grid, Flexbox), Vanilla JS (ES6+)
- **3D**: Three.js (loaded via CDN)
- **Icons**: Inline SVG
- **Fonts**: Playfair Display (headings), Inter (body) via Google Fonts

## Project Structure

```
Royal_Enfield_Project/
├── app.py                 # Main Flask application
├── config.py              # Configuration settings
├── database.py            # Database connection and models
├── requirements.txt       # Python dependencies
├── schema.sql             # Database schema
├── .env.example           # Safe environment template
├── utils/
│   └── helpers.py         # Utility functions
├── templates/
│   ├── base.html          # Base template
│   ├── index.html         # Homepage
│   ├── about.html         # About page
│   ├── models.html        # Models listing
│   ├── bike_details.html  # Bike detail page
│   ├── gallery.html       # Gallery page
│   ├── contact.html       # Contact page
│   ├── test_ride.html     # Test ride booking
│   └── admin/
│       ├── base.html      # Admin base template
│       ├── login.html     # Admin login
│       ├── dashboard.html # Admin dashboard
│       ├── bookings.html  # Manage bookings
│       ├── messages.html  # Manage messages
│       ├── bikes.html     # Manage bikes
│       └── gallery.html   # Manage gallery
└── static/
    ├── css/
    │   ├── style.css      # Main styles
    │   ├── animation.css  # Animations
    │   ├── responsive.css # Responsive styles
    │   ├── index.css      # Homepage styles
    │   ├── bike-details.css
    │   ├── gallery.css
    │   ├── contact.css
    │   ├── test-ride.css
    │   └── admin.css      # Admin styles
    ├── js/
    │   ├── script.js          # Main site JS
    │   ├── three-scene.js     # Three.js 3D scenes
    │   ├── bike-animation.js  # Bike animations
    │   ├── gallery.js         # Gallery functionality
    │   ├── validation.js      # Form validation
    │   └── admin.js           # Admin panel JS
    ├── images/
    │   ├── logo.png
    │   ├── background.jpg
    │   ├── classic350.jpg
    │   ├── bullet350.jpg
    │   ├── hunter350.jpg
    │   └── gallery/
    └── models/
        ├── classic350.glb
        ├── bullet350.glb
        └── hunter350.glb
```

## Setup Instructions

### 1. Prerequisites

- Python 3.9 or higher
- MySQL 8.0 or higher
- Git (optional)

### 2. Clone/Navigate to Project

```bash
cd D:\Royal_Enefield_Project
```

### 3. Create Virtual Environment

```bash
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac
```

### 4. Install Dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure Database

1. Create a MySQL database:
```sql
CREATE DATABASE royal_enfield CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Copy `.env.example` to `.env` and update it with your MySQL credentials:
```env
SECRET_KEY=your-super-secret-key-change-in-production
FLASK_ENV=development

MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DB=royal_enfield
MYSQL_PORT=3306
```

3. Run the schema:
```bash
mysql -u root -p royal_enfield < schema.sql
```

### 6. Add Required Assets

Place these files in the appropriate directories:

**Images** (`static/images/`):
- `logo.png` - Royal Enfield logo
- `background.jpg` - Hero background image
- `classic350.jpg`, `bullet350.jpg`, `hunter350.jpg` - Bike images
- Gallery images in `static/images/gallery/`

**3D Models** (`static/models/`):
- `classic350.glb` - Classic 350 3D model
- `bullet350.glb` - Bullet 350 3D model
- `hunter350.glb` - Hunter 350 3D model

> **Note**: You can download free Royal Enfield 3D models from sites like Sketchfab, TurboSquid, or create your own in Blender and export as .glb format.

### 7. Run the Application

```bash
python app.py
```

The application will start at `http://localhost:5000`

### 8. Access Admin Panel

- URL: `http://localhost:5000/admin/login`
- Default credentials:
  - Username: `admin`
  - Password: `admin123` (change immediately in production!)

## Production Deployment

### Using Gunicorn

```bash
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

### With Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /static {
        alias /path/to/Royal_Enfield_Project/static;
        expires 30d;
    }
}
```

### Environment Variables for Production

```env
FLASK_ENV=production
SECRET_KEY=generate-a-secure-random-key
MYSQL_HOST=your-db-host
MYSQL_USER=your-db-user
MYSQL_PASSWORD=secure-password
MYSQL_DB=royal_enfield
```

## Key Features Explained

### 3D Bike Viewer
- Uses Three.js with GLTFLoader
- Loads .glb models from `/static/models/`
- Interactive controls: rotate, zoom, reset view
- Modal popup for detailed viewing
- Color selector for bike variants

### Admin Panel
- Dashboard with statistics
- Bike management (CRUD + featured toggle)
- Test ride booking management (status updates)
- Contact message management (read/unread, delete)
- Gallery management (upload, categorize, reorder)

### Responsive Design
- Mobile-first approach
- Breakpoints: 1440px, 1280px, 1024px, 768px, 640px, 480px
- Touch-friendly interactions
- Dark mode support (via prefers-color-scheme)

### Accessibility
- Semantic HTML5
- ARIA labels and roles
- Keyboard navigation
- Focus indicators
- Reduced motion support
- High contrast support

## Customization

### Colors
Edit CSS custom properties in `static/css/style.css`:
```css
:root {
    --color-primary: #c41e3a;      /* Royal Enfield Red */
    --color-secondary: #1a1a2e;    /* Dark Navy */
    --color-accent: #d4a54c;       /* Gold */
    /* ... */
}
```

### Adding New Bikes
1. Add bike record via admin panel or database
2. Upload images to `static/images/`
3. Add 3D model to `static/models/`
4. Update `bikeModels` config in `static/js/three-scene.js`

## Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check credentials in `.env`
- Ensure database exists
- Check firewall/port 3306

### 3D Models Not Loading
- Verify .glb files exist in `static/models/`
- Check browser console for CORS errors
- Ensure models are valid GLTF format
- Try loading models directly in browser

### Static Files Not Loading
- Check `static/` folder structure
- Verify Flask `static_folder` configuration
- Clear browser cache

## License

This project is for educational/demo purposes. Royal Enfield is a trademark of Eicher Motors Limited.

## Support

For issues or questions, please check the code comments or create an issue in the repository.