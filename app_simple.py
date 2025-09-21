# app_simple.py - Simplified version without eventlet for compatibility
from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
import json
import os

app = Flask(__name__, static_folder='static', template_folder='templates')

# SQLite Database Configuration
db_path = os.path.join(os.path.abspath(os.path.dirname(__file__)), 'fra_db.sqlite')
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{db_path}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize SQLAlchemy
db = SQLAlchemy(app)

# Model for FRA claims
class FRAClaim(db.Model):
    __tablename__ = 'fra_claims'
    claim_id = db.Column(db.Integer, primary_key=True)
    district = db.Column(db.String(50))
    panchayat = db.Column(db.String(50))
    village = db.Column(db.String(50))
    claimed_name = db.Column(db.String(100))
    area = db.Column(db.Numeric)
    status = db.Column(db.String(20))
    claim_type = db.Column(db.String(20))
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)

# Legacy JSON data loading (can be used as fallback)
def load_claims_data():
    claims_file = os.path.join(app.static_folder, 'fra_claims.json')
    if os.path.exists(claims_file):
        with open(claims_file, 'r') as f:
            return json.load(f)
    return []

# Load legacy data if needed
claims_data = load_claims_data()

@app.route('/')
def index():
    return render_template('index.html')
    
@app.route('/test')
def test_map():
    return render_template('test.html')
    
@app.route('/minimal')
def minimal_map():
    return render_template('minimal.html')
    
@app.route('/jquery')
def jquery_test():
    return render_template('jquery_test.html')
    
@app.route('/simplified')
def simplified():
    return render_template('simplified.html')
    
@app.route('/fixed')
def fixed():
    return render_template('fixed.html')
    
@app.route('/basic')
def basic_test():
    return render_template('basic_test.html')
    
@app.route('/professional')
def professional():
    return render_template('professional.html')

@app.route('/district-test')
def district_test():
    return render_template('district_test.html')

@app.route('/api/database-status')
def database_status():
    """Check if the database is connected and return status"""
    try:
        # Try to query the database
        db_exists = db.engine.dialect.has_table(db.engine.connect(), 'fra_claims')
        
        if db_exists:
            count = FRAClaim.query.count()
            return jsonify({
                "connected": True,
                "message": f"Database connected successfully. Found {count} claims in database.",
                "table_exists": True,
                "record_count": count
            })
        else:
            return jsonify({
                "connected": True,
                "message": "Database connected but fra_claims table does not exist.",
                "table_exists": False,
                "record_count": 0
            })
    except Exception as e:
        app.logger.error(f"Database connection error: {str(e)}")
        return jsonify({
            "connected": False,
            "message": f"Database connection error: {str(e)}",
            "error": str(e)
        })

# API endpoint to fetch all claims (legacy format)
@app.route('/api/claims')
def api_claims():
    district = request.args.get('district')
    
    try:
        # Try to use database first
        if 'fra_claims' in db.engine.table_names():
            query = FRAClaim.query
            if district:
                query = query.filter_by(district=district)
            
            claims = query.all()
            filtered_claims = []
            
            for c in claims:
                # Skip claims without location data
                if not c.latitude or not c.longitude:
                    continue
                    
                filtered_claims.append({
                    "type": "Feature",
                    "geometry": {"type": "Point", "coordinates": [c.longitude, c.latitude]},
                    "properties": {
                        "name": c.claimed_name,
                        "village": c.village,
                        "gram_panchayat": c.panchayat,
                        "claim_type": c.claim_type,
                        "status": c.status,
                        "area": str(c.area) + " acres",
                        "district": c.district,
                        "claim_id": c.claim_id
                    }
                })
        else:
            # Fallback to JSON file
            filtered_claims = get_filtered_claims(district)
            
    except Exception as e:
        app.logger.error(f"Error accessing database: {e}")
        # Fallback to JSON file if database access fails
        filtered_claims = get_filtered_claims(district)
        
    return jsonify({"type": "FeatureCollection", "features": filtered_claims})

# API endpoint to fetch FRA claims by district (specific format)
@app.route('/api/claims/<district>')
def get_claims(district):
    try:
        # Try to use database first
        try:
            claims = FRAClaim.query.filter_by(district=district).all()
            if claims:
                results = [
                    {
                        "claim_id": c.claim_id,
                        "district": c.district,
                        "panchayat": c.panchayat,
                        "village": c.village,
                        "claimed_name": c.claimed_name,
                        "area": float(c.area) if c.area else 0,
                        "status": c.status,
                        "claim_type": c.claim_type
                    }
                    for c in claims
                ]
                return jsonify(results)
        except Exception as db_error:
            app.logger.error(f"Database error for district {district}: {db_error}")
            # Continue to fallback if database fails
        
        # Fallback to JSON data if no database results or error occurred
        district_claims = []
        for c in claims_data:
            if c.get("district", "").lower() == district.lower():
                district_claims.append({
                    "claim_id": c.get("claim_id", "N/A"),
                    "district": c.get("district", district),
                    "panchayat": c.get("gram_panchayat", c.get("panchayat", "N/A")),
                    "village": c.get("village", "N/A"),
                    "claimed_name": c.get("claimant_name", c.get("name", "N/A")),
                    "area": c.get("area", 0),
                    "status": c.get("status", "Unknown"),
                    "claim_type": c.get("claim_type", c.get("type", "N/A"))
                })
        
        # Add sample data if we have none (for testing)
        if not district_claims:
            district_claims = [
                {
                    "claim_id": "sample-1",
                    "district": district,
                    "panchayat": "Sample Panchayat",
                    "village": "Sample Village",
                    "claimed_name": "Sample Claimant",
                    "area": 3.5,
                    "status": "Pending",
                    "claim_type": "IFR"
                }
            ]
            
        return jsonify(district_claims)
    except Exception as e:
        app.logger.error(f"Error fetching claims for district {district}: {e}")
        return jsonify([
            {
                "claim_id": "error",
                "district": district,
                "panchayat": "Error",
                "village": "Error",
                "claimed_name": "Error retrieving data",
                "area": 0,
                "status": "Error",
                "claim_type": "Error"
            }
        ])

# Wrap operations that might be executed in background threads
def get_filtered_claims(district=None):
    filtered_claims = []
    for c in claims_data:
        if district and c["district"] != district:
            continue
        filtered_claims.append({
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [c["longitude"], c["latitude"]]},
            "properties": {
                "name": c["claimant_name"],
                "village": c["village"],
                "gram_panchayat": c["gram_panchayat"],
                "claim_type": c["claim_type"],
                "status": c["status"],
                "images": c.get("images", [])
            }
        })
    return filtered_claims

@app.route('/test-db')
def test_db():
    try:
        with app.app_context():
            count = FRAClaim.query.count()
            return jsonify({"status": "success", "claim_count": count})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

if __name__ == "__main__":
    # Create database tables if they don't exist
    with app.app_context():
        try:
            db.create_all()
            print("Database tables created successfully.")
        except Exception as e:
            print(f"Could not create database tables: {e}")
            print("Continuing without database...")
    
    # Run Flask app in debug mode
    app.run(host='0.0.0.0', port=5000, debug=True)