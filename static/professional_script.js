// Professional FRA Claims Management System JavaScript

class FRAClaimsApp {
    constructor() {
        this.map = null;
        this.districts = null;
        this.claims = [];
        this.allClaims = [];
        this.filteredClaims = [];
        this.markersGroup = null;
        this.clusterGroup = null;
        this.heatmapLayer = null;
        this.currentFilters = {
            status: '',
            type: '',
            district: '',
            search: ''
        };
        this.stats = {
            total: 0,
            approved: 0,
            pending: 0,
            rejected: 0,
            totalArea: 0
        };
        
        // Initialize app
        this.init();
    }

    async init() {
        try {
            this.showLoading(true);
            this.setupEventListeners();
            await this.initializeMap();
            await this.loadDistricts();
            await this.loadClaims();
            this.setupUI();
            this.checkDatabaseStatus();
            this.showLoading(false);
            this.showToast('FRA Claims System loaded successfully!', 'success');
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showToast('Failed to load application', 'error');
            this.showLoading(false);
        }
    }

    async initializeMap() {
        // Initialize Leaflet map
        this.map = L.map('map', {
            center: [23.2599, 77.4126], // Madhya Pradesh center
            zoom: 7,
            zoomControl: true,
            maxZoom: 18,
            minZoom: 6
        });

        // Add tile layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 18,
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        // Initialize marker cluster group
        this.clusterGroup = L.markerClusterGroup({
            chunkedLoading: true,
            maxClusterRadius: 50,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true
        });

        // Initialize markers group
        this.markersGroup = L.layerGroup().addTo(this.map);

        // Add database status control
        this.addDatabaseStatusControl();

        console.log('Map initialized successfully');
    }

    async loadDistricts() {
        try {
            console.log('Loading districts from /static/data/districts.geojson');
            const response = await fetch('/static/data/districts.geojson');
            console.log('District fetch response status:', response.status, response.statusText);
            
            if (!response.ok) throw new Error('Failed to load districts');
            
            this.districts = await response.json();
            console.log('Districts data loaded:', this.districts);
            console.log('Number of district features:', this.districts.features?.length || 0);
            
            this.renderDistricts();
            this.populateDistrictFilter();
            console.log('Districts rendering completed');
        } catch (error) {
            console.error('Error loading districts:', error);
            this.showToast('Failed to load district boundaries', 'error');
        }
    }

    renderDistricts() {
        if (!this.districts) {
            console.log('No districts data available');
            return;
        }

        console.log('Rendering districts:', this.districts.features.length, 'features');
        
        L.geoJSON(this.districts, {
            style: {
                fillColor: '#ff6b6b',
                weight: 4,
                opacity: 1,
                color: '#000000',
                dashArray: '',
                fillOpacity: 0.4
            },
            onEachFeature: (feature, layer) => {
                const districtName = this.getDistrictName(feature);
                
                layer.on({
                    mouseover: (e) => {
                        const layer = e.target;
                        layer.setStyle({
                            weight: 3,
                            color: '#1a365d',
                            fillOpacity: 0.3
                        });
                    },
                    mouseout: (e) => {
                        const layer = e.target;
                        layer.setStyle({
                            weight: 2,
                            color: '#2d3748',
                            fillOpacity: 0.1
                        });
                    },
                    click: (e) => {
                        this.handleDistrictClick(districtName, layer);
                    }
                });

                layer.bindTooltip(`<strong>${districtName}</strong>`, {
                    direction: 'center',
                    className: 'district-tooltip'
                });
            }
        }).addTo(this.map);
    }

    async loadClaims() {
        try {
            // Use flat endpoint tailored for professional UI
            const response = await fetch('/api/claims-flat');
            if (!response.ok) throw new Error('Failed to load claims');
            
            this.allClaims = await response.json();
            this.filteredClaims = [...this.allClaims];
            this.renderClaims();
            this.updateStatistics();
            console.log('Claims loaded:', this.allClaims.length);
        } catch (error) {
            console.error('Error loading claims:', error);
            this.showToast('Failed to load claims data', 'error');
        }
    }

