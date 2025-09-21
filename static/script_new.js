// New simplified script.js for the main application
document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM fully loaded and ready");
    
    // Map initialize
    console.log("Creating map object...");
    var map = L.map('map').setView([23.5, 78.5], 6);  // MP center
    console.log("Map created successfully");

    // Base map (OpenStreetMap)
    console.log("Adding base tile layer...");
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    console.log("Base tile layer added successfully");

    // Helper function for status colors
    function getStatusColor(status) {
        if (!status) return "gray";
        
        const statusLower = status.toLowerCase();
        if (statusLower === "approved") return "green";
        if (statusLower === "pending") return "orange";
        if (statusLower === "rejected") return "red";
        return "gray";
    }

    // Database status indicator
    console.log("Adding database status indicator...");
    const dbStatusControl = L.control({ position: 'topleft' });

    dbStatusControl.onAdd = function() {
        const div = L.DomUtil.create('div', 'db-status-indicator');
        div.innerHTML = '<div class="status-light"></div><span>Database: Checking...</span>';
        div.style.backgroundColor = 'white';
        div.style.padding = '5px 10px';
        div.style.borderRadius = '4px';
        div.style.boxShadow = '0 1px 5px rgba(0,0,0,0.2)';
        div.style.margin = '10px';
        div.style.display = 'flex';
        div.style.alignItems = 'center';
        div.style.gap = '8px';
        div.style.fontSize = '12px';
        
        const statusLight = div.querySelector('.status-light');
        statusLight.style.width = '12px';
        statusLight.style.height = '12px';
        statusLight.style.borderRadius = '50%';
        statusLight.style.backgroundColor = '#ffa500'; // Orange for checking
        
        return div;
    };
    dbStatusControl.addTo(map);
    console.log("Database status indicator added");

    // Legend for status colors
    console.log("Adding status legend...");
    const legend = L.control({ position: 'bottomright' });

    legend.onAdd = function() {
        const div = L.DomUtil.create('div', 'info legend');
        div.style.backgroundColor = 'white';
        div.style.padding = '10px';
        div.style.borderRadius = '4px';
        div.style.boxShadow = '0 1px 5px rgba(0,0,0,0.2)';
        div.style.lineHeight = '18px';
        div.style.fontSize = '12px';
        
        div.innerHTML = '<h4 style="margin:0 0 8px 0;">FRA Claim Status</h4>';
        
        const statuses = [
            {name: 'Approved', color: 'green'},
            {name: 'Pending', color: 'orange'},
            {name: 'Rejected', color: 'red'},
            {name: 'Unknown', color: 'gray'}
        ];
        
        statuses.forEach(status => {
            div.innerHTML += 
                `<div style="display:flex; align-items:center; margin-bottom:5px;">
                    <span style="background-color:${status.color}; width:12px; height:12px; border-radius:50%; display:inline-block; margin-right:5px;"></span>
                    <span>${status.name}</span>
                </div>`;
        });
        
        return div;
    };
    legend.addTo(map);
    console.log("Legend added successfully");

    // Load MP boundaries
    console.log("Loading district boundaries...");
    fetch("/static/mp.geojson")
        .then(response => {
            console.log("District boundaries response status:", response.status);
            if (!response.ok) {
                throw new Error("Failed to load district boundaries: " + response.status);
            }
            return response.json();
        })
        .then(data => {
            console.log("District boundaries loaded successfully");
            
            // Basic district styling
            const districtLayer = L.geoJSON(data, {
                style: {
                    color: "#333",
                    weight: 1,
                    fillOpacity: 0.1,
                    fillColor: "#e8e8e8"
                },
                onEachFeature: function(feature, layer) {
                    // Get district name using various possible property names
                    const district = feature.properties.DISTRICT || 
                                     feature.properties.NAME_1 || 
                                     feature.properties.name || 
                                     feature.properties.district;
                    
                    if (district) {
                        layer.bindPopup(`<h4>${district}</h4><p>Click to view FRA claims</p>`);
                    }
                }
            }).addTo(map);
            console.log("District layer added to map");
        })
        .catch(error => {
            console.error("Error loading district boundaries:", error);
            // Add fallback marker
            L.circle([23.5, 78.5], {
                radius: 100000,
                color: "#333",
                fillOpacity: 0.1
            }).addTo(map);
            console.log("Added fallback circle due to error");
            
            // Display error message
            const errorDiv = document.createElement('div');
            errorDiv.style = "position:absolute; top:10px; right:10px; background:white; padding:10px; border:1px solid red; z-index:1000;";
            errorDiv.innerHTML = `<strong>Error loading boundaries:</strong> ${error.message}`;
            document.body.appendChild(errorDiv);
        });

    // Check database status
    console.log("Checking database status...");
    fetch("/api/database-status")
        .then(res => res.json())
        .then(data => {
            console.log("Database status received:", data);
            const statusIndicator = document.querySelector('.db-status-indicator');
            if (statusIndicator) {
                const statusLight = statusIndicator.querySelector('.status-light');
                
                if (data.connected) {
                    statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Connected`;
                    statusLight.style.backgroundColor = '#4CAF50'; // Green
                } else {
                    statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Disconnected`;
                    statusLight.style.backgroundColor = '#f44336'; // Red
                }
            }
        })
        .catch(error => {
            console.error("Database status check error:", error);
            const statusIndicator = document.querySelector('.db-status-indicator');
            if (statusIndicator) {
                const statusLight = statusIndicator.querySelector('.status-light');
                statusIndicator.querySelector('span').innerHTML = '<strong>Database:</strong> Error';
                statusLight.style.backgroundColor = '#f44336'; // Red
            }
        });
});