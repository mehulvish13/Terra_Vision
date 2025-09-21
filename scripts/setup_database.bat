@echo off
REM This script sets up the database for the FRA Claims app on Windows

echo Creating PostgreSQL database 'fra_db'...
psql -U postgres -c "CREATE DATABASE fra_db;"

REM Uncomment if you need PostGIS for spatial operations
REM echo Adding PostGIS extension...
REM psql -U postgres -d fra_db -c "CREATE EXTENSION postgis;"

echo Database 'fra_db' created successfully.
echo Now you can run the app and the tables will be created automatically.
pause