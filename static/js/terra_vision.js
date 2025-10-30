// State variables
let map = null;
let baseLayer = null;
let satelliteLayer = null;
let claimMarkers = null;
let districtBoundaries = null;
let currentFilters = {
    status: [],
    dateRange: { from: null, to: null },
    areaRange: { min: 0, max: 100 }
};

let districts = null;
let claims = null;

// Initialize map function
function initializeMap() {
    // Initialize map
    map = L.map('map').setView([23.2599, 77.4126], 7); // Centered on Madhya Pradesh

    // Add tile layers
    baseLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    });

    satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '© Esri',
        maxZoom: 19
    });

    // Add base layer by default
    baseLayer.addTo(map);

    // Layer groups
    claimMarkers = L.layerGroup().addTo(map);
    districtBoundaries = L.layerGroup().addTo(map);
    
    console.log('Map initialized successfully');
}

// Initialize application
async function initializeApp() {
    try {
        console.log('Starting Terra Vision initialization...');
        
        // Initialize the map first
        initializeMap();
        // Show loading overlay
        const loadingOverlay = document.getElementById('map-loading');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'flex';
        }
        
        // Load districts GeoJSON
        try {
            const districtResponse = await fetch('/static/mp_districts.geojson');
            if (districtResponse.ok) {
                districts = await districtResponse.json();
                console.log('Districts loaded successfully');
            } else {
                console.warn('Districts file not found, continuing without boundaries');
            }
        } catch (districtError) {
            console.warn('Could not load districts:', districtError);
        }
        
        // Load claims data
        const claimsResponse = await fetch('/api/claims-flat');
        if (!claimsResponse.ok) {
            throw new Error('Failed to load claims data');
        }
        claims = await claimsResponse.json();
        
        console.log(`Loaded ${claims.length} claims from database`);
        
        // Initialize UI components
        if (districts && districts.features) {
            renderDistricts();
        }
        
        if (claims && claims.length > 0) {
            renderClaims();
            updateStatistics();
        } else {
            console.warn('No claims data available');
        }
        
        setupEventListeners();
        setupSearch();
        
        // Hide loading overlay with fade
        setTimeout(() => {
            if (loadingOverlay) {
                loadingOverlay.style.transition = 'opacity 0.3s';
                loadingOverlay.style.opacity = '0';
                setTimeout(() => {
                    loadingOverlay.style.display = 'none';
                }, 300);
            }
        }, 600);
        
        // Show success notification
        if (claims && claims.length > 0) {
            showNotification(`Successfully loaded ${claims.length} claims`, 'success');
        }
        
    } catch (error) {
        console.error('Error initializing application:', error);
        showNotification('Error loading data. Please refresh the page.', 'error');
        // Hide loading overlay even on error
        const loadingOverlay = document.getElementById('map-loading');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'none';
        }
    }
}

// Render district boundaries
function renderDistricts() {
    L.geoJSON(districts, {
        style: {
            color: '#3b82f6',
            weight: 2,
            fillOpacity: 0.05,
            fillColor: '#3b82f6'
        },
        onEachFeature: (feature, layer) => {
            const districtName = feature.properties.DISTRICT || feature.properties.district || 'Unknown';
            
            layer.bindTooltip(districtName, {
                permanent: false,
                direction: 'center',
                className: 'district-tooltip'
            });
            
            layer.on({
                mouseover: (e) => {
                    e.target.setStyle({
                        fillOpacity: 0.2,
                        weight: 3
                    });
                },
                mouseout: (e) => {
                    e.target.setStyle({
                        fillOpacity: 0.05,
                        weight: 2
                    });
                },
                click: (e) => {
                    map.fitBounds(e.target.getBounds(), { padding: [50, 50] });
                    filterClaimsByDistrict(districtName);
                    showNotification(`Viewing claims in ${districtName}`, 'info');
                }
            });
        }
    }).addTo(districtBoundaries);
}

