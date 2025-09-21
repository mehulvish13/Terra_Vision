import os
import sys

# Add the project directory to the path so we can import app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app, db, FRAClaim

# Sample data to insert
sample_data = [
    {"claim_id": 101, "district": 'Jabalpur', "panchayat": 'Panagar', "village": 'Bargaon', "claimed_name": 'Ramesh Patel', "area": 2.5, "status": 'Approved', "claim_type": 'Individual'},
    {"claim_id": 102, "district": 'Jabalpur', "panchayat": 'Sihora', "village": 'Chhoti Khita', "claimed_name": 'Sita Bai', "area": 1.8, "status": 'Pending', "claim_type": 'Individual'},
    {"claim_id": 103, "district": 'Mandla', "panchayat": 'Nainpur', "village": 'Khamariya', "claimed_name": 'Munda Tribe Group', "area": 3.0, "status": 'Rejected', "claim_type": 'Community'},
    {"claim_id": 104, "district": 'Mandla', "panchayat": 'Bichhiya', "village": 'Kheda', "claimed_name": 'Lakhan Singh', "area": 2.2, "status": 'Approved', "claim_type": 'Individual'},
    {"claim_id": 105, "district": 'Balaghat', "panchayat": 'Katangi', "village": 'Bhander', "claimed_name": 'Adivasi Samiti', "area": 4.0, "status": 'Pending', "claim_type": 'Community'},
    {"claim_id": 106, "district": 'Balaghat', "panchayat": 'Waraseoni', "village": 'Pipariya', "claimed_name": 'Mohan Das', "area": 2.7, "status": 'Approved', "claim_type": 'Individual'},
    {"claim_id": 107, "district": 'Dindori', "panchayat": 'Shahpura', "village": 'Khamtara', "claimed_name": 'Tribal Group A', "area": 3.5, "status": 'Approved', "claim_type": 'Community'},
    {"claim_id": 108, "district": 'Dindori', "panchayat": 'Bajag', "village": 'Jaitpur', "claimed_name": 'Kamla Bai', "area": 1.5, "status": 'Pending', "claim_type": 'Individual'},
    {"claim_id": 109, "district": 'Chhindwara', "panchayat": 'Amarwara', "village": 'Umaria', "claimed_name": 'Bhil Samaj', "area": 2.9, "status": 'Rejected', "claim_type": 'Community'},
    {"claim_id": 110, "district": 'Chhindwara', "panchayat": 'Parasia', "village": 'Gopalpur', "claimed_name": 'Hari Lal', "area": 2.0, "status": 'Approved', "claim_type": 'Individual'},
    {"claim_id": 111, "district": 'Seoni', "panchayat": 'Lakhnadon', "village": 'Pathari', "claimed_name": 'Gond Tribe', "area": 3.8, "status": 'Approved', "claim_type": 'Community'},
    {"claim_id": 112, "district": 'Seoni', "panchayat": 'Ghansor', "village": 'Ratanpur', "claimed_name": 'Shyam Bai', "area": 1.6, "status": 'Pending', "claim_type": 'Individual'},
    {"claim_id": 113, "district": 'Betul', "panchayat": 'Bhainsdehi', "village": 'Devgaon', "claimed_name": 'Ramprasad', "area": 2.3, "status": 'Approved', "claim_type": 'Individual'},
    {"claim_id": 114, "district": 'Betul', "panchayat": 'Multai', "village": 'Lakhpuri', "claimed_name": 'Van Samiti B', "area": 3.1, "status": 'Pending', "claim_type": 'Community'},
    {"claim_id": 115, "district": 'Hoshangabad', "panchayat": 'Itarsi', "village": 'Kalyanpur', "claimed_name": 'Suresh Kumar', "area": 2.4, "status": 'Approved', "claim_type": 'Individual'}
]

# Add sample coordinates (approximate for MP districts)
coordinates = {
    'Jabalpur': (23.181, 79.986),
    'Mandla': (22.598, 80.371),
    'Balaghat': (21.813, 80.184),
    'Dindori': (22.95, 81.083),
    'Chhindwara': (22.057, 78.939),
    'Seoni': (22.085, 79.552),
    'Betul': (21.901, 77.896),
    'Hoshangabad': (22.747, 77.726)
}

def populate_database():
    print("Starting to populate database...")
    
    # Create tables if they don't exist
    with app.app_context():
        db.create_all()
        
        # Check if data already exists
        existing_count = FRAClaim.query.count()
        if existing_count > 0:
            user_input = input(f"Database already has {existing_count} records. Do you want to clear and repopulate? (y/n): ")
            if user_input.lower() == 'y':
                # Delete existing records
                FRAClaim.query.delete()
                db.session.commit()
                print("Existing records cleared.")
            else:
                print("Keeping existing records. Exiting.")
                return
        
        # Create claims with coordinates
        claims_to_add = []
        for data in sample_data:
            district = data['district']
            # Get coordinates for the district or use defaults
            lat, lon = coordinates.get(district, (23.2, 78.7))  # Default to MP center if district not found
            
            # Add small random offset to avoid overlapping points
            import random
            lat += random.uniform(-0.05, 0.05)
            lon += random.uniform(-0.05, 0.05)
            
            claim = FRAClaim(
                claim_id=data['claim_id'],
                district=data['district'],
                panchayat=data['panchayat'],
                village=data['village'],
                claimed_name=data['claimed_name'],
                area=data['area'],
                status=data['status'],
                claim_type=data['claim_type'],
                latitude=lat,
                longitude=lon
            )
            claims_to_add.append(claim)
        
        # Add all claims
        db.session.add_all(claims_to_add)
        db.session.commit()
        
        print(f"Successfully added {len(claims_to_add)} claims to the database.")
        
        # Verify data was added
        count = FRAClaim.query.count()
        print(f"Total records in database: {count}")
        
        # Show sample
        sample = FRAClaim.query.first()
        print("\nSample record:")
        print(f"ID: {sample.claim_id}")
        print(f"Name: {sample.claimed_name}")
        print(f"District: {sample.district}")
        print(f"Status: {sample.status}")
        print(f"Location: {sample.latitude}, {sample.longitude}")

if __name__ == "__main__":
    populate_database()