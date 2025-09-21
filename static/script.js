console.log("Script.js started loading");

try {
    // Map initialize
    console.log("Creating map...");
    var map = L.map('map').setView([23.5, 78.5], 6);  // MP center
    console.log("Map created successfully");

    // Base map (OpenStreetMap)
    console.log("Adding tile layer...");
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    console.log("Tile layer added successfully");
} catch (error) {
    console.error("Error initializing map:", error);
}

// Create database status indicator as a Leaflet control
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

// Add a legend for claim statuses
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
                <span class="status-dot" style="background-color:${status.color}; width:12px; height:12px;"></span>
                <span style="margin-left:5px;">${status.name}</span>
            </div>`;
    });
    
    return div;
};

legend.addTo(map);

// Add info control
const infoControl = L.control({ position: 'topright' });

infoControl.onAdd = function() {
    const div = L.DomUtil.create('div', 'info-control');
    div.style.backgroundColor = 'white';
    div.style.padding = '8px';
    div.style.borderRadius = '4px';
    div.style.boxShadow = '0 1px 5px rgba(0,0,0,0.2)';
    div.style.margin = '10px 10px 0 0';
    div.style.fontSize = '16px';
    div.style.fontWeight = 'bold';
    div.style.cursor = 'pointer';
    div.innerHTML = '?';
    
    div.addEventListener('click', function() {
        const infoModal = document.createElement('div');
        infoModal.style.position = 'fixed';
        infoModal.style.top = '0';
        infoModal.style.left = '0';
        infoModal.style.width = '100%';
        infoModal.style.height = '100%';
        infoModal.style.backgroundColor = 'rgba(0,0,0,0.5)';
        infoModal.style.zIndex = '1000';
        infoModal.style.display = 'flex';
        infoModal.style.justifyContent = 'center';
        infoModal.style.alignItems = 'center';
        
        const infoContent = document.createElement('div');
        infoContent.style.backgroundColor = 'white';
        infoContent.style.padding = '20px';
        infoContent.style.borderRadius = '8px';
        infoContent.style.maxWidth = '500px';
        infoContent.style.width = '80%';
        infoContent.style.maxHeight = '80%';
        infoContent.style.overflowY = 'auto';
        
        infoContent.innerHTML = `
            <h2 style="margin-top:0">FRA Claims Map - Help</h2>
            <p>This map displays Forest Rights Act (FRA) claims across Madhya Pradesh. Here's how to use it:</p>
            
            <h3>Features</h3>
            <ul>
                <li><strong>District boundaries:</strong> Click on any district to view FRA claims within that district.</li>
                <li><strong>Claims markers:</strong> Colored dots represent individual FRA claims. Click on any marker to view details.</li>
                <li><strong>Search:</strong> Use the search box in the top-right to find a specific district.</li>
                <li><strong>Database status:</strong> The indicator in the top-left shows whether the database is connected.</li>
            </ul>
            
            <h3>Legend</h3>
            <p>FRA claims are color-coded based on their status:</p>
            <ul>
                <li><span class="status-dot" style="background-color:green;"></span> <strong>Green:</strong> Approved claims</li>
                <li><span class="status-dot" style="background-color:orange;"></span> <strong>Orange:</strong> Pending claims</li>
                <li><span class="status-dot" style="background-color:red;"></span> <strong>Red:</strong> Rejected claims</li>
                <li><span class="status-dot" style="background-color:gray;"></span> <strong>Gray:</strong> Unknown status</li>
            </ul>
            
            <h3>About Forest Rights Act</h3>
            <p>The Scheduled Tribes and Other Traditional Forest Dwellers (Recognition of Forest Rights) Act, 2006, recognizes the rights of forest-dwelling communities to forest resources for livelihood, habitation, and other socio-cultural needs.</p>
            
            <button id="close-info" style="padding:8px 15px; background-color:#4CAF50; color:white; border:none; border-radius:4px; cursor:pointer; margin-top:20px;">Close</button>
        `;
        
        document.body.appendChild(infoModal);
        infoModal.appendChild(infoContent);
        
        document.getElementById('close-info').addEventListener('click', function() {
            document.body.removeChild(infoModal);
        });
    });
    
    return div;
};

infoControl.addTo(map);

// Function to handle district clicks
function onEachDistrict(feature, layer) {
    layer.on('click', function() {
        // Check different possible property names for district name
        let district = feature.properties.NAME_1 || 
                      feature.properties.name || 
                      feature.properties.DISTRICT || 
                      feature.properties.district;
        
        if (!district) {
            console.error("District name not found in properties:", feature.properties);
            layer.bindPopup("<h3>District Information</h3><p>No district name found in data.</p>").openPopup();
            return;
        }
        
        console.log(`Fetching claims for district: ${district}`);
        
        fetch(`/api/claims/${district}`)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`API returned status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                if (!data || data.length === 0) {
                    layer.bindPopup(`<h3>${district}</h3><p>No FRA claims found for this district.</p>`).openPopup();
                    return;
                }
                
                let content = `<h3>${district} - FRA Claims</h3>`;
                
                // Check if data is an array or possibly wrapped in another object
                const claimsArray = Array.isArray(data) ? data : 
                                  (data.claims ? data.claims : 
                                  (data.features ? data.features : []));
                
                // Add count summary
                let approved = 0, pending = 0, rejected = 0, other = 0;
                claimsArray.forEach(c => {
                    const props = c.properties || c;
                    const status = props.status || 'Unknown';
                    if (status.toLowerCase() === 'approved') approved++;
                    else if (status.toLowerCase() === 'pending') pending++;
                    else if (status.toLowerCase() === 'rejected') rejected++;
                    else other++;
                });
                
                content += `
                    <div class="claim-summary">
                        <div><span class="status-dot" style="background-color:green"></span> Approved: ${approved}</div>
                        <div><span class="status-dot" style="background-color:orange"></span> Pending: ${pending}</div>
                        <div><span class="status-dot" style="background-color:red"></span> Rejected: ${rejected}</div>
                        ${other > 0 ? `<div><span class="status-dot" style="background-color:gray"></span> Other: ${other}</div>` : ''}
                        <div><b>Total: ${claimsArray.length}</b></div>
                    </div>
                    <hr>
                `;
                
                claimsArray.forEach(c => {
                    // Extract properties if it's a GeoJSON feature
                    const props = c.properties || c;
                    
                    // Get appropriate color for status
                    const status = props.status || 'Unknown';
                    const statusColor = getStatusColor(status);
                    
                    content += `
                        <div class="claim-card">
                            <b>${props.claimed_name || props.name || 'N/A'}</b>
                            <span style="color:${statusColor}"> (${status})</span><br>
                            <b>Village:</b> ${props.village || 'N/A'}<br>
                            <b>Panchayat:</b> ${props.panchayat || props.gram_panchayat || 'N/A'}<br>
                            <b>Type:</b> ${props.claim_type || props.type || 'N/A'}<br>
                            <b>Area:</b> ${props.area || 'Unknown'} ${props.area ? 'acres' : ''}
                            <hr>
                        </div>
                    `;
                });
                
                layer.bindPopup(content, {maxWidth: 450, maxHeight: 400}).openPopup();
            })
            .catch(error => {
                console.error(`Error fetching claims for ${district}:`, error);
                layer.bindPopup(`<h3>${district}</h3><p>Error loading FRA claims: ${error.message}</p>`).openPopup();
            });
    });
}

