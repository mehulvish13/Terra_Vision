# FRA Claims Map Application

This application displays Forest Rights Act (FRA) claims across Madhya Pradesh districts with a professional, user-friendly interface.

## 🚀 Features

### Professional Interface
- **Modern Design**: Clean, responsive design with professional styling
- **Interactive Map**: Leaflet-based mapping with district boundaries and claims visualization
- **Real-time Statistics**: Live statistics dashboard showing claims by status
- **Advanced Filtering**: Filter claims by status, type, area range
- **Smart Search**: Quick district search with autocomplete
- **Data Export**: Export filtered claims data to JSON
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile

### Key Functionality
- **Color-coded Claims**: Green (approved), Orange (pending), Red (rejected)
- **District Boundaries**: Click on any district to view claims
- **Claim Details**: Detailed popups with claimant information
- **Database Status**: Real-time database connection monitoring
- **Help System**: Built-in help modal with usage instructions
- **Keyboard Shortcuts**: Quick access with keyboard commands

## 🌐 Available Interfaces

### Professional Interface (Recommended)
```
http://localhost:5000/professional
```
- Full-featured professional interface
- Modern sidebar with statistics and filters
- Advanced functionality and user interactions
- Mobile-responsive design

### Other Test Interfaces
```
http://localhost:5000/           # Original interface
http://localhost:5000/fixed      # Fixed version with debugging
http://localhost:5000/basic      # Basic test interface
http://localhost:5000/minimal    # Minimal test version
http://localhost:5000/simplified # Simplified version
```

## 🛠️ Installation & Setup

1. **Install Dependencies**:
   ```bash
   pip install flask flask_sqlalchemy
   ```

2. **Run the Application**:
   ```bash
   python app_simple.py
   ```

3. **Populate Sample Data**:
   ```bash
   python scripts/populate_simple_db.py
   ```

4. **Access the Application**:
   ```
   http://localhost:5000/professional
   ```

## 📊 Database

The application uses SQLite for data storage with the following structure:
- **Claims Table**: Stores FRA claim information
- **Geographic Data**: Latitude/longitude coordinates
- **Status Tracking**: Approved, Pending, Rejected claims
- **District Mapping**: Claims organized by district

## 🎯 Usage Guide

### Getting Started
1. **View the Map**: The main interface shows MP districts with boundaries
2. **Click Districts**: Click any district to view FRA claims in that area
3. **Search**: Use the search box to quickly find specific districts
4. **Filter Claims**: Apply filters to view specific types of claims

### Key Features
- **Statistics Panel**: Real-time overview of claims by status
- **Interactive Map**: Zoom, pan, and click for detailed information
- **Export Data**: Download filtered claims for analysis
- **Mobile Support**: Full functionality on mobile devices

### Keyboard Shortcuts
- `Ctrl+F`: Focus search box
- `Ctrl+H`: Show help modal
- `Ctrl+R`: Refresh map

## 🎨 Professional Design Elements

### Color Scheme
- **Primary**: Deep blue-gray (#2c3e50)
- **Secondary**: Professional blue (#3498db)
- **Success**: Forest green (#27ae60)
- **Warning**: Golden orange (#f39c12)
- **Error**: Professional red (#e74c3c)

### Typography
- **Font**: Segoe UI for professional appearance
- **Hierarchy**: Clear heading structure
- **Readability**: Optimized line height and spacing

### Layout
- **Grid System**: CSS Grid for modern layout
- **Responsive**: Mobile-first design approach
- **Navigation**: Intuitive sidebar navigation
- **Controls**: Professional map controls and buttons

## 📱 Responsive Design

The interface adapts to different screen sizes:
- **Desktop**: Full sidebar with statistics and filters
- **Tablet**: Responsive grid layout
- **Mobile**: Stacked layout with touch-friendly controls

## 🔧 Technical Details

### Frontend Technologies
- **HTML5**: Semantic markup
- **CSS3**: Modern styling with CSS variables
- **JavaScript ES6+**: Object-oriented architecture
- **Leaflet.js**: Interactive mapping library
- **Font Awesome**: Professional icons

### Backend
- **Flask**: Python web framework
- **SQLAlchemy**: Database ORM
- **SQLite**: Lightweight database
- **GeoJSON**: Geographic data format

## 📈 Data Visualization

### Map Features
- **District Boundaries**: Administrative boundaries of MP
- **Claim Markers**: Color-coded by status
- **Popup Details**: Comprehensive claim information
- **Legend**: Clear status indicators

### Statistics Dashboard
- **Total Claims**: Overall count
- **Status Breakdown**: Approved/Pending/Rejected
- **Real-time Updates**: Live data synchronization
- **Visual Indicators**: Color-coded statistics

## 🔒 Accessibility

- **Keyboard Navigation**: Full keyboard support
- **Screen Reader**: ARIA labels and roles
- **Color Contrast**: WCAG compliant color ratios
- **Focus Indicators**: Clear focus states

## 🚀 Performance Optimizations

- **Lazy Loading**: Load data as needed
- **Efficient Rendering**: Optimized map rendering
- **Caching**: Browser caching for static assets
- **Minification**: Compressed CSS and JavaScript

## 📝 For Developers

### File Structure
```
├── app_simple.py           # Main Flask application
├── static/
│   ├── css/style.css      # Professional styling
│   ├── js/professional.js # Enhanced functionality
│   └── mp.geojson         # District boundary data
├── templates/
│   └── professional.html  # Main interface template
└── scripts/
    └── populate_simple_db.py # Database setup
```

### Customization
- **Colors**: Modify CSS variables in style.css
- **Features**: Extend the FRAClaimsMap class
- **Data**: Update database models in app_simple.py

## 🎯 Testing Specific Features

### Panagar (Jabalpur) District
To test the specific case mentioned:
1. Open the professional interface
2. Search for "Jabalpur" in the search box
3. Click on Jabalpur district
4. View claims including those in Panagar panchayat
5. Claims are color-coded by status (green/orange/red)

This demonstrates the full functionality with real sample data including approved, pending, and rejected claims in the Jabalpur district.