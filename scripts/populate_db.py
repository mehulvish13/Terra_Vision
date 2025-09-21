import os
import sys
import json
import random

# Add the project directory to the path so we can import app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app, db, FRAClaim

# Sample data - district names from Madhya Pradesh
districts = [
    "Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", 
    "Sagar", "Dewas", "Satna", "Ratlam", "Rewa", 
    "Balaghat", "Hoshangabad", "Chhindwara", "Dhar", "Khandwa"
]

# Sample village names
villages = [
    "Amla", "Betul", "Chanderi", "Dindori", "Esagarh",
    "Futera", "Gandhwani", "Harda", "Ichhawar", "Joteshwar",
    "Kannod", "Lakhnadon", "Multai", "Narsinghgarh", "Orchha"
]

# Sample panchayat names
panchayats = [
    "Adhartal", "Bargi", "Chourai", "Damoh", "Ekalkhedi",
    "Fanda", "Gadarwara", "Harrai", "Itarsi", "Jamtara"
]

# Generate sample claim data
def generate_sample_claims(count=30):
    claims = []
    for i in range(1, count + 1):
        district = random.choice(districts)
        claim_type = random.choice(["IFR", "CFR"])
        status = random.choice(["Approved", "Pending", "Rejected"])
        
        # Generate coordinates within MP's approximate bounds
        latitude = 21.5 + random.random() * 3.5  # Roughly 21.5-25 degrees
        longitude = 74.0 + random.random() * 8.0  # Roughly 74-82 degrees
        
        claim = FRAClaim(
            claim_id=i,
            district=district,
            panchayat=random.choice(panchayats),
            village=random.choice(villages),
            claimed_name=f"Claimant {i}",
            area=round(random.uniform(1.0, 10.0), 2),
            status=status,
            claim_type=claim_type,
            latitude=latitude,
            longitude=longitude
        )
        claims.append(claim)
    
    return claims

# Main function to populate database
def populate_database():
    with app.app_context():
        try:
            # Check if there are existing records
            count = FRAClaim.query.count()
            if count > 0:
                print(f"Database already has {count} records.")
                user_input = input("Do you want to add more sample data? (y/n): ")
                if user_input.lower() != 'y':
                    print("Exiting without changes.")
                    return
            
            # Generate and add sample claims
            sample_count = int(input("How many sample claims to generate? (default: 30): ") or 30)
            claims = generate_sample_claims(sample_count)
            
            # Add to database
            db.session.add_all(claims)
            db.session.commit()
            
            print(f"Successfully added {len(claims)} sample claims to the database.")
            
        except Exception as e:
            print(f"Error populating database: {str(e)}")
            db.session.rollback()

if __name__ == "__main__":
    populate_database()