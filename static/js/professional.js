// Professional FRA Claims Map Application
class FRAClaimsMap {
    constructor() {
        this.map = null;
        this.districtsLayer = null;
        this.claimsLayer = null;
        this.allDistricts = [];
        this.allClaims = [];
        this.filteredClaims = [];
        this.currentFilters = {
            status: '',
            type: '',
            areaMin: null,
            areaMax: null
        };
        this.isLoading = false;
        
        this.init();
    }

    async init() {
        try {
            this.showLoading(true);
            await this.initializeMap();
            await this.loadDistrictBoundaries();
            await this.loadAllClaims();
            this.setupEventListeners();
            this.updateStatistics();
            this.showLoading(false);
            console.log('FRA Claims Map initialized successfully');
        } catch (error) {
            console.error('Error initializing FRA Claims Map:', error);
            this.showError('Failed to initialize map. Please refresh the page.');
            this.showLoading(false);
        }
    }

    async initializeMap() {
        // Initialize Leaflet map
        this.map = L.map('map', {
            center: [23.5, 78.5],
            zoom: 6,
            zoomControl: false,
            attributionControl: true
        });

        // Add zoom control to bottom right
        L.control.zoom({
            position: 'bottomright'
        }).addTo(this.map);

        // Add base tile layer
        const baseLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        });

        // Add satellite layer
        const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles © Esri',
            maxZoom: 18
        });

        // Layer control
        const baseMaps = {
            "Street Map": baseLayer,
            "Satellite": satelliteLayer
        };

        baseLayer.addTo(this.map);
        this.layerControl = L.control.layers(baseMaps, null, { position: 'topright' }).addTo(this.map);

        // Add scale control
        L.control.scale({ position: 'bottomleft' }).addTo(this.map);

        // Add database status indicator
        this.addDatabaseStatusIndicator();

        // Add legend
        this.addLegend();

        console.log('Map initialized successfully');
    }

    async loadDistrictBoundaries() {
        try {
            const response = await fetch('/static/mp.geojson');
            if (!response.ok) {
                throw new Error(`Failed to load district boundaries: ${response.status}`);
            }
            
            const geoData = await response.json();
            
            if (!geoData || !geoData.features) {
                throw new Error('Invalid GeoJSON data');
            }

            this.districtsLayer = L.geoJSON(geoData, {
                style: {
                    color: '#2c3e50',
                    weight: 2,
                    fillOpacity: 0.1,
                    fillColor: '#ecf0f1'
                },
                onEachFeature: (feature, layer) => this.onEachDistrict(feature, layer)
            }).addTo(this.map);

            console.log('District boundaries loaded successfully');
        } catch (error) {
            console.error('Error loading district boundaries:', error);
            this.showError('Failed to load district boundaries');
        }
    }

    onEachDistrict(feature, layer) {
        const district = feature.properties.dtname || 
                        feature.properties.DISTRICT || 
                        feature.properties.NAME_1 || 
                        feature.properties.name || 
                        'Unknown District';

        if (district !== 'Unknown District') {
            this.allDistricts.push({
                name: district,
                bounds: layer.getBounds(),
                layer: layer
            });
        }

        // Add hover effects
        layer.on({
            mouseover: (e) => {
                const layer = e.target;
                layer.setStyle({
                    weight: 3,
                    fillOpacity: 0.2,
                    fillColor: '#3498db'
                });
            },
            mouseout: (e) => {
                this.districtsLayer.resetStyle(e.target);
            },
            click: (e) => this.onDistrictClick(feature, layer)
        });

        layer.bindTooltip(district, {
            permanent: false,
            direction: 'center',
            className: 'district-tooltip'
        });
    }

    async onDistrictClick(feature, layer) {
        const district = feature.properties.dtname || 
                        feature.properties.DISTRICT || 
                        feature.properties.NAME_1 || 
                        feature.properties.name || 
                        'Unknown District';

        try {
            this.showLoading(true);
            
            const response = await fetch(`/api/claims/${district}`);
            if (!response.ok) {
                throw new Error(`API returned status: ${response.status}`);
            }
            
            const claims = await response.json();
            
            if (!claims || claims.length === 0) {
                layer.bindPopup(this.createEmptyPopupContent(district)).openPopup();
                return;
            }

            const popupContent = this.createClaimsPopupContent(district, claims);
            layer.bindPopup(popupContent, {
                maxWidth: 400,
                maxHeight: 500,
                className: 'claims-popup'
            }).openPopup();

            // Highlight district
            layer.setStyle({
                weight: 4,
                fillOpacity: 0.3,
                fillColor: '#3498db'
            });

        } catch (error) {
            console.error(`Error fetching claims for ${district}:`, error);
            layer.bindPopup(this.createErrorPopupContent(district, error.message)).openPopup();
        } finally {
            this.showLoading(false);
        }
    }

    async loadAllClaims() {
        try {
            const response = await fetch('/api/claims');
            if (!response.ok) {
                throw new Error(`Failed to load claims: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data && data.features) {
                this.allClaims = data.features;
                this.filteredClaims = [...this.allClaims];
                this.displayClaims();
            }
            
            console.log(`Loaded ${this.allClaims.length} claims`);
        } catch (error) {
            console.error('Error loading claims:', error);
            this.showError('Failed to load claims data');
        }
    }

    displayClaims() {
        // Remove existing claims layer
        if (this.claimsLayer) {
            this.map.removeLayer(this.claimsLayer);
        }

        // Create new claims layer
        this.claimsLayer = L.geoJSON(this.filteredClaims, {
            pointToLayer: (feature, latlng) => {
                const status = feature.properties.status || 'Unknown';
                const color = this.getStatusColor(status);
                
                return L.circleMarker(latlng, {
                    radius: 8,
                    fillColor: color,
                    color: '#ffffff',
                    weight: 2,
                    fillOpacity: 0.8,
                    className: `claim-marker claim-${status.toLowerCase()}`
                });
            },
            onEachFeature: (feature, layer) => {
                const popupContent = this.createClaimPopupContent(feature.properties);
                layer.bindPopup(popupContent, {
                    maxWidth: 300,
                    className: 'claim-popup'
                });
                
                layer.on({
                    mouseover: function() {
                        this.setRadius(12);
                    },
                    mouseout: function() {
                        this.setRadius(8);
                    }
                });
            }
        });

        // Add to layer control
        if (this.layerControl) {
            this.layerControl.addOverlay(this.claimsLayer, 'FRA Claims');
        }

        // Add to map by default
        this.claimsLayer.addTo(this.map);
    }

    setupEventListeners() {
        // Search functionality
        this.setupDistrictSearch();
        
        // Filter controls
        document.getElementById('apply-filters').addEventListener('click', () => this.applyFilters());
        document.getElementById('clear-filters').addEventListener('click', () => this.clearFilters());
        
        // Quick actions
        document.getElementById('zoom-to-mp').addEventListener('click', () => this.zoomToMP());
        document.getElementById('toggle-satellite').addEventListener('click', () => this.toggleSatellite());
        document.getElementById('show-all-claims').addEventListener('click', () => this.showAllClaims());
        
        // Map controls
        document.getElementById('fullscreen-btn').addEventListener('click', () => this.toggleFullscreen());
        document.getElementById('refresh-btn').addEventListener('click', () => this.refreshMap());
        document.getElementById('layers-btn').addEventListener('click', () => this.toggleLayerControl());
        
        // Help modal
        document.getElementById('help-btn').addEventListener('click', () => this.showHelpModal());
        document.getElementById('close-help').addEventListener('click', () => this.hideHelpModal());
        
        // Export functionality
        document.getElementById('export-btn').addEventListener('click', () => this.exportData());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    setupDistrictSearch() {
        const searchInput = document.getElementById('district-search');
        const resultsDiv = document.getElementById('search-results');

        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            
            if (query.length < 2) {
                resultsDiv.style.display = 'none';
                return;
            }

            const matches = this.allDistricts.filter(d => 
                d.name.toLowerCase().includes(query)
            );

            if (matches.length === 0) {
                resultsDiv.innerHTML = '<div class="search-result-item">No districts found</div>';
            } else {
                resultsDiv.innerHTML = matches.map(district => 
                    `<div class="search-result-item" data-district="${district.name}">
                        <i class="fas fa-map-marker-alt"></i> ${district.name}
                    </div>`
                ).join('');
            }

            resultsDiv.style.display = 'block';
        });

        // Handle search result clicks
        resultsDiv.addEventListener('click', (e) => {
            if (e.target.classList.contains('search-result-item')) {
                const districtName = e.target.dataset.district;
                const district = this.allDistricts.find(d => d.name === districtName);
                
                if (district) {
                    this.map.fitBounds(district.bounds);
                    district.layer.fire('click');
                    searchInput.value = '';
                    resultsDiv.style.display = 'none';
                }
            }
        });

        // Hide results when clicking outside
        document.addEventListener('click', (e) => {
            if (!searchInput.contains(e.target) && !resultsDiv.contains(e.target)) {
                resultsDiv.style.display = 'none';
            }
        });
    }

    applyFilters() {
        const statusFilter = document.getElementById('status-filter').value;
        const typeFilter = document.getElementById('type-filter').value;
        const areaMin = parseFloat(document.getElementById('area-min').value) || null;
        const areaMax = parseFloat(document.getElementById('area-max').value) || null;

        this.currentFilters = { status: statusFilter, type: typeFilter, areaMin, areaMax };

        this.filteredClaims = this.allClaims.filter(claim => {
            const props = claim.properties;
            
            // Status filter
            if (statusFilter && props.status?.toLowerCase() !== statusFilter) {
                return false;
            }
            
            // Type filter
            if (typeFilter && props.claim_type?.toLowerCase() !== typeFilter) {
                return false;
            }
            
            // Area filter
            const area = parseFloat(props.area) || 0;
            if (areaMin !== null && area < areaMin) {
                return false;
            }
            if (areaMax !== null && area > areaMax) {
                return false;
            }
            
            return true;
        });

        this.displayClaims();
        this.updateStatistics();
        this.showNotification(`Applied filters. Showing ${this.filteredClaims.length} claims.`, 'success');
    }

    clearFilters() {
        document.getElementById('status-filter').value = '';
        document.getElementById('type-filter').value = '';
        document.getElementById('area-min').value = '';
        document.getElementById('area-max').value = '';

        this.currentFilters = { status: '', type: '', areaMin: null, areaMax: null };
        this.filteredClaims = [...this.allClaims];
        
        this.displayClaims();
        this.updateStatistics();
        this.showNotification('Filters cleared. Showing all claims.', 'info');
    }

    updateStatistics() {
        const stats = this.calculateStatistics(this.filteredClaims);
        
        document.getElementById('total-claims').textContent = stats.total;
        document.getElementById('approved-claims').textContent = stats.approved;
        document.getElementById('pending-claims').textContent = stats.pending;
        document.getElementById('rejected-claims').textContent = stats.rejected;
    }

    calculateStatistics(claims) {
        return claims.reduce((stats, claim) => {
            const status = claim.properties?.status?.toLowerCase() || 'unknown';
            stats.total++;
            
            switch (status) {
                case 'approved':
                    stats.approved++;
                    break;
                case 'pending':
                    stats.pending++;
                    break;
                case 'rejected':
                    stats.rejected++;
                    break;
            }
            
            return stats;
        }, { total: 0, approved: 0, pending: 0, rejected: 0 });
    }

    getStatusColor(status) {
        if (!status) return '#7f8c8d';
        
        switch (status.toLowerCase()) {
            case 'approved': return '#27ae60';
            case 'pending': return '#f39c12';
            case 'rejected': return '#e74c3c';
            default: return '#7f8c8d';
        }
    }

    createClaimsPopupContent(district, claims) {
        const stats = this.calculateStatistics(claims.map(c => ({ properties: c })));
        
        let html = `
            <div class="popup-header">
                <h3><i class="fas fa-map-marker-alt"></i> ${district}</h3>
            </div>
            <div class="claim-summary">
                <div><span class="status-dot" style="background-color:#27ae60"></span> Approved: ${stats.approved}</div>
                <div><span class="status-dot" style="background-color:#f39c12"></span> Pending: ${stats.pending}</div>
                <div><span class="status-dot" style="background-color:#e74c3c"></span> Rejected: ${stats.rejected}</div>
                <div><strong>Total: ${stats.total}</strong></div>
            </div>
            <hr>
            <div class="claims-list">
        `;

        const displayClaims = claims.slice(0, 5); // Show first 5 claims
        displayClaims.forEach(claim => {
            const statusColor = this.getStatusColor(claim.status);
            html += `
                <div class="claim-card">
                    <div class="claim-header">
                        <strong>${claim.claimed_name || 'Unknown'}</strong>
                        <span class="status-badge" style="background-color:${statusColor}">${claim.status || 'Unknown'}</span>
                    </div>
                    <div class="claim-details">
                        <div><i class="fas fa-home"></i> ${claim.village || 'N/A'}</div>
                        <div><i class="fas fa-users"></i> ${claim.panchayat || 'N/A'}</div>
                        <div><i class="fas fa-tag"></i> ${claim.claim_type || 'N/A'}</div>
                        <div><i class="fas fa-ruler"></i> ${claim.area || 'Unknown'} acres</div>
                    </div>
                </div>
            `;
        });

        if (claims.length > 5) {
            html += `<div class="more-claims">... and ${claims.length - 5} more claims</div>`;
        }

        html += '</div>';
        return html;
    }

    createClaimPopupContent(properties) {
        const statusColor = this.getStatusColor(properties.status);
        
        return `
            <div class="claim-popup-content">
                <div class="claim-header">
                    <h4>${properties.name || properties.claimed_name || 'Unknown Claimant'}</h4>
                    <span class="status-badge" style="background-color:${statusColor}">${properties.status || 'Unknown'}</span>
                </div>
                <div class="claim-details">
                    <div><i class="fas fa-map-marker-alt"></i> <strong>Village:</strong> ${properties.village || 'N/A'}</div>
                    <div><i class="fas fa-users"></i> <strong>Panchayat:</strong> ${properties.gram_panchayat || properties.panchayat || 'N/A'}</div>
                    <div><i class="fas fa-tag"></i> <strong>Type:</strong> ${properties.claim_type || 'N/A'}</div>
                    <div><i class="fas fa-ruler"></i> <strong>Area:</strong> ${properties.area || 'Unknown'}</div>
                    <div><i class="fas fa-map"></i> <strong>District:</strong> ${properties.district || 'N/A'}</div>
                </div>
            </div>
        `;
    }

    createEmptyPopupContent(district) {
        return `
            <div class="popup-header">
                <h3><i class="fas fa-map-marker-alt"></i> ${district}</h3>
            </div>
            <div class="empty-message">
                <i class="fas fa-info-circle"></i>
                <p>No FRA claims found for this district.</p>
            </div>
        `;
    }

    createErrorPopupContent(district, error) {
        return `
            <div class="popup-header">
                <h3><i class="fas fa-exclamation-triangle"></i> ${district}</h3>
            </div>
            <div class="error-message">
                <p>Error loading claims: ${error}</p>
            </div>
        `;
    }

    addDatabaseStatusIndicator() {
        const dbControl = L.control({ position: 'topleft' });
        
        dbControl.onAdd = function() {
            const div = L.DomUtil.create('div', 'db-status-indicator');
            div.innerHTML = `
                <div class="status-light" style="background-color:#f39c12"></div>
                <span>Database: Checking...</span>
            `;
            return div;
        };
        
        dbControl.addTo(this.map);
        this.checkDatabaseStatus();
    }

    async checkDatabaseStatus() {
        try {
            const response = await fetch('/api/database-status');
            const data = await response.json();
            
            const indicator = document.querySelector('.db-status-indicator');
            const light = indicator.querySelector('.status-light');
            const text = indicator.querySelector('span');
            
            if (data.connected) {
                light.style.backgroundColor = '#27ae60';
                text.innerHTML = `Database: Connected<br><small>${data.record_count || 0} claims</small>`;
            } else {
                light.style.backgroundColor = '#e74c3c';
                text.innerHTML = 'Database: Disconnected';
            }
            
            // Schedule next check
            setTimeout(() => this.checkDatabaseStatus(), 60000);
        } catch (error) {
            console.error('Database status check failed:', error);
            const indicator = document.querySelector('.db-status-indicator');
            if (indicator) {
                const light = indicator.querySelector('.status-light');
                const text = indicator.querySelector('span');
                light.style.backgroundColor = '#e74c3c';
                text.textContent = 'Database: Error';
            }
        }
    }

    addLegend() {
        const legend = L.control({ position: 'bottomright' });
        
        legend.onAdd = function() {
            const div = L.DomUtil.create('div', 'info legend');
            div.innerHTML = `
                <h4><i class="fas fa-info-circle"></i> FRA Claim Status</h4>
                <div><span class="status-dot" style="background-color:#27ae60"></span> Approved</div>
                <div><span class="status-dot" style="background-color:#f39c12"></span> Pending</div>
                <div><span class="status-dot" style="background-color:#e74c3c"></span> Rejected</div>
                <div><span class="status-dot" style="background-color:#7f8c8d"></span> Unknown</div>
            `;
            return div;
        };
        
        legend.addTo(this.map);
    }

    // Quick action methods
    zoomToMP() {
        this.map.setView([23.5, 78.5], 6);
        this.showNotification('Zoomed to Madhya Pradesh', 'info');
    }

    toggleSatellite() {
        // This would toggle between base layers
        this.showNotification('Satellite view toggled', 'info');
    }

    showAllClaims() {
        if (this.claimsLayer && this.map.hasLayer(this.claimsLayer)) {
            this.map.removeLayer(this.claimsLayer);
            this.showNotification('Claims hidden', 'info');
        } else if (this.claimsLayer) {
            this.claimsLayer.addTo(this.map);
            this.showNotification('All claims displayed', 'info');
        }
    }

    toggleFullscreen() {
        const mapContainer = document.querySelector('.map-container');
        if (!document.fullscreenElement) {
            mapContainer.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    }

    refreshMap() {
        this.showLoading(true);
        setTimeout(() => {
            this.map.invalidateSize();
            this.loadAllClaims();
            this.showNotification('Map refreshed', 'success');
            this.showLoading(false);
        }, 1000);
    }

    toggleLayerControl() {
        // Toggle layer control visibility
        const layerControl = document.querySelector('.leaflet-control-layers');
        if (layerControl.style.display === 'none') {
            layerControl.style.display = 'block';
        } else {
            layerControl.style.display = 'none';
        }
    }

    showHelpModal() {
        document.getElementById('help-modal').style.display = 'flex';
    }

    hideHelpModal() {
        document.getElementById('help-modal').style.display = 'none';
    }

    async exportData() {
        try {
            const data = {
                timestamp: new Date().toISOString(),
                filters: this.currentFilters,
                total_claims: this.filteredClaims.length,
                statistics: this.calculateStatistics(this.filteredClaims),
                claims: this.filteredClaims.map(claim => claim.properties)
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `fra_claims_export_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);

            this.showNotification('Data exported successfully', 'success');
        } catch (error) {
            console.error('Export failed:', error);
            this.showNotification('Export failed', 'error');
        }
    }

    handleKeyboardShortcuts(e) {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'f':
                    e.preventDefault();
                    document.getElementById('district-search').focus();
                    break;
                case 'h':
                    e.preventDefault();
                    this.showHelpModal();
                    break;
                case 'r':
                    e.preventDefault();
                    this.refreshMap();
                    break;
            }
        }
    }

    showLoading(show) {
        const loadingDiv = document.getElementById('map-loading');
        loadingDiv.style.display = show ? 'flex' : 'none';
        this.isLoading = show;
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type}`;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.zIndex = '2000';
        notification.style.minWidth = '300px';
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    showError(message) {
        this.showNotification(message, 'error');
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.fraMap = new FRAClaimsMap();
});