from flask import Flask, jsonify
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import inspect
import os

app = Flask(__name__)

# Database Configuration
db_path = os.path.join(os.path.abspath(os.path.dirname(__file__)), 'fra_db.sqlite')
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{db_path}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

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

@app.route('/')
def index():
    return '''
    <h1>FRA Claims API Test</h1>
    <ul>
        <li><a href="/api/database-status">Database Status</a></li>
        <li><a href="/api/claims-flat">Claims Flat</a></li>
        <li><a href="/api/test">Simple Test</a></li>
    </ul>
    '''

@app.route('/api/test')
def test():
    return jsonify({"message": "API is working", "timestamp": "2025-09-20"})

@app.route('/api/database-status')
def database_status():
    """Check if the database is connected and return status"""
    try:
        inspector = inspect(db.engine)
        db_exists = inspector.has_table('fra_claims')
        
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

@app.route('/api/claims-flat')
def api_claims_flat():
    try:
        inspector = inspect(db.engine)
        results = []
        if inspector.has_table('fra_claims'):
            claims = FRAClaim.query.all()
            for c in claims:
                results.append({
                    "id": c.claim_id,
                    "district": c.district,
                    "panchayat": c.panchayat,
                    "village": c.village,
                    "claimed_name": c.claimed_name,
                    "claim_type": c.claim_type,
                    "status": c.status,
                    "area_acres": float(c.area) if c.area is not None else 0.0,
                    "latitude": c.latitude,
                    "longitude": c.longitude,
                })
        return jsonify(results)
    except Exception as e:
        app.logger.error(f"Error in /api/claims-flat: {e}")
        return jsonify([]), 200

if __name__ == "__main__":
    with app.app_context():
        try:
            db.create_all()
            print("Database tables created successfully.")
        except Exception as e:
            print(f"Could not create database tables: {e}")
    
    print("Starting Flask server...")
    app.run(host='0.0.0.0', port=5000, debug=True)