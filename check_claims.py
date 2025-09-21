from app import app, db, FRAClaim
import json

with app.app_context():
    # Check total claims
    claims = FRAClaim.query.all()
    print(f'Total claims: {len(claims)}')
    
    # Check claims with coordinates
    with_coords = [c for c in claims if c.latitude and c.longitude]
    print(f'Claims with coordinates: {len(with_coords)}')
    
    if with_coords:
        print('\nSample claim:')
        c = with_coords[0]
        print(f'  ID: {c.claim_id}')
        print(f'  District: {c.district}')
        print(f'  Village: {c.village}')
        print(f'  Claimed Name: {c.claimed_name}')
        print(f'  Status: {c.status}')
        print(f'  Latitude: {c.latitude}')
        print(f'  Longitude: {c.longitude}')
        print(f'  Area: {c.area}')
    
    # Test the API endpoint data format
    print('\nAPI format sample:')
    if with_coords:
        c = with_coords[0]
        api_data = {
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
        }
        print(json.dumps(api_data, indent=2))