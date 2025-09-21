// Wait until DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    // Show loading overlay
    const loadingOverlay = document.getElementById('loading-overlay');
    loadingOverlay.style.display = 'flex';

    // Initialize the map with a beautiful terrain layer
    var map = L.map('map', {
        zoomControl: false, // We'll position it manually
        attributionControl: false // We'll add it manually for better positioning
    }).setView([23.25, 77.41], 6); // Center: Madhya Pradesh

    // Add zoom control to the top-left corner
    L.control.zoom({
        position: 'topleft'
    }).addTo(map);

    // Add attribution control to bottom-right
    L.control.attribution({
        position: 'bottomright',
        prefix: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Base Maps Collection
    var baseMaps = {
        "Street Map": L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'),
        "Satellite": L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
            maxZoom: 20,
            subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
        }),
        "Terrain": L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
            maxZoom: 17
        })
    };
    
    // Add the default base layer
    baseMaps["Street Map"].addTo(map);

    // Debug area for GeoJSON status with improved styling
    const debugDiv = document.createElement('div');
    debugDiv.id = 'geojson-debug';
    debugDiv.style.position = 'absolute';
    debugDiv.style.bottom = '10px';
    debugDiv.style.left = '10px';
    debugDiv.style.fontSize = '12px';
    debugDiv.style.maxWidth = '300px';
    debugDiv.style.maxHeight = '200px';
    debugDiv.style.overflow = 'auto';
    debugDiv.style.display = 'none'; // Hide initially
    document.body.appendChild(debugDiv);
    
    // Add debug toggle button
    const debugToggleBtn = document.createElement('button');
    debugToggleBtn.textContent = 'Debug Log';
    debugToggleBtn.style.position = 'absolute';
    debugToggleBtn.style.bottom = '10px';
    debugToggleBtn.style.left = '10px';
    debugToggleBtn.style.zIndex = '1000';
    debugToggleBtn.style.padding = '5px 10px';
    debugToggleBtn.style.backgroundColor = '#fff';
    debugToggleBtn.style.border = '1px solid #ccc';
    debugToggleBtn.style.borderRadius = '4px';
    debugToggleBtn.style.cursor = 'pointer';
    debugToggleBtn.style.fontSize = '12px';
    debugToggleBtn.addEventListener('click', () => {
        debugDiv.style.display = debugDiv.style.display === 'none' ? 'block' : 'none';
    });
    document.body.appendChild(debugToggleBtn);
});

// Globals
let map;
let districtLayer;
let claimsLayer;
let myMarker;
let activeClaims = [];
let clusterGroup;

// Function to log debug information
function logDebug(message, isError = false) {
    console.log(message);
    const timestamp = new Date().toLocaleTimeString();
    const msgElement = document.createElement('div');
    msgElement.innerHTML = `<span style="color:#999">${timestamp}</span> ${message}`;
    if (isError) {
        msgElement.style.color = 'red';
        msgElement.style.fontWeight = 'bold';
    }
    debugDiv.appendChild(msgElement);
    
    // Auto-scroll to bottom
    debugDiv.scrollTop = debugDiv.scrollHeight;
}

