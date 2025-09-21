import os
import sys

# Add the project directory to the path so we can import app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app, db, FRAClaim
from sqlalchemy import inspect

# Create an application context
with app.app_context():
    try:
        # Check if we can connect to the database
        inspector = inspect(db.engine)
        
        print("Database Connection: SUCCESS")
        print(f"Database URL: {db.engine.url}")
        
        # Check if tables exist
        tables = inspector.get_table_names()
        print(f"\nTables in database: {', '.join(tables) if tables else 'No tables found'}")
        
        # Check if fra_claims table exists
        if 'fra_claims' in tables:
            print("\nFRA Claims table exists")
            
            # Check columns in fra_claims table
            columns = [col['name'] for col in inspector.get_columns('fra_claims')]
            print(f"Columns: {', '.join(columns)}")
            
            # Check record count
            count = FRAClaim.query.count()
            print(f"Number of records: {count}")
            
            # Show sample data
            if count > 0:
                sample = FRAClaim.query.first()
                print("\nSample record:")
                print(f"  ID: {sample.claim_id}")
                print(f"  District: {sample.district}")
                print(f"  Claimed by: {sample.claimed_name}")
                print(f"  Status: {sample.status}")
            else:
                print("\nNo records found in fra_claims table")
        else:
            print("\nFRA Claims table does not exist")
            print("Running db.create_all() to create tables...")
            db.create_all()
            print("Tables created successfully")
            
    except Exception as e:
        print(f"Database Connection: FAILED")
        print(f"Error: {str(e)}")
        print("\nCheck your database connection settings in app.py:")
        print("- Is PostgreSQL installed and running?")
        print("- Is the database name 'fra_db' created?")
        print("- Is the username/password correct?")
        print("- Is the database server running on localhost?")