    renderClaims() {
        // Clear existing markers
        this.markersGroup.clearLayers();
        this.clusterGroup.clearLayers();

        if (!this.filteredClaims.length) {
            console.log('No filtered claims to render');
            return;
        }

        let markerCount = 0;
        this.filteredClaims.forEach(claim => {
            // Check if claim has valid coordinates
            if (claim.latitude && claim.longitude && 
                typeof claim.latitude === 'number' && 
                typeof claim.longitude === 'number') {
                const marker = this.createClaimMarker(claim);
                this.clusterGroup.addLayer(marker);
                markerCount++;
            } else {
                console.log('Claim without coordinates:', claim.id, claim.district);
            }
        });

        console.log(`Rendered ${markerCount} markers out of ${this.filteredClaims.length} claims`);
        this.map.addLayer(this.clusterGroup);
    }

    createClaimMarker(claim) {
        const color = this.getStatusColor(claim.status);
        const icon = L.divIcon({
            className: 'custom-div-icon',
            html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
            iconSize: [12, 12],
            iconAnchor: [6, 6]
        });

        const marker = L.marker([claim.latitude, claim.longitude], { icon });
        
        marker.bindPopup(this.createClaimPopup(claim), {
            maxWidth: 400,
            className: 'claim-popup'
        });

        marker.on('click', () => {
            this.showClaimModal(claim);
        });

        return marker;
    }

    createClaimPopup(claim) {
        return `
            <div class="claim-popup-content">
                <h4><i class="fas fa-map-marker-alt"></i> ${claim.district} - ${claim.panchayat || 'Unknown'}</h4>
                <div class="popup-grid">
                    <div class="popup-item">
                        <strong>Village:</strong> ${claim.village || 'Unknown'}
                    </div>
                    <div class="popup-item">
                        <strong>Claimed Name:</strong> ${claim.claimed_name || 'Unknown'}
                    </div>
                    <div class="popup-item">
                        <strong>Area:</strong> ${claim.area_acres || 0} acres
                    </div>
                    <div class="popup-item">
                        <strong>Status:</strong> 
                        <span class="status-indicator ${(claim.status || 'unknown').toLowerCase().replace(' ', '-')}">
                            ${claim.status || 'Unknown'}
                        </span>
                    </div>
                    <div class="popup-item">
                        <strong>Type:</strong> ${claim.claim_type || 'Unknown'}
                    </div>
                </div>
                <div class="popup-actions">
                    <button class="btn btn-primary" onclick="fraApp.showClaimModal(${claim.id})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                </div>
            </div>
        `;
    }