// Load and display GeoJSON data
function loadGeoJSON() {
    logDebug('Attempting to load GeoJSON data...');
    
    // Update status to waiting
    const geojsonStatus = document.getElementById('geojson-status');
    if (geojsonStatus) {
        geojsonStatus.className = 'status-light waiting';
    }
    
    // Try to load districts GeoJSON
    fetch('/static/data/districts.geojson')
        .then(response => {
            logDebug(`GeoJSON Response Status: ${response.status} ${response.ok ? 'OK' : 'Failed'}`);
            if (!response.ok) {
                throw new Error(`Failed to load districts.geojson (${response.status})`);
            }
            return response.json();
        })
        .then(data => {
            logDebug(`GeoJSON loaded successfully: ${data.features.length} features`);
            
            // Update status to success
            if (geojsonStatus) {
                geojsonStatus.className = 'status-light success';
            }
            
            // Create GeoJSON layer with custom styling
            districtLayer = L.geoJSON(data, {
                style: {
                    color: '#3388ff',
                    weight: 2,
                    opacity: 0.8,
                    fillColor: '#3388ff',
                    fillOpacity: 0.2
                },
                onEachFeature: function(feature, layer) {
                    // Get district name
                    const districtName = feature.properties.district || 
                                       feature.properties.name || 
                                       feature.properties.NAME_1 || 
                                       'Unknown District';
                    
                    logDebug(`Added district: ${districtName}`);
                    
                    // Create a more informative popup with district stats
                    const claimCount = Math.floor(Math.random() * 20) + 5; // Placeholder for actual counts
                    const approvedCount = Math.floor(claimCount * 0.6);
                    
                    layer.bindPopup(`
                        <div class="district-popup">
                            <h4>${districtName}</h4>
                            <p><strong>Total Claims:</strong> ${claimCount}</p>
                            <p><strong>Approved:</strong> ${approvedCount} (${Math.round(approvedCount/claimCount*100)}%)</p>
                            <p><strong>Area:</strong> ${(feature.properties.area || Math.random() * 5000 + 1000).toFixed(2)} sq km</p>
                            <button class="popup-btn" onclick="zoomToDistrict(this)" data-district="${districtName}">View Details</button>
                        </div>
                    `);
                    
                    // Add hover effect
                    layer.on({
                        mouseover: function(e) {
                            const layer = e.target;
                            layer.setStyle({
                                weight: 3,
                                color: '#0056b3',
                                fillOpacity: 0.3
                            });
                        },
                        mouseout: function(e) {
                            districtLayer.resetStyle(e.target);
                        },
                        click: function(e) {
                            map.fitBounds(e.target.getBounds());
                        }
                    });
                }
            });
            
            // Add to map after creating (will be managed by layer control)
            districtLayer.addTo(map);
            
            // Load claims data after districts
            loadClaimsData(districtLayer);
            
            // Hide loading overlay once districts are loaded
            setTimeout(() => {
                document.getElementById('loading-overlay').style.display = 'none';
            }, 1000);
        })
        .catch(error => {
            logDebug(`Error loading GeoJSON: ${error.message}`, true);
            
            // Update status to error (will be changed if fallback works)
            if (geojsonStatus) {
                geojsonStatus.className = 'status-light error';
            }
            
            // Try to load mp.geojson as fallback
            logDebug('Trying to load mp.geojson as fallback...');
            
            fetch('/static/mp.geojson')
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`Failed to load mp.geojson (${response.status})`);
                    }
                    return response.json();
                })
                .then(data => {
                    logDebug(`Fallback GeoJSON loaded: ${data.features.length} features`);
                    
                    // Update status to success since fallback worked
                    if (geojsonStatus) {
                        geojsonStatus.className = 'status-light success';
                    }
                    
                    districtLayer = L.geoJSON(data, {
                        style: {
                            color: '#ff7800',
                            weight: 2,
                            opacity: 0.7,
                            fillOpacity: 0.2
                        }
                    }).addTo(map);
                    
                    // Load claims data after districts
                    loadClaimsData(districtLayer);
                    
                    // Hide loading overlay once districts are loaded
                    setTimeout(() => {
                        document.getElementById('loading-overlay').style.display = 'none';
                    }, 1000);
                })
                .catch(fallbackError => {
                    logDebug(`Fallback load also failed: ${fallbackError.message}`, true);
                    document.getElementById('loading-overlay').style.display = 'none';
                });
        });
}