// Helper function to get color based on claim status
function getStatusColor(status) {
    if (!status) return "gray";
    
    const statusLower = status.toLowerCase();
    if (statusLower === "approved") return "green";
    if (statusLower === "pending") return "orange";
    if (statusLower === "rejected") return "red";
    return "gray";
}

// MP boundary load - Using the new path for district boundaries
console.log("Attempting to load district boundaries from /static/data/districts.geojson");
try {
    // Try with the data subdirectory first
    fetch("/static/data/districts.geojson")
        .then(res => {
            console.log("District GeoJSON response status:", res.status);
            if (!res.ok) {
                throw new Error("District GeoJSON loading failed with status " + res.status);
            }
            return res.json();
        })
        .then(geoData => {
            console.log("District boundaries loaded successfully");
            
            // Check if the data is valid GeoJSON
            if (!geoData || !geoData.features) {
                console.warn("Invalid or empty GeoJSON data:", geoData);
                throw new Error("Invalid GeoJSON data structure");
            }
            
            // Check the first feature to see what property contains district name
            if (geoData.features[0] && geoData.features[0].properties) {
                console.log("Sample feature properties:", geoData.features[0].properties);
            }
            
            try {
                // Create the layer with styling and interaction
                const districtLayer = L.geoJSON(geoData, {
                    style: { 
                        color: "#333", 
                        weight: 1, 
                        fillOpacity: 0.1,
                        fillColor: "#e8e8e8" 
                    },
                    onEachFeature: (feature, layer) => {
                        try {
                            // Get district name using various possible property names
                            const district = feature.properties.DISTRICT || 
                                            feature.properties.NAME_1 || 
                                            feature.properties.name || 
                                            feature.properties.district;
                            
                            if (district) {
                                // Add to districts list for search functionality
                                allDistricts.push({
                                    name: district,
                                    bounds: layer.getBounds(),
                                    layer: layer
                                });
                            }
                            
                            layer.on("click", () => {
                                if (!district) {
                                    console.error("District name not found in properties:", feature.properties);
                                    layer.bindPopup("<h3>District Information</h3><p>No district name found in data.</p>").openPopup();
                                    return;
                                }
                                
                                console.log(`Fetching claims for district: ${district}`);
                                
                                // Fetch claims for this district
                                fetch(`/api/claims/${district}`)
                                    .then(r => {
                                        if (!r.ok) throw new Error(`API returned status: ${r.status}`);
                                        return r.json();
                                    })
                                    .then(claims => {
                                        if (!claims || claims.length === 0) {
                                            layer.bindPopup(`<h4>${district}</h4><p>No FRA claims found for this district.</p>`).openPopup();
                                            return;
                                        }
                                        
                                        // Build popup HTML
                                        let html = `<h4>${district}</h4>`;
                                        
                                        // Add summary statistics
                                        let approved = 0, pending = 0, rejected = 0, other = 0;
                                        claims.forEach(c => {
                                            const status = c.status || 'Unknown';
                                            if (status.toLowerCase() === 'approved') approved++;
                                            else if (status.toLowerCase() === 'pending') pending++;
                                            else if (status.toLowerCase() === 'rejected') rejected++;
                                            else other++;
                                        });
                                        
                                        html += `
                                            <div class="claim-summary">
                                                <div><span class="status-dot" style="background-color:green"></span> Approved: ${approved}</div>
                                                <div><span class="status-dot" style="background-color:orange"></span> Pending: ${pending}</div>
                                                <div><span class="status-dot" style="background-color:red"></span> Rejected: ${rejected}</div>
                                                ${other > 0 ? `<div><span class="status-dot" style="background-color:gray"></span> Other: ${other}</div>` : ''}
                                                <div><b>Total: ${claims.length}</b></div>
                                            </div>
                                            <hr>
                                        `;
                                        
                                        claims.forEach(c => {
                                            const status = c.status || "Unknown";
                                            const statusColor = getStatusColor(status);
                                                            
                                            html += `
                                                <div class="claim-card">
                                                    <b>${c.claimed_name || c.name || 'Unknown'}</b>
                                                    <span style="color:${statusColor}"> (${status})</span><br>
                                                    Village: ${c.village || 'N/A'}<br>
                                                    Type: ${c.claim_type || 'N/A'}<br>
                                                    Area: ${c.area || 'Unknown'} ${c.area ? 'acres' : ''}
                                                </div>`;
                                        });
                                        
                                        // Show popup
                                        layer.bindPopup(html, {maxWidth: 300, maxHeight: 400}).openPopup();
                                    })
                                    .catch(error => {
                                        console.error(`Error fetching claims for ${district}:`, error);
                                        layer.bindPopup(`<h4>${district}</h4><p>Error: ${error.message}</p>`).openPopup();
                                    });
                            });
                        } catch (featureError) {
                            console.error("Error processing feature:", featureError);
                        }
                    }
                }).addTo(map);
                
                console.log("District layer added to map successfully");
                
                // Set up search functionality after districts are loaded
                setupDistrictSearch();
            } catch (layerError) {
                console.error("Error creating GeoJSON layer:", layerError);
                throw layerError;
            }
        })
        .catch(error => {
            console.error("Failed to load district boundaries from /static/data/districts.geojson:", error);
            console.log("Trying to load from /static/mp.geojson as fallback...");
            
            // Try loading from root static folder as fallback
            fetch("/static/mp.geojson")
                .then(res => {
                    if (!res.ok) {
                        throw new Error("Fallback GeoJSON loading failed");
                    }
                    return res.json();
                })
                .then(geoData => {
                    console.log("Fallback MP boundaries loaded successfully");
                    L.geoJSON(geoData, {
                        style: { 
                            color: "#333", 
                            weight: 1, 
                            fillOpacity: 0.1,
                            fillColor: "#e8e8e8" 
                        },
                        onEachFeature: onEachDistrict
                    }).addTo(map);
                })
                .catch(fallbackError => {
                    console.error("Failed to load fallback boundaries:", fallbackError);
                    // Add a simple boundary or marker to show MP location if all GeoJSON attempts fail
                    L.circle([23.5, 78.5], {
                        radius: 100000,
                        color: "#333",
                        fillOpacity: 0.1
                    }).addTo(map);
                    
                    // Display error on the page
                    const errorDiv = document.createElement('div');
                    errorDiv.style = "position:absolute; top:10px; right:10px; background:white; padding:10px; border:1px solid red; z-index:1000;";
                    errorDiv.innerHTML = `<strong>Error loading boundaries:</strong> ${fallbackError.message}`;
                    document.body.appendChild(errorDiv);
                });
        });
} catch (outerError) {
    console.error("Critical error in district boundaries loading:", outerError);
    
    // Display error on the page
    const errorDiv = document.createElement('div');
    errorDiv.style = "position:absolute; top:10px; right:10px; background:white; padding:10px; border:1px solid red; z-index:1000;";
    errorDiv.innerHTML = `<strong>Critical Error:</strong> ${outerError.message}`;
    document.body.appendChild(errorDiv);
}