    async handleDistrictClick(districtName, layer) {
        try {
            this.showLoading(true);
            const response = await fetch(`/api/claims/${encodeURIComponent(districtName)}`);
            
            if (!response.ok) throw new Error('Failed to load district claims');
            
            const districtClaims = await response.json();
            this.showDistrictInfo(districtName, districtClaims, layer);
            
        } catch (error) {
            console.error('Error loading district claims:', error);
            this.showToast('Failed to load district information', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    showDistrictInfo(districtName, claims, layer) {
        const stats = this.calculateDistrictStats(claims);
        
        const popup = L.popup({
            maxWidth: 500,
            className: 'district-popup'
        }).setContent(`
            <div class="district-popup-content">
                <h3><i class="fas fa-map"></i> ${districtName} District</h3>
                <div class="district-stats">
                    <div class="stat-card">
                        <div class="stat-number">${stats.total}</div>
                        <div class="stat-label">Total Claims</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${stats.approved}</div>
                        <div class="stat-label">Approved</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${stats.pending}</div>
                        <div class="stat-label">Pending</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${stats.rejected}</div>
                        <div class="stat-label">Rejected</div>
                    </div>
                </div>
                <div class="district-actions">
                    <button class="btn btn-primary" onclick="fraApp.filterByDistrict('${districtName}')">
                        <i class="fas fa-filter"></i> Filter Claims
                    </button>
                    <button class="btn btn-secondary" onclick="fraApp.zoomToDistrict('${districtName}')">
                        <i class="fas fa-search-plus"></i> Zoom Here
                    </button>
                </div>
            </div>
        `);
        
        layer.bindPopup(popup).openPopup();
    }

    showClaimModal(claimId) {
        const claim = this.allClaims.find(c => c.id === claimId);
        if (!claim) return;

        const modal = document.getElementById('claimModal');
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');

        modalTitle.textContent = `Claim Details - ${claim.district}`;
        modalBody.innerHTML = `
            <div class="claim-details">
                <div class="detail-section">
                    <h4><i class="fas fa-map-marker-alt"></i> Location Information</h4>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <label>District:</label>
                            <span>${claim.district}</span>
                        </div>
                        <div class="detail-item">
                            <label>Panchayat:</label>
                            <span>${claim.panchayat}</span>
                        </div>
                        <div class="detail-item">
                            <label>Village:</label>
                            <span>${claim.village}</span>
                        </div>
                        <div class="detail-item">
                            <label>Coordinates:</label>
                            <span>${claim.latitude?.toFixed(6)}, ${claim.longitude?.toFixed(6)}</span>
                        </div>
                    </div>
                </div>
                
                <div class="detail-section">
                    <h4><i class="fas fa-clipboard-list"></i> Claim Information</h4>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <label>Claim Type:</label>
                            <span>${claim.claim_type}</span>
                        </div>
                        <div class="detail-item">
                            <label>Area:</label>
                            <span>${claim.area_acres} acres</span>
                        </div>
                        <div class="detail-item">
                            <label>Status:</label>
                            <span class="status-indicator ${claim.status.toLowerCase().replace(' ', '-')}">
                                ${claim.status}
                            </span>
                        </div>
                        <div class="detail-item">
                            <label>Claim ID:</label>
                            <span>#${claim.id}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        modal.classList.add('show');
    }

    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        searchInput?.addEventListener('input', (e) => {
            this.currentFilters.search = e.target.value;
            this.applyFilters();
        });

        // Filter dropdowns
        const statusFilter = document.getElementById('statusFilter');
        statusFilter?.addEventListener('change', (e) => {
            this.currentFilters.status = e.target.value;
            this.applyFilters();
        });

        const typeFilter = document.getElementById('typeFilter');
        typeFilter?.addEventListener('change', (e) => {
            this.currentFilters.type = e.target.value;
            this.applyFilters();
        });

        const districtFilter = document.getElementById('districtFilter');
        districtFilter?.addEventListener('change', (e) => {
            this.currentFilters.district = e.target.value;
            this.applyFilters();
        });

        // Clear filters button
        const clearFilters = document.getElementById('clearFilters');
        clearFilters?.addEventListener('click', () => {
            this.clearFilters();
        });

        // Header buttons
        const refreshBtn = document.getElementById('refreshBtn');
        refreshBtn?.addEventListener('click', () => {
            this.refreshData();
        });

        const exportBtn = document.getElementById('exportBtn');
        exportBtn?.addEventListener('click', () => {
            this.exportData();
        });

        // Map controls
        const zoomToFit = document.getElementById('zoomToFit');
        zoomToFit?.addEventListener('click', () => {
            this.zoomToFitAll();
        });

        const toggleClusters = document.getElementById('toggleClusters');
        toggleClusters?.addEventListener('click', () => {
            this.toggleClustering();
        });

        const toggleHeatmap = document.getElementById('toggleHeatmap');
        toggleHeatmap?.addEventListener('click', () => {
            this.toggleHeatmap();
        });

        // Modal close
        const modalClose = document.getElementById('modalClose');
        modalClose?.addEventListener('click', () => {
            this.closeModal();
        });

        // Close modal on backdrop click
        const modal = document.getElementById('claimModal');
        modal?.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });

        // Sidebar toggle
        const sidebarToggle = document.getElementById('sidebarToggle');
        sidebarToggle?.addEventListener('click', () => {
            this.toggleSidebar();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    applyFilters() {
        this.filteredClaims = this.allClaims.filter(claim => {
            // Search filter
            if (this.currentFilters.search) {
                const searchTerm = this.currentFilters.search.toLowerCase();
                const searchFields = [claim.district, claim.panchayat, claim.village, claim.claim_type].join(' ').toLowerCase();
                if (!searchFields.includes(searchTerm)) return false;
            }

            // Status filter
            if (this.currentFilters.status && claim.status !== this.currentFilters.status) {
                return false;
            }

            // Type filter
            if (this.currentFilters.type && claim.claim_type !== this.currentFilters.type) {
                return false;
            }

            // District filter
            if (this.currentFilters.district && claim.district !== this.currentFilters.district) {
                return false;
            }

            return true;
        });

        this.renderClaims();
        this.updateStatistics();
        this.showToast(`Showing ${this.filteredClaims.length} claims`, 'info');
    }

    clearFilters() {
        this.currentFilters = { status: '', type: '', district: '', search: '' };
        
        // Reset form elements
        document.getElementById('searchInput').value = '';
        document.getElementById('statusFilter').value = '';
        document.getElementById('typeFilter').value = '';
        document.getElementById('districtFilter').value = '';
        
        this.applyFilters();
        this.showToast('Filters cleared', 'info');
    }

    updateStatistics() {
        const stats = this.calculateStats(this.filteredClaims);
        
        document.getElementById('totalClaims').textContent = stats.total;
        document.getElementById('approvedClaims').textContent = stats.approved;
        document.getElementById('pendingClaims').textContent = stats.pending;
        document.getElementById('totalArea').textContent = `${stats.totalArea} acres`;
    }

    calculateStats(claims) {
        return claims.reduce((stats, claim) => {
            stats.total++;
            stats.totalArea += parseFloat(claim.area_acres) || 0;
            
            switch (claim.status) {
                case 'Approved':
                    stats.approved++;
                    break;
                case 'Pending':
                    stats.pending++;
                    break;
                case 'Rejected':
                    stats.rejected++;
                    break;
            }
            
            return stats;
        }, { total: 0, approved: 0, pending: 0, rejected: 0, totalArea: 0 });
    }

    calculateDistrictStats(claims) {
        return this.calculateStats(claims);
    }

    populateDistrictFilter() {
        const districtSelect = document.getElementById('districtFilter');
        if (!districtSelect || !this.allClaims.length) return;

        const districts = [...new Set(this.allClaims.map(claim => claim.district))].sort();
        
        // Clear existing options (except "All Districts")
        districtSelect.innerHTML = '<option value="">All Districts</option>';
        
        districts.forEach(district => {
            const option = document.createElement('option');
            option.value = district;
            option.textContent = district;
            districtSelect.appendChild(option);
        });
    }

    getDistrictName(feature) {
        return feature.properties?.district || 
               feature.properties?.DISTRICT || 
               feature.properties?.name || 
               feature.properties?.NAME || 
               'Unknown District';
    }

    getStatusColor(status) {
        const colors = {
            'Approved': '#38a169',
            'Pending': '#dd6b20',
            'Rejected': '#e53e3e',
            'Under Review': '#3182ce'
        };
        return colors[status] || '#718096';
    }

    filterByDistrict(districtName) {
        this.currentFilters.district = districtName;
        document.getElementById('districtFilter').value = districtName;
        this.applyFilters();
    }

    zoomToDistrict(districtName) {
        if (!this.districts) return;
        
        const districtFeature = this.districts.features.find(feature => 
            this.getDistrictName(feature) === districtName
        );
        
        if (districtFeature) {
            const layer = L.geoJSON(districtFeature);
            this.map.fitBounds(layer.getBounds(), { padding: [20, 20] });
        }
    }

    zoomToFitAll() {
        if (this.clusterGroup.getLayers().length > 0) {
            this.map.fitBounds(this.clusterGroup.getBounds(), { padding: [20, 20] });
        } else {
            this.map.setView([23.2599, 77.4126], 7);
        }
    }

    toggleClustering() {
        if (this.map.hasLayer(this.clusterGroup)) {
            this.map.removeLayer(this.clusterGroup);
            this.map.addLayer(this.markersGroup);
            this.showToast('Clustering disabled', 'info');
        } else {
            this.map.removeLayer(this.markersGroup);
            this.map.addLayer(this.clusterGroup);
            this.showToast('Clustering enabled', 'info');
        }
    }

    toggleHeatmap() {
        if (this.heatmapLayer && this.map.hasLayer(this.heatmapLayer)) {
            this.map.removeLayer(this.heatmapLayer);
            this.showToast('Heatmap disabled', 'info');
        } else {
            this.createHeatmap();
            this.showToast('Heatmap enabled', 'info');
        }
    }

    createHeatmap() {
        if (!window.L.heatLayer) {
            this.showToast('Heatmap library not loaded', 'error');
            return;
        }

        const heatData = this.filteredClaims
            .filter(claim => claim.latitude && claim.longitude)
            .map(claim => [claim.latitude, claim.longitude, 1]);

        if (this.heatmapLayer) {
            this.map.removeLayer(this.heatmapLayer);
        }

        this.heatmapLayer = L.heatLayer(heatData, {
            radius: 25,
            blur: 15,
            maxZoom: 12,
            gradient: {
                0.0: 'blue',
                0.5: 'lime',
                1.0: 'red'
            }
        }).addTo(this.map);
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const toggleIcon = document.querySelector('#sidebarToggle i');
        
        sidebar.classList.toggle('collapsed');
        
        if (sidebar.classList.contains('collapsed')) {
            toggleIcon.className = 'fas fa-chevron-right';
        } else {
            toggleIcon.className = 'fas fa-chevron-left';
        }
    }

    closeModal() {
        const modal = document.getElementById('claimModal');
        modal.classList.remove('show');
    }

    async refreshData() {
        this.showLoading(true);
        this.showToast('Refreshing data...', 'info');
        
        try {
            await this.loadClaims();
            this.applyFilters();
            this.showToast('Data refreshed successfully', 'success');
        } catch (error) {
            console.error('Failed to refresh data:', error);
            this.showToast('Failed to refresh data', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    exportData() {
        try {
            const dataToExport = this.filteredClaims.map(claim => ({
                ID: claim.id,
                District: claim.district,
                Panchayat: claim.panchayat,
                Village: claim.village,
                'Claim Type': claim.claim_type,
                'Area (Acres)': claim.area_acres,
                Status: claim.status,
                Latitude: claim.latitude,
                Longitude: claim.longitude
            }));

            const csv = this.convertToCSV(dataToExport);
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `FRA_Claims_Export_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            this.showToast('Data exported successfully', 'success');
        } catch (error) {
            console.error('Export failed:', error);
            this.showToast('Failed to export data', 'error');
        }
    }

    convertToCSV(data) {
        if (!data.length) return '';
        
        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => 
                headers.map(header => 
                    JSON.stringify(row[header] || '')
                ).join(',')
            )
        ].join('\n');
        
        return csvContent;
    }

    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.style.display = show ? 'flex' : 'none';
        }
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${this.getToastIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;

        container.appendChild(toast);

        // Auto remove after 3 seconds
        setTimeout(() => {
            if (container.contains(toast)) {
                container.removeChild(toast);
            }
        }, 3000);
    }

    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    setupUI() {
        // Initialize tooltips
        this.initializeTooltips();
        
        // Set up responsive behavior
        this.setupResponsive();
        
        // Initialize keyboard shortcuts
        this.setupKeyboardShortcuts();
    }

    initializeTooltips() {
        // Add tooltips to buttons
        const tooltips = {
            'zoomToFit': 'Zoom to fit all claims',
            'toggleClusters': 'Toggle marker clustering',
            'toggleHeatmap': 'Toggle heatmap view',
            'refreshBtn': 'Refresh data',
            'exportBtn': 'Export to CSV',
            'clearFilters': 'Clear all filters'
        };

        Object.entries(tooltips).forEach(([id, text]) => {
            const element = document.getElementById(id);
            if (element) {
                element.title = text;
            }
        });
    }

    setupResponsive() {
        // Handle responsive behavior
        const mediaQuery = window.matchMedia('(max-width: 1024px)');
        
        const handleResponsive = (e) => {
            const sidebar = document.getElementById('sidebar');
            if (e.matches) {
                sidebar?.classList.add('mobile');
            } else {
                sidebar?.classList.remove('mobile');
            }
        };

        mediaQuery.addListener(handleResponsive);
        handleResponsive(mediaQuery);
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 'r':
                        e.preventDefault();
                        this.refreshData();
                        break;
                    case 'e':
                        e.preventDefault();
                        this.exportData();
                        break;
                    case 'f':
                        e.preventDefault();
                        document.getElementById('searchInput')?.focus();
                        break;
                }
            }
        });
    }

    addDatabaseStatusControl() {
        const dbStatusControl = L.control({ position: 'topleft' });
        
        dbStatusControl.onAdd = function() {
            const div = L.DomUtil.create('div', 'db-status-control');
            div.innerHTML = `
                <div class="db-status-indicator">
                    <div class="status-light checking"></div>
                    <span class="status-text">Database: Checking...</span>
                    <span class="status-time"></span>
                </div>
            `;
            
            // Style the control
            div.style.cssText = `
                background: white;
                padding: 8px 12px;
                border-radius: 6px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                font-family: 'Inter', sans-serif;
                font-size: 12px;
                font-weight: 500;
                cursor: help;
                margin: 10px;
                display: flex;
                align-items: center;
                gap: 8px;
                min-width: 180px;
            `;
            
            return div;
        };
        
        dbStatusControl.addTo(this.map);
        this.dbStatusControl = dbStatusControl;
    }

    async checkDatabaseStatus() {
        try {
            const response = await fetch('/api/database-status');
            const statusData = await response.json();
            
            const statusIndicator = document.querySelector('.db-status-indicator');
            const statusLight = document.querySelector('.status-light');
            const statusText = document.querySelector('.status-text');
            const statusTime = document.querySelector('.status-time');
            
            if (statusData.connected) {
                statusLight.className = 'status-light connected';
                statusText.textContent = 'Database: Connected';
                statusTime.textContent = new Date().toLocaleTimeString();
                
                // Add click handler to show details
                statusIndicator.title = statusData.message || 'Database connection successful';
            } else {
                statusLight.className = 'status-light disconnected';
                statusText.textContent = 'Database: Disconnected';
                statusTime.textContent = new Date().toLocaleTimeString();
                statusIndicator.title = statusData.message || 'Database connection failed';
            }
            
            // Schedule next check in 60 seconds
            setTimeout(() => this.checkDatabaseStatus(), 60000);
            
        } catch (error) {
            console.error('Failed to check database status:', error);
            
            const statusIndicator = document.querySelector('.db-status-indicator');
            const statusLight = document.querySelector('.status-light');
            const statusText = document.querySelector('.status-text');
            const statusTime = document.querySelector('.status-time');
            
            statusLight.className = 'status-light error';
            statusText.textContent = 'Database: Error';
            statusTime.textContent = new Date().toLocaleTimeString();
            statusIndicator.title = 'Failed to check database status: ' + error.message;
            
            // Retry in 30 seconds on error
            setTimeout(() => this.checkDatabaseStatus(), 30000);
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Make fraApp globally available
    window.fraApp = new FRAClaimsApp();
});

// Additional utility functions for backward compatibility
function refreshMap() {
    window.fraApp?.refreshData();
}

function showAllClaims() {
    window.fraApp?.clearFilters();
}

function exportData() {
    window.fraApp?.exportData();
}

function toggleFullscreen() {
    const mapContainer = document.querySelector('.map-container');
    if (!document.fullscreenElement) {
        mapContainer?.requestFullscreen();
    } else {
        document.exitFullscreen();
    }
}