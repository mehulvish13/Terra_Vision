# Terra Vision - Project Structure

## Overview
Terra Vision is an advanced Forest Rights Act (FRA) claims management system with interactive geospatial visualization.

## Directory Structure

```
SIH-2025/
├── app.py                          # Main Flask application
├── requirements.txt                # Python dependencies
├── README.md                       # Project documentation
├── fra_db.sqlite                   # SQLite database with claims data
│
├── templates/                      # HTML templates
│   ├── index.html                  # Landing page
│   ├── terra_vision.html          # Modern Terra Vision interface (RECOMMENDED)
│   └── professional.html          # Professional interface (Legacy)
│
├── static/                         # Static assets
│   ├── css/
│   │   ├── terra_vision.css       # Terra Vision styles
│   │   └── style.css              # Legacy styles
│   │
│   ├── js/
│   │   ├── terra_vision.js        # Terra Vision JavaScript
│   │   └── professional.js        # Professional interface JS
│   │
│   ├── photos/                     # Claim photos and images
│   │   ├── default-avatar.png
│   │   └── [claim photos]
│   │
│   ├── data/                       # GeoJSON data
│   │   └── districts.geojson
│   │
│   ├── mp_districts.geojson       # Madhya Pradesh districts
│   ├── mp.geojson                 # Madhya Pradesh boundary
│   ├── fra_claims.geojson         # Claims in GeoJSON format
│   └── fra_claims.json            # Claims in JSON format
│
└── scripts/                        # Database setup scripts
    ├── populate_db.py
    ├── populate_sample_data.py
    ├── populate_simple_db.py
    ├── update_coordinates.py
    ├── check_db.py
    ├── setup_database.bat
    └── setup_database.sh

## Main Features

### Terra Vision Interface (Recommended)
- **Route:** `/terra_vision`
- **Features:**
  - Modern gradient UI with Material Design
  - Real-time analytics dashboard
  - Advanced search and filtering
  - Interactive map with Leaflet.js
  - Dark theme support
  - Export functionality
  - Responsive design

### Professional Interface (Legacy)
- **Route:** `/professional`
- **Features:**
  - Professional UI design
  - Basic filtering and search
  - Interactive map

## API Endpoints

- `GET /api/database-status` - Check database connectivity
- `GET /api/claims` - Get all claims (GeoJSON format)
- `GET /api/claims-flat` - Get all claims (flat JSON format)
- `GET /api/claims/<district>` - Get claims by district
- `POST /update-claim` - Update claim status

## Database Schema

### FRAClaim Table
- `claim_id` (Primary Key)
- `district`
- `panchayat`
- `village`
- `claimed_name`
- `area` (Numeric)
- `status` (approved/pending/rejected)
- `claim_type`
- `latitude` (Float)
- `longitude` (Float)

## Technologies Used

- **Backend:** Flask, SQLAlchemy
- **Frontend:** HTML5, CSS3, JavaScript
- **Mapping:** Leaflet.js
- **Database:** SQLite
- **Icons:** Material Icons
- **Fonts:** Google Fonts (Inter)

## Getting Started

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Run the application:
   ```bash
   python app.py
   ```

3. Access Terra Vision:
   - Open browser: `http://localhost:5000/terra_vision`

## File Cleanup (Completed)

Removed unnecessary files:
- Test templates (basic_test.html, district_test.html, jquery_test.html, etc.)
- Old JavaScript files (fixed_script.js, script.js, script_new.js, etc.)
- Redundant Python files (app_simple.py, location_app.py, check_claims.py)
- Cache directories (__pycache__)
- Duplicate images (pin.png)
- Old database files (fra_claims.db)

## Maintenance

- Keep `fra_db.sqlite` for production data
- Use scripts in `/scripts` folder to manage database
- Update `requirements.txt` when adding new dependencies
- Main interface is now Terra Vision (`/terra_vision`)