// Add CSS for claim cards and status dots
const style = document.createElement('style');
style.textContent = `
    .claim-card {
        margin-bottom: 8px;
        padding: 5px;
        border-radius: 4px;
        background-color: #f9f9f9;
    }
    
    .claim-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 8px;
        font-size: 12px;
    }
    
    .status-dot {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        margin-right: 5px;
    }
    
    .db-status-indicator {
        cursor: help;
    }
    
    .search-control {
        background: white;
        padding: 5px;
        border-radius: 4px;
        box-shadow: 0 1px 5px rgba(0,0,0,0.2);
    }
    
    .search-control input {
        padding: 5px;
        width: 200px;
        border: 1px solid #ccc;
        border-radius: 3px;
    }
    
    .search-results {
        max-height: 200px;
        overflow-y: auto;
        margin-top: 5px;
    }
    
    .search-result-item {
        padding: 5px;
        cursor: pointer;
        border-bottom: 1px solid #eee;
    }
    
    .search-result-item:hover {
        background-color: #f0f0f0;
    }
`;
document.head.appendChild(style);

// Districts data for search functionality
let allDistricts = [];

// Create a district search control
const searchControl = L.control({ position: 'topright' });

searchControl.onAdd = function() {
    const div = L.DomUtil.create('div', 'search-control');
    div.innerHTML = `
        <input type="text" placeholder="Search district..." id="district-search">
        <div class="search-results" id="search-results" style="display:none;"></div>
    `;
    
    // Prevent map interactions when interacting with the search
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);
    
    return div;
};