// Render claim markers
function renderClaims(filteredClaims = claims) {
    if (!claimMarkers) {
        console.error('Claim markers layer not initialized');
        return;
    }
    
    claimMarkers.clearLayers();
    
    if (!filteredClaims || filteredClaims.length === 0) {
        console.log('No claims to render');
        return;
    }
    
    let renderedCount = 0;
    filteredClaims.forEach(claim => {
        if (!claim.latitude || !claim.longitude) return;
        // Map backend keys to frontend expected keys
        const mappedClaim = {
            id: claim.id,
            claimant_name: claim.claimed_name, // backend key is claimed_name
            status: claim.status,
            area_claimed: claim.area_acres, // backend key is area_acres
            district: claim.district,
            panchayat: claim.panchayat,
            village: claim.village,
            claim_type: claim.claim_type,
            latitude: claim.latitude,
            longitude: claim.longitude
        };
        const marker = L.marker([mappedClaim.latitude, mappedClaim.longitude], {
            icon: getMarkerIcon(mappedClaim.status)
        });
        marker.bindPopup(createClaimPopup(mappedClaim));
        marker.on('click', () => showClaimDetails(mappedClaim));
        marker.addTo(claimMarkers);
        renderedCount++;
    });
    
    console.log(`Rendered ${renderedCount} claim markers on map`);
}

// Create custom marker icons based on status
function getMarkerIcon(status) {
    const colors = {
        approved: '#059669',
        pending: '#d97706',
        rejected: '#dc2626'
    };
    
    return L.divIcon({
        className: 'custom-marker',
        html: `<span class="material-icons" style="color: ${colors[status]}">place</span>`,
        iconSize: [24, 24],
        iconAnchor: [12, 24],
        popupAnchor: [0, -24]
    });
}

// Create popup content for claims
function createClaimPopup(claim) {
    return `
        <div class="claim-popup">
            <h3>${claim.claimant_name || claim.claimed_name || 'N/A'}</h3>
            <p><strong>Status:</strong> ${claim.status}</p>
            <p><strong>Area:</strong> ${claim.area_claimed || claim.area_acres || 'N/A'} ha</p>
            <button onclick="showClaimDetails('${claim.id}')" class="popup-btn">
                View Details
            </button>
        </div>
    `;
}

// Show detailed claim information in side panel
function showClaimDetails(claim) {
    const panel = document.getElementById('info-panel');
    const content = panel.querySelector('.panel-content');
    
    if (!panel || !content) {
        console.error('Panel elements not found');
        return;
    }
    
    content.innerHTML = `
        <div class="claim-details">
            <div class="detail-group">
                <h4>Claimant Information</h4>
                <p><strong>Name:</strong> ${claim.claimant_name || claim.claimed_name || 'N/A'}</p>
                <p><strong>Panchayat:</strong> ${claim.panchayat || 'N/A'}</p>
            </div>
            <div class="detail-group">
                <h4>Claim Details</h4>
                <p><strong>Status:</strong> <span class="status-badge ${claim.status}">${claim.status}</span></p>
                <p><strong>Area Claimed:</strong> ${claim.area_claimed || claim.area_acres || 'N/A'} ha</p>
                <p><strong>Type:</strong> ${claim.claim_type || 'N/A'}</p>
            </div>
            <div class="detail-group">
                <h4>Location</h4>
                <p><strong>District:</strong> ${claim.district}</p>
                <p><strong>Village:</strong> ${claim.village}</p>
                <p><strong>Coordinates:</strong> ${claim.latitude}, ${claim.longitude}</p>
            </div>
        </div>
    `;
    
    panel.classList.add('active');
    
    // Set focus to close button for accessibility
    setTimeout(() => {
        const closeBtn = panel.querySelector('.close-btn');
        if (closeBtn) {
            closeBtn.focus();
        }
    }, 100);
    
    // Announce to screen readers
    announceToScreenReader(`Viewing details for claim by ${claim.claimant_name || claim.claimed_name || 'unknown claimant'}`);
}