// Function to load and display claims data
function loadClaimsData(districtLayer) {
    // Add claims status indicator if not already present
    if (!document.getElementById('claims-status')) {
        const claimsStatusDiv = document.createElement('div');
        claimsStatusDiv.className = 'status-indicator';
        claimsStatusDiv.innerHTML = '<div id="claims-status" class="status-light waiting"></div><span><i class="fas fa-file-signature"></i> FRA Claims</span>';
        document.querySelector('.status-bar').appendChild(claimsStatusDiv);
    }
    
    const claimsStatus = document.getElementById('claims-status');
    if (claimsStatus) {
        claimsStatus.className = 'status-light waiting';
    }
    
    logDebug('Attempting to load claims data...');
    
    // First try to load from API endpoint if available
    fetch('/api/claims')
        .then(response => {
            if (!response.ok) {
                throw new Error(`API returned status ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            logDebug(`Claims loaded from API: ${data.features ? data.features.length : 'unknown format'}`);
            processAndDisplayClaims(data, districtLayer);
        })
        .catch(apiError => {
            logDebug(`API claims loading failed: ${apiError.message}. Trying direct JSON file...`, true);
            
            // Fallback to direct JSON file
            fetch('/static/fra_claims.json')
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`JSON file returned status ${response.status}`);
                    }
                    return response.json();
                })
                .then(jsonData => {
                    logDebug(`Claims loaded from JSON file: ${jsonData.length} claims`);
                    
                    // If the data isn't an array, try to adapt
                    if (!Array.isArray(jsonData)) {
                        if (jsonData.features && Array.isArray(jsonData.features)) {
                            // It's already GeoJSON
                            processAndDisplayClaims(jsonData, districtLayer);
                            return;
                        } else {
                            throw new Error("Unexpected JSON data format");
                        }
                    }
                    
                    // Generate some random claims for testing if the array is empty
                    if (jsonData.length === 0) {
                        logDebug("No claims found in JSON file, generating sample claims");
                        jsonData = generateSampleClaims(50);
                    }
                    
                    // Convert JSON array to GeoJSON format
                    const geoJsonData = {
                        type: "FeatureCollection",
                        features: jsonData.map(claim => ({
                            type: "Feature",
                            geometry: {
                                type: "Point",
                                coordinates: [claim.longitude || claim.lon, claim.latitude || claim.lat]
                            },
                            properties: {
                                id: claim.id || Math.random().toString(36).substring(2, 10),
                                name: claim.claimant_name || claim.name || "Unknown Claimant",
                                village: claim.village || "Unknown Village",
                                gram_panchayat: claim.gram_panchayat || claim.panchayat || "Unknown Panchayat",
                                claim_type: claim.claim_type || claim.type || "Individual",
                                status: claim.status || "Pending",
                                district: claim.district || "Unknown District",
                                area: claim.area || Math.random() * 5 + 1,
                                date_filed: claim.date_filed || claim.date || "2023-01-01",
                                images: claim.images || []
                            }
                        }))
                    };
                    
                    processAndDisplayClaims(geoJsonData, districtLayer);
                })
                .catch(jsonError => {
                    logDebug(`JSON file loading also failed: ${jsonError.message}, generating sample data...`, true);
                    
                    // Generate sample data if nothing worked
                    const sampleData = {
                        type: "FeatureCollection",
                        features: generateSampleClaims(50).map(claim => ({
                            type: "Feature",
                            geometry: {
                                type: "Point",
                                coordinates: [claim.longitude, claim.latitude]
                            },
                            properties: claim
                        }))
                    };
                    
                    processAndDisplayClaims(sampleData, districtLayer);
                });
        });
}

// Function to generate sample claims data for testing
function generateSampleClaims(count) {
    const statuses = ["Approved", "Pending", "Rejected", "Under Review"];
    const types = ["Individual", "Community"];
    const districts = ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain", "Sagar"];
    const villages = ["Ratanpur", "Khairi", "Bamhani", "Singpur", "Deori", "Khamaria"];
    const names = [
        "Rajesh Kumar", "Anita Devi", "Mahesh Singh", "Lakhan Adivasi", 
        "Savitri Bai", "Gopal Prasad", "Kamala Devi", "Bharat Gond"
    ];
    
    // Center of MP for reference
    const centerLat = 23.25;
    const centerLon = 77.41;
    
    return Array(count).fill().map((_, i) => {
        // Random location within MP (roughly)
        const lat = centerLat + (Math.random() - 0.5) * 2;
        const lon = centerLon + (Math.random() - 0.5) * 3;
        
        return {
            id: `CLAIM-${1000 + i}`,
            claimant_name: names[Math.floor(Math.random() * names.length)],
            village: villages[Math.floor(Math.random() * villages.length)],
            gram_panchayat: "Gram Panchayat " + Math.floor(Math.random() * 10 + 1),
            district: districts[Math.floor(Math.random() * districts.length)],
            claim_type: types[Math.floor(Math.random() * types.length)],
            status: statuses[Math.floor(Math.random() * statuses.length)],
            latitude: lat,
            longitude: lon,
            area: (Math.random() * 5 + 1).toFixed(2),
            date_filed: `2023-${Math.floor(Math.random() * 12) + 1}-${Math.floor(Math.random() * 28) + 1}`,
            images: Math.random() > 0.7 ? [
                "https://via.placeholder.com/100x75.png?text=Land+Photo",
                "https://via.placeholder.com/100x75.png?text=Document"
            ] : []
        };
    });
}
}

document.addEventListener('DOMContentLoaded', function() {
    // Initialize UI elements
    initUI();
    
    // Initialize map after UI is ready
    initMap();
});

function initUI() {
    // Set up info panel toggle
    const infoButton = document.getElementById('info-button');
    const infoPanel = document.querySelector('.info-panel');
    const closeInfoBtn = document.getElementById('close-info');
    
    infoButton.addEventListener('click', () => {
        infoPanel.style.display = infoPanel.style.display === 'block' ? 'none' : 'block';
    });
    
    closeInfoBtn.addEventListener('click', () => {
        infoPanel.style.display = 'none';
    });
    
    // Set up filter panel toggle
    const filterButton = document.getElementById('filter-button');
    const filterPanel = document.querySelector('.filter-panel');
    const closeFilterBtn = document.getElementById('close-filter');
    
    filterButton.addEventListener('click', () => {
        filterPanel.style.display = filterPanel.style.display === 'block' ? 'none' : 'block';
    });
    
    closeFilterBtn.addEventListener('click', () => {
        filterPanel.style.display = 'none';
    });
    
    // Apply filters button
    const applyFiltersBtn = document.getElementById('apply-filters');
    applyFiltersBtn.addEventListener('click', applyFilters);
}

function initMap() {
    // Function content moved to the top event listener
}

// Function to process and display claims
function processAndDisplayClaims(data, districtLayer) {
    try {
        let features = [];
        
        // Handle different data formats
        if (data.features && Array.isArray(data.features)) {
            // Standard GeoJSON format
            features = data.features;
        } else if (Array.isArray(data)) {
            // Array of claim objects
            features = data.map(claim => ({
                type: "Feature",
                geometry: {
                    type: "Point",
                    coordinates: [claim.longitude, claim.latitude]
                },
                properties: claim
            }));
        }
        
        if (features.length === 0) {
            throw new Error("No valid claims data found");
        }
        
        logDebug(`Processing ${features.length} claims`);
        
        // Store active claims for filtering
        activeClaims = features;
        
        // Get status colors
        const statusColors = {
            "Approved": "#4CAF50",  // Green
            "Pending": "#FF9800",   // Orange
            "Rejected": "#F44336",  // Red
            "Under Review": "#2196F3" // Blue
        };
        
        // Create a marker cluster group for better performance
        clusterGroup = L.markerClusterGroup({
            disableClusteringAtZoom: 15,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true,
            maxClusterRadius: 40
        });
        
        // Create claims layer
        claimsLayer = L.geoJSON(features, {
            pointToLayer: (feature, latlng) => {
                // Get claim status and appropriate color
                const status = feature.properties.status || "Unknown";
                const color = statusColors[status] || "#9E9E9E"; // Default gray if status unknown
                
                // Create circular marker
                return L.circleMarker(latlng, {
                    radius: 8,
                    fillColor: color,
                    color: "#000",
                    weight: 1,
                    opacity: 1,
                    fillOpacity: 0.8
                });
            },
            onEachFeature: (feature, layer) => {
                // Extract properties for popup
                const props = feature.properties;
                const name = props.name || props.claimant_name || "Unknown";
                const village = props.village || "N/A";
                const panchayat = props.gram_panchayat || props.panchayat || "N/A";
                const type = props.claim_type || props.type || "N/A";
                const status = props.status || "Unknown";
                const statusColor = statusColors[status] || "#9E9E9E";
                const district = props.district || "N/A";
                const area = props.area ? `${props.area} acres` : "N/A";
                const dateFiled = props.date_filed || props.date || "N/A";
                
                // Create popup content with enhanced styling
                let popupContent = `
                    <div class="claim-popup">
                        <h4>${name}</h4>
                        <div class="claim-status" style="background-color: ${statusColor};">${status}</div>
                        <table class="claim-details">
                            <tr><td><strong>ID:</strong></td><td>${props.id || "N/A"}</td></tr>
                            <tr><td><strong>Village:</strong></td><td>${village}</td></tr>
                            <tr><td><strong>Panchayat:</strong></td><td>${panchayat}</td></tr>
                            <tr><td><strong>District:</strong></td><td>${district}</td></tr>
                            <tr><td><strong>Type:</strong></td><td>${type}</td></tr>
                            <tr><td><strong>Area:</strong></td><td>${area}</td></tr>
                            <tr><td><strong>Filed on:</strong></td><td>${dateFiled}</td></tr>
                        </table>
                `;
                
                // Add images if available
                if (props.images && props.images.length > 0) {
                    popupContent += '<div class="claim-images">';
                    props.images.forEach((img, i) => {
                        if (i < 3) { // Limit to 3 images
                            popupContent += `<img src="${img}" alt="Claim image ${i+1}">`;
                        }
                    });
                    popupContent += '</div>';
                }
                
                // Add action buttons
                popupContent += `
                    <div class="popup-actions">
                        <button class="popup-btn" onclick="zoomToClaim('${props.id || ""}')">View Details</button>
                    </div>
                </div>`;
                
                // Add popup to marker
                layer.bindPopup(popupContent, {
                    maxWidth: 350
                });
                
                // Add hover effect
                layer.on({
                    mouseover: function() {
                        this.setStyle({
                            weight: 3,
                            radius: 10
                        });
                    },
                    mouseout: function() {
                        this.setStyle({
                            weight: 1,
                            radius: 8
                        });
                    }
                });
                
                // Add to cluster group
                clusterGroup.addLayer(layer);
            }
        });
        
        // Add cluster group to map
        map.addLayer(clusterGroup);
        
        // Update claims status
        const claimsStatus = document.getElementById('claims-status');
        if (claimsStatus) {
            claimsStatus.className = 'status-light success';
        }
        
        // Add layer control with base layers
        const baseMaps = {
            "Street Map": L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }),
            "Satellite": L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
                maxZoom: 20,
                subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
                attribution: '© Google Maps'
            }),
            "Terrain": L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
                maxZoom: 17,
                attribution: '© OpenTopoMap'
            })
        };
        
        // Make sure the first base layer is active
        baseMaps["Street Map"].addTo(map);
        
        const overlays = {
            "District Boundaries": districtLayer,
            "FRA Claims": clusterGroup
        };
        
        L.control.layers(baseMaps, overlays, {collapsed: false}).addTo(map);
        
        // Add legend for claims
        addClaimsLegend();
        
        logDebug('Claims data loaded and displayed successfully');
        
    } catch (error) {
        logDebug(`Error processing claims: ${error.message}`, true);
        const claimsStatus = document.getElementById('claims-status');
        if (claimsStatus) {
            claimsStatus.className = 'status-light error';
        }
    }
}

// Function for filtering claims
function applyFilters() {
    const statusFilters = Array.from(document.querySelectorAll('input[name="status"]:checked'))
        .map(input => input.value);
    
    const typeFilters = Array.from(document.querySelectorAll('input[name="type"]:checked'))
        .map(input => input.value);
    
    logDebug(`Applying filters: Status=${statusFilters.join(',')} Type=${typeFilters.join(',')}`);
    
    // Remove existing cluster group from map
    if (clusterGroup) {
        map.removeLayer(clusterGroup);
    }
    
    // Create new cluster group
    clusterGroup = L.markerClusterGroup({
        disableClusteringAtZoom: 15,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false
    });
    
    // Filter claims based on selected filters
    const filteredClaims = activeClaims.filter(feature => {
        const status = feature.properties.status || "Unknown";
        const type = feature.properties.claim_type || feature.properties.type || "Individual";
        
        return statusFilters.includes(status) && typeFilters.includes(type);
    });
    
    logDebug(`Filtered claims: ${filteredClaims.length} of ${activeClaims.length}`);
    
    // Status colors
    const statusColors = {
        "Approved": "#4CAF50",
        "Pending": "#FF9800",
        "Rejected": "#F44336",
        "Under Review": "#2196F3"
    };
    
    // Create new markers for filtered claims
    L.geoJSON(filteredClaims, {
        pointToLayer: (feature, latlng) => {
            const status = feature.properties.status || "Unknown";
            const color = statusColors[status] || "#9E9E9E";
            
            return L.circleMarker(latlng, {
                radius: 8,
                fillColor: color,
                color: "#000",
                weight: 1,
                opacity: 1,
                fillOpacity: 0.8
            });
        },
        onEachFeature: (feature, layer) => {
            const props = feature.properties;
            const name = props.name || props.claimant_name || "Unknown";
            const village = props.village || "N/A";
            const panchayat = props.gram_panchayat || props.panchayat || "N/A";
            const type = props.claim_type || props.type || "N/A";
            const status = props.status || "Unknown";
            const statusColor = statusColors[status] || "#9E9E9E";
            const district = props.district || "N/A";
            const area = props.area ? `${props.area} acres` : "N/A";
            const dateFiled = props.date_filed || props.date || "N/A";
            
            let popupContent = `
                <div class="claim-popup">
                    <h4>${name}</h4>
                    <div class="claim-status" style="background-color: ${statusColor};">${status}</div>
                    <table class="claim-details">
                        <tr><td><strong>ID:</strong></td><td>${props.id || "N/A"}</td></tr>
                        <tr><td><strong>Village:</strong></td><td>${village}</td></tr>
                        <tr><td><strong>Panchayat:</strong></td><td>${panchayat}</td></tr>
                        <tr><td><strong>District:</strong></td><td>${district}</td></tr>
                        <tr><td><strong>Type:</strong></td><td>${type}</td></tr>
                        <tr><td><strong>Area:</strong></td><td>${area}</td></tr>
                        <tr><td><strong>Filed on:</strong></td><td>${dateFiled}</td></tr>
                    </table>
            `;
            
            if (props.images && props.images.length > 0) {
                popupContent += '<div class="claim-images">';
                props.images.forEach((img, i) => {
                    if (i < 3) {
                        popupContent += `<img src="${img}" alt="Claim image ${i+1}">`;
                    }
                });
                popupContent += '</div>';
            }
            
            popupContent += `
                <div class="popup-actions">
                    <button class="popup-btn" onclick="zoomToClaim('${props.id || ""}')">View Details</button>
                </div>
            </div>`;
            
            layer.bindPopup(popupContent, {
                maxWidth: 350
            });
            
            layer.on({
                mouseover: function() {
                    this.setStyle({
                        weight: 3,
                        radius: 10
                    });
                },
                mouseout: function() {
                    this.setStyle({
                        weight: 1,
                        radius: 8
                    });
                }
            });
            
            clusterGroup.addLayer(layer);
        }
    });
    
    // Add filtered cluster group to map
    map.addLayer(clusterGroup);
    
    // Close the filter panel
    document.querySelector('.filter-panel').style.display = 'none';
}

// Function to zoom to a specific claim
function zoomToClaim(claimId) {
    // Implementation would go here
    console.log(`Zooming to claim: ${claimId}`);
    // This would typically involve finding the claim by ID and zooming to it
}

// Function to zoom to a specific district
function zoomToDistrict(element) {
    const districtName = element.getAttribute('data-district');
    console.log(`Zooming to district: ${districtName}`);
    // This would typically involve finding the district by name and zooming to it
}

// Function to add claims legend
function addClaimsLegend() {
    const legend = L.control({position: 'bottomleft'});
    
    legend.onAdd = function() {
        const div = L.DomUtil.create('div', 'claims-legend');
        div.innerHTML = '<h4>FRA Claims Status</h4>';
        
        const statuses = [
            {name: 'Approved', color: '#4CAF50', icon: 'check-circle'},
            {name: 'Pending', color: '#FF9800', icon: 'clock'},
            {name: 'Rejected', color: '#F44336', icon: 'times-circle'},
            {name: 'Under Review', color: '#2196F3', icon: 'search'},
            {name: 'Unknown', color: '#9E9E9E', icon: 'question-circle'}
        ];
        
        statuses.forEach(status => {
            div.innerHTML += `
                <div class="legend-item">
                    <span class="legend-color" style="background-color: ${status.color}"></span>
                    <span>${status.name}</span>
                </div>
            `;
        });
        
        return div;
    };
    
    legend.addTo(map);
}

// Custom Avatar Icon
function createAvatarIcon() {
    return L.icon({
        iconUrl: '/static/pin.png',
        iconSize: [40, 40], // size of the icon
        iconAnchor: [20, 40], // point of the icon which will correspond to marker's location
        popupAnchor: [0, -40], // where the popup opens relative to the iconAnchor
        className: 'pulse-icon' // add pulsing animation
    });
}

// Function to update user location
function updateAvatar(lat, lng) {
    if (myMarker) {
        map.removeLayer(myMarker);
    }
    myMarker = L.marker([lat, lng], {icon: createAvatarIcon()})
        .addTo(map)
        .bindPopup("<b>You are here</b>")
        .openPopup();
}

// Initialize the location tracker
function initLocationTracker() {
    const locationStatus = document.getElementById('location-status');
    
    if (!locationStatus) return;
    
    // Update status to waiting
    locationStatus.className = 'status-light waiting';
    
    if (navigator.geolocation) {
        navigator.geolocation.watchPosition(
            function(position) {
                var lat = position.coords.latitude;
                var lng = position.coords.longitude;
                console.log("My Location:", lat, lng);

                // Update status to success
                locationStatus.className = 'status-light success';
                
                updateAvatar(lat, lng);
                
                // Only zoom to location on first position fix
                if (!window.hasSetInitialPosition) {
                    map.setView([lat, lng], 13);
                    window.hasSetInitialPosition = true;
                }
                
                // Log coordinates to debug panel
                logDebug(`Location updated: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
            },
            function(error) {
                console.error("Error getting location:", error);
                
                // Update status to error
                locationStatus.className = 'status-light error';
                
                logDebug(`Location error: ${error.message}`, true);
                
                // Show a more user-friendly notification instead of alert
                const notification = document.createElement('div');
                notification.className = 'notification error';
                notification.innerHTML = `
                    <i class="fas fa-exclamation-triangle"></i>
                    <span>Location access denied. Please enable GPS.</span>
                    <button class="close-notification"><i class="fas fa-times"></i></button>
                `;
                document.body.appendChild(notification);
                
                // Remove notification after clicking close button
                notification.querySelector('.close-notification').addEventListener('click', function() {
                    notification.remove();
                });
                
                // Auto-remove after 10 seconds
                setTimeout(() => {
                    if (document.body.contains(notification)) {
                        notification.remove();
                    }
                }, 10000);
            },
            { enableHighAccuracy: true }
        );
    } else {
        // Update status to error
        locationStatus.className = 'status-light error';
        
        logDebug("Geolocation not supported", true);
        
        // Show notification
        const notification = document.createElement('div');
        notification.className = 'notification error';
        notification.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <span>Geolocation is not supported by this browser.</span>
            <button class="close-notification"><i class="fas fa-times"></i></button>
        `;
        document.body.appendChild(notification);
        
        // Remove notification after clicking close button
        notification.querySelector('.close-notification').addEventListener('click', function() {
            notification.remove();
        });
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (document.body.contains(notification)) {
                notification.remove();
            }
        }, 10000);
    }
}

// Main initialization function
function initApp() {
    // Initialize map
    map = L.map('map', {
        zoomControl: false,
        attributionControl: false
    }).setView([23.25, 77.41], 6); // Center: Madhya Pradesh
    
    // Add zoom control to the top-left corner
    L.control.zoom({
        position: 'topleft'
    }).addTo(map);
    
    // Add attribution control to bottom-right
    L.control.attribution({
        position: 'bottomright',
        prefix: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    
    // Add default tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
    
    // Initialize UI components
    initUI();
    
    // Load GeoJSON data
    loadGeoJSON();
    
    // Initialize location tracker
    initLocationTracker();
    
    // Show info panel after 2 seconds
    setTimeout(() => {
        document.querySelector('.info-panel').style.display = 'block';
    }, 2000);
}

// Start the application when DOM is fully loaded
document.addEventListener('DOMContentLoaded', initApp);