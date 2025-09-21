#!/bin/bash
# This script sets up the database for the FRA Claims app

# Create database
echo "Creating PostgreSQL database 'fra_db'..."
psql -U postgres -c "CREATE DATABASE fra_db;"

# Create extension (uncomment if you need PostGIS for spatial operations)
# echo "Adding PostGIS extension..."
# psql -U postgres -d fra_db -c "CREATE EXTENSION postgis;"

echo "Database 'fra_db' created successfully."
echo "Now you can run the app and the tables will be created automatically."