// Update statistics display
function updateStatistics() {
    const stats = {
        total: claims.length,
        approved: claims.filter(c => c.status === 'approved').length,
        pending: claims.filter(c => c.status === 'pending').length,
        rejected: claims.filter(c => c.status === 'rejected').length
    };
    
    Object.entries(stats).forEach(([key, value]) => {
        const element = document.getElementById(`${key}-claims`);
        if (element) {
            // Animate counter
            animateCounter(element, value);
        }
    });
}

// Filter claims based on current filters
function filterClaims() {
    let filtered = claims;
    
    // Filter by status
    if (currentFilters.status.length > 0) {
        filtered = filtered.filter(claim => currentFilters.status.includes(claim.status));
    }
    
    // Filter by date range
    if (currentFilters.dateRange.from && currentFilters.dateRange.to) {
        filtered = filtered.filter(claim => {
            const claimDate = new Date(claim.filing_date);
            return claimDate >= currentFilters.dateRange.from && 
                   claimDate <= currentFilters.dateRange.to;
        });
    }
    
    // Filter by area range
    filtered = filtered.filter(claim => 
        claim.area_claimed >= currentFilters.areaRange.min && 
        claim.area_claimed <= currentFilters.areaRange.max
    );
    
    renderClaims(filtered);
}

// Filter claims by district
function filterClaimsByDistrict(district) {
    const filtered = claims.filter(claim => claim.district === district);
    renderClaims(filtered);
}

// Setup event listeners
function setupEventListeners() {
    // Status filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const status = chip.dataset.status;
            chip.classList.toggle('active');
            
            if (chip.classList.contains('active')) {
                currentFilters.status.push(status);
            } else {
                currentFilters.status = currentFilters.status.filter(s => s !== status);
            }
            
            filterClaims();
            
            // Show feedback
            const activeCount = document.querySelectorAll('.filter-chip.active').length;
            if (activeCount > 0) {
                showNotification(`${activeCount} filter(s) applied`, 'info');
            }
        });
        
        // Keyboard navigation for chips
        chip.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                chip.click();
            }
        });
    });
    
    // Date range inputs
    const dateFrom = document.getElementById('date-from');
    const dateTo = document.getElementById('date-to');
    
    if (dateFrom && dateTo) {
        [dateFrom, dateTo].forEach(input => {
            input.addEventListener('change', () => {
                currentFilters.dateRange = {
                    from: dateFrom.value ? new Date(dateFrom.value) : null,
                    to: dateTo.value ? new Date(dateTo.value) : null
                };
                filterClaims();
            });
        });
    }
    
    // Area range slider
    const areaRange = document.getElementById('area-range');
    if (areaRange) {
        areaRange.addEventListener('input', () => {
            const value = parseInt(areaRange.value);
            document.getElementById('area-min').textContent = '0 ha';
            document.getElementById('area-max').textContent = `${value} ha`;
            
            currentFilters.areaRange = {
                min: 0,
                max: value
            };
        });
        
        areaRange.addEventListener('change', () => {
            filterClaims();
        });
    }
    
    // Layer toggles
    const satelliteToggle = document.getElementById('satellite-layer');
    if (satelliteToggle) {
        satelliteToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                map.removeLayer(baseLayer);
                satelliteLayer.addTo(map);
                showNotification('Satellite view enabled', 'info');
            } else {
                map.removeLayer(satelliteLayer);
                baseLayer.addTo(map);
                showNotification('Street view enabled', 'info');
            }
        });
    }
    
    // Close info panel
    const closeBtn = document.querySelector('.close-btn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            document.getElementById('info-panel').classList.remove('active');
        });
    }
    
    // Escape key to close panel
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const panel = document.getElementById('info-panel');
            if (panel && panel.classList.contains('active')) {
                panel.classList.remove('active');
            }
        }
    });
    
    // Fullscreen toggle
    const fullscreenBtn = document.getElementById('fullscreen');
    if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
                fullscreenBtn.querySelector('.material-icons').textContent = 'fullscreen_exit';
                fullscreenBtn.setAttribute('aria-label', 'Exit fullscreen mode');
            } else {
                document.exitFullscreen();
                fullscreenBtn.querySelector('.material-icons').textContent = 'fullscreen';
                fullscreenBtn.setAttribute('aria-label', 'Toggle fullscreen mode');
            }
        });
    }
    
    // Theme toggle
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
    
    // Export button
    const exportBtn = document.getElementById('export-tool');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            const dataStr = JSON.stringify(claims, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'terra_vision_claims_export.json';
            link.click();
            showNotification('Data exported successfully', 'success');
        });
    }
    
    // Filter action buttons
    const applyFilterBtn = document.getElementById('apply-filter');
    const resetFilterBtn = document.getElementById('reset-filter');
    
    if (applyFilterBtn) {
        applyFilterBtn.addEventListener('click', () => {
            filterClaims();
            showNotification('Filters applied successfully', 'success');
        });
    }
    
    if (resetFilterBtn) {
        resetFilterBtn.addEventListener('click', () => {
            // Reset all filters
            currentFilters = {
                status: [],
                dateRange: { from: null, to: null },
                areaRange: { min: 0, max: 100 }
            };
            
            // Reset UI
            document.querySelectorAll('.filter-chip').forEach(chip => {
                chip.classList.remove('active');
            });
            
            if (dateFrom) dateFrom.value = '';
            if (dateTo) dateTo.value = '';
            if (areaRange) areaRange.value = 100;
            
            const searchInput = document.getElementById('location-search');
            if (searchInput) searchInput.value = '';
            
            // Render all claims
            renderClaims(claims);
            updateStatistics();
            showNotification('All filters reset', 'info');
        });
    }
}