searchControl.addTo(map);

// Set up search functionality once district data is loaded
function setupDistrictSearch() {
    const searchInput = document.getElementById('district-search');
    const resultsDiv = document.getElementById('search-results');
    
    searchInput.addEventListener('focus', function() {
        if (allDistricts.length > 0) {
            resultsDiv.style.display = 'block';
        }
    });
    
    searchInput.addEventListener('blur', function() {
        // Delay hiding to allow for clicks on results
        setTimeout(() => {
            resultsDiv.style.display = 'none';
        }, 200);
    });
    
    searchInput.addEventListener('input', function() {
        const searchValue = this.value.toLowerCase();
        
        if (searchValue.length < 2) {
            resultsDiv.style.display = 'none';
            return;
        }
        
        // Filter districts by search input
        const matchingDistricts = allDistricts.filter(d => 
            d.name.toLowerCase().includes(searchValue)
        );
        
        if (matchingDistricts.length === 0) {
            resultsDiv.innerHTML = '<div class="search-result-item">No districts found</div>';
        } else {
            resultsDiv.innerHTML = '';
            matchingDistricts.forEach(district => {
                const item = document.createElement('div');
                item.className = 'search-result-item';
                item.textContent = district.name;
                item.addEventListener('click', function() {
                    // Zoom to district
                    map.fitBounds(district.bounds);
                    
                    // Simulate click on district to show claims
                    district.layer.fire('click');
                    
                    // Clear search
                    searchInput.value = '';
                    resultsDiv.style.display = 'none';
                });
                resultsDiv.appendChild(item);
            });
        }
        
        resultsDiv.style.display = 'block';
    });
}

