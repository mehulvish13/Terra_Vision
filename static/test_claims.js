// Test claims loading directly
async function testClaimsLoading() {
    try {
        console.log('Testing /api/claims-flat endpoint...');
        const response = await fetch('/api/claims-flat');
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Total claims loaded:', data.length);
        
        const withCoords = data.filter(claim => 
            claim.latitude && claim.longitude && 
            typeof claim.latitude === 'number' && 
            typeof claim.longitude === 'number'
        );
        console.log('Claims with coordinates:', withCoords.length);
        
        if (withCoords.length > 0) {
            console.log('Sample claim with coordinates:', withCoords[0]);
        }
        
        // Test database status
        console.log('\nTesting /api/database-status endpoint...');
        const dbResponse = await fetch('/api/database-status');
        const dbData = await dbResponse.json();
        console.log('Database status:', dbData);
        
        return { claims: data, withCoords: withCoords, dbStatus: dbData };
        
    } catch (error) {
        console.error('Error testing claims loading:', error);
        return { error: error.message };
    }
}

// Run the test
testClaimsLoading().then(result => {
    console.log('Test completed:', result);
});