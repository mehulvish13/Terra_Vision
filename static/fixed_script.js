// Fixed script.js for FRA Atlas Application
document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM fully loaded and parsing script");
    
    // Initialize map
    console.log("Creating map...");
    var map = L.map('map').setView([23.5, 78.5], 6);  // MP center
    console.log("Map created successfully");

    // Add base map layer (OpenStreetMap)
    console.log("Adding tile layer...");
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    console.log("Tile layer added successfully");

    // Helper function for status colors
    function getStatusColor(status) {
        if (!status) return "gray";
        
        const statusLower = status.toLowerCase();
        if (statusLower === "approved") return "green";
        if (statusLower === "pending") return "orange";
        if (statusLower === "rejected") return "red";
        return "gray";
    }

    // Add database status indicator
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

    // Add legend for claim status colors
    const legend = L.control({ position: 'bottomright' });
    legend.onAdd = function() {
        const div = L.DomUtil.create('div', 'info legend');
        div.style.backgroundColor = 'white';
        div.style.padding = '10px';
        div.style.borderRadius = '4px';
        div.style.boxShadow = '0 1px 5px rgba(0,0,0,0.2)';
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

    // Store all districts for search functionality
    let allDistricts = [];

    // Function to handle district clicks
    function handleDistrictClick(feature, layer) {
        // Get district name using various property names in GeoJSON
        const district = feature.properties.dtname || 
                         feature.properties.DISTRICT || 
                         feature.properties.NAME_1 || 
                         feature.properties.name || 
                         feature.properties.district;
        
        if (!district) {
            console.error("District name not found in properties:", feature.properties);
            layer.bindPopup("<h3>District Information</h3><p>No district name found in data.</p>").openPopup();
            return;
        }
        
        console.log(`Fetching claims for district: ${district}`);
        
        // Add district to searchable list
        if (district) {
            allDistricts.push({
                name: district,
                bounds: layer.getBounds(),
                layer: layer
            });
        }
        
        // Add click handler to fetch claims for this district
        layer.on('click', function() {
            console.log(`District clicked: ${district}`);
            
            // Show loading message
            layer.bindPopup(`<h4>${district}</h4><p>Loading FRA claims...</p>`).openPopup();
            
            // Fetch claims for this district
            fetch(`/api/claims/${district}`)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`API returned status: ${response.status}`);
                    }
                    return response.json();
                })
                .then(claims => {
                    if (!claims || claims.length === 0) {
                        layer.bindPopup(`<h4>${district}</h4><p>No FRA claims found for this district.</p>`).openPopup();
                        return;
                    }
                    
                    // Build popup HTML
                    let html = `<h4>${district} - FRA Claims</h4>`;
                    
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
                    
                    // Add individual claims
                    claims.forEach(c => {
                        const status = c.status || "Unknown";
                        const statusColor = getStatusColor(status);
                                        
                        html += `
                            <div class="claim-card">
                                <b>${c.claimed_name || c.name || 'Unknown'}</b>
                                <span style="color:${statusColor}"> (${status})</span><br>
                                <b>Village:</b> ${c.village || 'N/A'}<br>
                                <b>Panchayat:</b> ${c.panchayat || 'N/A'}<br>
                                <b>Type:</b> ${c.claim_type || 'N/A'}<br>
                                <b>Area:</b> ${c.area || 'Unknown'} ${c.area ? 'acres' : ''}
                            </div>`;
                    });
                    
                    // Show popup with claims
                    layer.bindPopup(html, {maxWidth: 300, maxHeight: 400}).openPopup();
                })
                .catch(error => {
                    console.error(`Error fetching claims for ${district}:`, error);
                    layer.bindPopup(`<h4>${district}</h4><p>Error loading FRA claims: ${error.message}</p>`).openPopup();
                });
        });
    }

    // Load district boundaries
    console.log("Loading district boundaries...");
    let districtsLoaded = false;
    
    // Try to load from /static/data/districts.geojson first (preferred path)
    fetch("/static/data/districts.geojson")
        .then(response => {
            console.log("District GeoJSON response status:", response.status);
            if (!response.ok) {
                throw new Error("Failed to load from /static/data/districts.geojson");
            }
            return response.json();
        })
        .then(geoData => {
            console.log("District boundaries loaded from /static/data/districts.geojson");
            createDistrictsLayer(geoData);
            districtsLoaded = true;
        })
        .catch(error => {
            console.error("Error loading district boundaries from primary source:", error);
            
            if (!districtsLoaded) {
                // Try fallback path
                fetch("/static/mp.geojson")
                    .then(response => {
                        if (!response.ok) {
                            throw new Error("Failed to load from fallback path");
                        }
                        return response.json();
                    })
                    .then(geoData => {
                        console.log("District boundaries loaded from fallback path");
                        createDistrictsLayer(geoData);
                    })
                    .catch(fallbackError => {
                        console.error("Failed to load district boundaries from all sources:", fallbackError);
                        showError("Failed to load district boundaries. Please check your network connection.");
                    });
            }
        });
    
    // Function to create districts layer with proper styling and event handlers
    function createDistrictsLayer(geoData) {
        try {
            // Check if the data looks valid
            if (!geoData || !geoData.features || !Array.isArray(geoData.features)) {
                console.error("Invalid GeoJSON data:", geoData);
                throw new Error("Invalid GeoJSON data structure");
            }
            
            // Log a sample of the properties to help debug
            if (geoData.features[0] && geoData.features[0].properties) {
                console.log("Sample feature properties:", geoData.features[0].properties);
            }
            
            // Create the districts layer
            const districtsLayer = L.geoJSON(geoData, {
                style: {
                    color: "#333",
                    weight: 1,
                    fillOpacity: 0.1,
                    fillColor: "#e8e8e8"
                },
                onEachFeature: handleDistrictClick
            }).addTo(map);
            
            console.log("District layer added to map successfully");
            
            // Set up search functionality after districts are loaded
            setupDistrictSearch();
        } catch (error) {
            console.error("Error creating districts layer:", error);
            showError("Error displaying district boundaries: " + error.message);
        }
    }
    
    // Function to show error message on the map
    function showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.style.position = 'absolute';
        errorDiv.style.top = '10px';
        errorDiv.style.right = '10px';
        errorDiv.style.backgroundColor = 'white';
        errorDiv.style.padding = '10px';
        errorDiv.style.border = '1px solid red';
        errorDiv.style.borderRadius = '4px';
        errorDiv.style.zIndex = 1000;
        errorDiv.innerHTML = `<strong>Error:</strong> ${message}`;
        document.body.appendChild(errorDiv);
        
        // Add a simple marker at the center of MP as fallback
        L.marker([23.5, 78.5]).addTo(map)
            .bindPopup("Center of Madhya Pradesh")
            .openPopup();
    }
    
    // Create a district search control
    const searchControl = L.control({ position: 'topright' });
    searchControl.onAdd = function() {
        const div = L.DomUtil.create('div', 'search-control');
        div.innerHTML = `
            <input type="text" placeholder="Search district..." id="district-search">
            <div class="search-results" id="search-results" style="display:none;"></div>
        `;
        
        // Prevent map interactions when interacting with search
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);
        
        return div;
    };
    searchControl.addTo(map);
    
    // Set up search functionality
    function setupDistrictSearch() {
        const searchInput = document.getElementById('district-search');
        const resultsDiv = document.getElementById('search-results');
        
        if (!searchInput || !resultsDiv) {
            console.error("Search elements not found");
            return;
        }
        
        searchInput.addEventListener('focus', function() {
            if (allDistricts.length > 0) {
                resultsDiv.style.display = 'block';
            }
        });
        
        searchInput.addEventListener('blur', function() {
            // Delay hiding to allow clicks on results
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
            
            // Filter districts by search value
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
                        
                        // Trigger click on district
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
    
    // Check database status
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
    
    // Initial database status check
    checkDatabaseStatus();
    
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
            background: white;
            border: 1px solid #ddd;
            border-radius: 3px;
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
    
    console.log("Script initialization complete");
});