// FRA claims load
function onEachClaim(feature, layer) {
    const status = feature.properties.status || 'Unknown';
    const statusColor = getStatusColor(status);
    
    let popupContent = `<b>Name:</b> ${feature.properties.name || 'N/A'}<br>
                        <b>Village:</b> ${feature.properties.village || 'N/A'}<br>
                        <b>Panchayat:</b> ${feature.properties.gram_panchayat || 'N/A'}<br>
                        <b>Claim Type:</b> ${feature.properties.claim_type || 'N/A'}<br>
                        <b>Status:</b> <span style="color:${statusColor}">${status}</span><br>`;
    
    // Add area if available
    if (feature.properties.area) {
        popupContent += `<b>Area:</b> ${feature.properties.area} acres<br>`;
    }
    
    // Add images if available
    if (feature.properties.images && feature.properties.images.length > 0) {
        popupContent += `<div style="display:flex; gap:5px; margin-top:5px;">`;
        feature.properties.images.forEach(img => {
            popupContent += `<img src="${img}" width="80" height="60" style="object-fit:cover; border:1px solid #ccc;">`;
        });
        popupContent += `</div>`;
    }

    layer.bindPopup(popupContent, {maxWidth: 400});
}

// Fallback GeoJSON in case API fails
var fallback_claims = {
    "type": "FeatureCollection",
    "features": [
        {
            "type": "Feature",
            "properties": {
                "name": "Ramesh Kumar",
                "village": "Mandla",
                "gram_panchayat": "XYZ",
                "claim_type": "IFR",
                "status": "Approved"
            },
            "geometry": {
                "type": "Point",
                "coordinates": [78.5, 23.2]
            }
        },
        {
            "type": "Feature",
            "properties": {
                "name": "Suresh Singh",
                "village": "Balaghat",
                "gram_panchayat": "ABC",
                "claim_type": "IFR",
                "status": "Pending"
            },
            "geometry": {
                "type": "Point",
                "coordinates": [80.2, 21.8]
            }
        }
    ]
};

// Function to check database status periodically
function checkDatabaseStatus() {
    fetch("/api/database-status")
        .then(res => res.json())
        .then(statusData => {
            const statusIndicator = document.querySelector('.db-status-indicator');
            const statusLight = statusIndicator.querySelector('.status-light');
            
            if (statusData.connected) {
                statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Connected<br><small>${new Date().toLocaleTimeString()}</small>`;
                statusLight.style.backgroundColor = '#4CAF50';
                statusIndicator.title = statusData.message || 'Database connection successful';
            } else {
                statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Disconnected<br><small>${new Date().toLocaleTimeString()}</small>`;
                statusLight.style.backgroundColor = '#f44336';
                statusIndicator.title = statusData.message || 'Database connection failed';
            }
            
            // Set up automatic refresh every 60 seconds
            setTimeout(checkDatabaseStatus, 60000);
        })
        .catch(error => {
            console.error("Failed to check database status:", error);
            const statusIndicator = document.querySelector('.db-status-indicator');
            const statusLight = statusIndicator.querySelector('.status-light');
            statusIndicator.querySelector('span').innerHTML = '<strong>Database:</strong> Error<br><small>Connection error</small>';
            statusLight.style.backgroundColor = '#f44336';
            statusIndicator.title = 'Failed to check database status: ' + error.message;
            
            // Try again in 30 seconds if there was an error
            setTimeout(checkDatabaseStatus, 30000);
        });
}

