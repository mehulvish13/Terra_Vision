import os
import sys

# Add the project directory to the path so we can import app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app, db, FRAClaim

# Coordinates updates
coordinate_updates = [
    # Jabalpur
    {"claim_id": 101, "lat": 23.29103, "lon": 79.99628, "note": "Panagar"},
    {"claim_id": 102, "lat": 23.48875, "lon": 80.10451, "note": "Sihora"},
    
    # Mandla
    {"claim_id": 103, "lat": 22.42661, "lon": 80.10956, "note": "Nainpur"},
    {"claim_id": 104, "lat": 22.45000, "lon": 80.25000, "note": "Bichhiya tehsil centroid (Kheda approx)"},
    
    # Balaghat
    {"claim_id": 105, "lat": 21.77333, "lon": 79.80389, "note": "Katangi"},
    {"claim_id": 106, "lat": 21.76472, "lon": 80.04944, "note": "Waraseoni"},
    
    # Dindori
    {"claim_id": 107, "lat": 23.18550, "lon": 80.70070, "note": "Shahpura"},
    {"claim_id": 108, "lat": 22.94264, "lon": 81.07517, "note": "Bajag"},
    
    # Chhindwara
    {"claim_id": 109, "lat": 22.35000, "lon": 79.15000, "note": "Amarwara (approx tehsil centroid)"},
    {"claim_id": 110, "lat": 22.20000, "lon": 78.76667, "note": "Parasia (approx)"},
    
    # Seoni
    {"claim_id": 111, "lat": 22.60000, "lon": 79.60000, "note": "Lakhnadon"},
    {"claim_id": 112, "lat": 22.65000, "lon": 79.90000, "note": "Ghansor"},
    
    # Betul
    {"claim_id": 113, "lat": 21.75000, "lon": 77.63333, "note": "Bhainsdehi"},
    {"claim_id": 114, "lat": 21.95000, "lon": 78.25000, "note": "Multai"},
    
    # Hoshangabad / Narmadapuram
    {"claim_id": 115, "lat": 22.60780, "lon": 77.75998, "note": "Itarsi"}
]

def update_coordinates():
    print("Updating claim coordinates to exact locations...")
    
    with app.app_context():
        updated_count = 0
        
        for update in coordinate_updates:
            claim = FRAClaim.query.get(update["claim_id"])
            if claim:
                # Update coordinates
                claim.latitude = update["lat"]
                claim.longitude = update["lon"]
                updated_count += 1
                print(f"Updated claim_id {claim.claim_id} ({update['note']}) to: {update['lat']}, {update['lon']}")
            else:
                print(f"Warning: Could not find claim with ID {update['claim_id']}")
        
        # Commit all changes
        db.session.commit()
        
        print(f"\nUpdated {updated_count} claims with precise coordinates.")
        print("Changes have been saved to the database.")

if __name__ == "__main__":
    update_coordinates()