// Toggle dark/light theme
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const themeIcon = document.querySelector('#theme-toggle .material-icons');
    themeIcon.textContent = document.body.classList.contains('dark-theme') ? 'light_mode' : 'dark_mode';
}

// Show notification
function showNotification(message, type = 'info') {
    // Implementation for showing notifications
    console.log(`${type}: ${message}`);
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeApp);

// Add smooth scroll behavior
document.documentElement.style.scrollBehavior = 'smooth';

// Add notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        border-radius: 0.5rem;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        z-index: 9999;
        animation: slideInRight 0.3s ease-out;
        max-width: 300px;
        font-weight: 500;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Add counter animation for statistics
function animateCounter(element, target) {
    const duration = 1000;
    const start = 0;
    const increment = target / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 16);
}

// Add search functionality with debounce
let searchTimeout;
function setupSearch() {
    const searchInput = document.getElementById('location-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const query = e.target.value.toLowerCase();
                if (query.length > 0) {
                    const filtered = claims.filter(claim => 
                        claim.district?.toLowerCase().includes(query) ||
                        claim.village?.toLowerCase().includes(query) ||
                        claim.panchayat?.toLowerCase().includes(query)
                    );
                    renderClaims(filtered);
                    showNotification(`Found ${filtered.length} matching claims`, 'info');
                    announceToScreenReader(`Search found ${filtered.length} matching claims`);
                } else {
                    renderClaims(claims);
                }
            }, 300);
        });
    }
}

// Announce messages to screen readers
function announceToScreenReader(message) {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    document.body.appendChild(announcement);
    
    setTimeout(() => {
        announcement.remove();
    }, 1000);
}

// Add screen reader only class to CSS
const accessibilityStyles = document.createElement('style');
accessibilityStyles.textContent = `
    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border-width: 0;
    }
`;
document.head.appendChild(accessibilityStyles);