// Test database connection
fetch("/api/database-status")
    .then(res => res.json())
    .then(statusData => {
        // Update the status control
        const statusIndicator = document.querySelector('.db-status-indicator');
        const statusLight = statusIndicator.querySelector('.status-light');
        
        if (statusData.connected) {
            statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Connected<br><small>${new Date().toLocaleTimeString()}</small>`;
            statusLight.style.backgroundColor = '#4CAF50'; // Green for connected
            statusIndicator.title = statusData.message || 'Database connection successful';
        } else {
            statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Disconnected<br><small>${new Date().toLocaleTimeString()}</small>`;
            statusLight.style.backgroundColor = '#f44336'; // Red for error
            statusIndicator.title = statusData.message || 'Database connection failed';
        }
        
        // Add tooltip
        L.DomEvent.on(statusIndicator, 'mouseover', function(e) {
            const tooltip = document.createElement('div');
            tooltip.className = 'db-tooltip';
            tooltip.innerHTML = statusData.message || (statusData.connected ? 'Database connection successful' : 'Database connection failed');
            tooltip.style.position = 'absolute';
            tooltip.style.left = (e.clientX + 10) + 'px';
            tooltip.style.top = (e.clientY + 10) + 'px';
            tooltip.style.backgroundColor = 'rgba(0,0,0,0.7)';
            tooltip.style.color = 'white';
            tooltip.style.padding = '5px 10px';
            tooltip.style.borderRadius = '4px';
            tooltip.style.fontSize = '12px';
            tooltip.style.zIndex = '1500';
            document.body.appendChild(tooltip);
            
            statusIndicator.tooltip = tooltip;
        });
        
        L.DomEvent.on(statusIndicator, 'mouseout', function() {
            if (statusIndicator.tooltip) {
                document.body.removeChild(statusIndicator.tooltip);
                statusIndicator.tooltip = null;
            }
        });
        
        // Set up automatic refresh every 60 seconds
        setTimeout(checkDatabaseStatus, 60000);
    })
    .catch(error => {
        console.error("Failed to check database status:", error);
        const statusIndicator = document.querySelector('.db-status-indicator');
        const statusLight = statusIndicator.querySelector('.status-light');
        statusIndicator.querySelector('span').innerHTML = '<strong>Database:</strong> Error<br><small>Connection error</small>';
        statusLight.style.backgroundColor = '#f44336'; // Red for error
        statusIndicator.title = 'Failed to check database status: ' + error.message;
        
        // Try again in 30 seconds if there was an error
        setTimeout(checkDatabaseStatus, 30000);
    });
function checkDatabaseStatus() {
    fetch("/api/database-status")
        .then(res => res.json())
        .then(statusData => {
            const statusIndicator = document.querySelector('.db-status-indicator');
            const statusLight = statusIndicator.querySelector('.status-light');
            
            if (statusData.connected) {
                statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Connected<br><small>${new Date().toLocaleTimeString()}</small>`;
                statusLight.style.backgroundColor = '#4CAF50';
                statusIndicator.title = statusData.message || 'Database connection successful';
            } else {
                statusIndicator.querySelector('span').innerHTML = `<strong>Database:</strong> Disconnected<br><small>${new Date().toLocaleTimeString()}</small>`;
                statusLight.style.backgroundColor = '#f44336';
                statusIndicator.title = statusData.message || 'Database connection failed';
            }
            
            // Set up automatic refresh every 60 seconds
            setTimeout(checkDatabaseStatus, 60000);
        })
        .catch(error => {
            console.error("Failed to check database status:", error);
            const statusIndicator = document.querySelector('.db-status-indicator');
            const statusLight = statusIndicator.querySelector('.status-light');
            statusIndicator.querySelector('span').innerHTML = '<strong>Database:</strong> Error<br><small>Connection error</small>';
            statusLight.style.backgroundColor = '#f44336';
            statusIndicator.title = 'Failed to check database status: ' + error.message;
            
            // Try again in 30 seconds if there was an error
            setTimeout(checkDatabaseStatus, 30000);
        });
}

// Load FRA claims from API
fetch("/api/claims")
    .then(res => {
        if (!res.ok) {
            throw new Error("API request failed");
        }
        return res.json();
    })
    .then(data => {
        console.log("Claims data received:", data);
        
        // Check if data has expected structure
        if (!data || !data.features || !Array.isArray(data.features)) {
            console.error("Invalid data format received:", data);
            throw new Error("Invalid data format");
        }
        
        console.log(`Loaded ${data.features.length} claims from API`);
        
        // Create the claims layer
        const claimsLayer = L.geoJSON(data, {
            onEachFeature: onEachClaim,
            pointToLayer: function(feature, latlng) {
                const status = feature.properties.status || 'Unknown';
                const color = getStatusColor(status);
                return L.circleMarker(latlng, { 
                    radius: 8, 
                    fillColor: color, 
                    color: "black", 
                    weight: 1, 
                    fillOpacity: 0.8 
                });
            }
        }).addTo(map);
        
        // Add claims to a layer control
        const layerControl = L.control.layers(null, {
            "FRA Claims": claimsLayer
        }, {collapsed: false}).addTo(map);
    })
    .catch(error => {
        console.error("Failed to load claims from API, using fallback data", error);
        // Use fallback data if API fails
        L.geoJSON(fallback_claims, {
            onEachFeature: onEachClaim,
            pointToLayer: function(feature, latlng) {
                const status = feature.properties.status || 'Unknown';
                const color = getStatusColor(status);
                return L.circleMarker(latlng, { 
                    radius: 8, 
                    fillColor: color, 
                    color: "black", 
                    weight: 1, 
                    fillOpacity: 0.8 
                });
            }
        }).addTo(map);
    });
