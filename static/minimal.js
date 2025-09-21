// Minimal script.js for debugging
document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM fully loaded");
    
    try {
        // Map initialize
        console.log("Creating map...");
        var map = L.map('map').setView([23.5, 78.5], 6);
        console.log("Map created");

        // Base map (OpenStreetMap)
        console.log("Adding tile layer...");
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
        console.log("Tile layer added");
        
        // Add a simple marker
        console.log("Adding test marker...");
        L.marker([23.5, 78.5]).addTo(map)
            .bindPopup("Center of Madhya Pradesh")
            .openPopup();
        console.log("Test marker added");
        
        // Add MP boundary (simplified)
        console.log("Loading MP boundary...");
        fetch("/static/mp.geojson")
            .then(response => {
                console.log("MP boundary response status:", response.status);
                return response.json();
            })
            .then(data => {
                console.log("MP boundary data loaded");
                L.geoJSON(data, {
                    style: {
                        color: "blue",
                        weight: 2,
                        fillOpacity: 0.1
                    }
                }).addTo(map);
                console.log("MP boundary added to map");
            })
            .catch(error => {
                console.error("Error loading MP boundary:", error);
                // Add fallback circle
                L.circle([23.5, 78.5], {
                    radius: 100000,
                    color: "red",
                    fillOpacity: 0.1
                }).addTo(map);
                console.log("Added fallback circle");
            });
            
    } catch (error) {
        console.error("Critical error initializing map:", error);
        document.getElementById('map').innerHTML = `
            <div style="padding: 20px; background-color: #ffeeee; color: red; text-align: center;">
                <h3>Map Error</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
});