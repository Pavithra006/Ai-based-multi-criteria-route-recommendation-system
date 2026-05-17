
export interface POI {
  id: number;
  lat: number;
  lon: number;
  name: string;
  type: 'hospital' | 'restaurant' | 'attraction' | 'park' | 'shopping';
  details?: any;
}

export async function fetchPOIsAlongRoute(coordinates: [number, number][], radius: number = 3000): Promise<POI[]> {
  if (!coordinates || coordinates.length === 0) return [];

  // Subsample coordinates to avoid massive queries
  // Take a point every ~5-10km or just 10 points along the route
  const pointsToSearch: [number, number][] = [];
  const totalPoints = coordinates.length;
  const skip = Math.max(1, Math.floor(totalPoints / 8)); // Max 8 sample points
  
  for (let i = 0; i < totalPoints; i += skip) {
    pointsToSearch.push(coordinates[i]);
  }
  // Add final point if not included
  if (totalPoints > 0 && pointsToSearch[pointsToSearch.length - 1] !== coordinates[totalPoints - 1]) {
    pointsToSearch.push(coordinates[totalPoints - 1]);
  }

  // Build Overpass query
  // nodes for hospitals, restaurants, attractions, parks
  const subqueries = pointsToSearch.map(([lat, lon]) => `
    node["amenity"="hospital"](around:${radius},${lat},${lon});
    node["amenity"="restaurant"](around:${radius},${lat},${lon});
    node["tourism"="attraction"](around:${radius},${lat},${lon});
    node["tourism"="museum"](around:${radius},${lat},${lon});
    node["tourism"="viewpoint"](around:${radius},${lat},${lon});
    node["historic"="monument"](around:${radius},${lat},${lon});
    node["leisure"="park"](around:${radius},${lat},${lon});
    way["leisure"="park"](around:${radius},${lat},${lon});
    node["leisure"="garden"](around:${radius},${lat},${lon});
  `).join('\n');

  const query = `
    [out:json][timeout:25];
    (
      ${subqueries}
    );
    out center body 40;
  `;

  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query
    });

    if (!response.ok) throw new Error('Overpass API failed');

    const data = await response.json();
    
    // Map response to our POI interface and remove duplicates
    const seenIds = new Set<number>();
    const pois: POI[] = [];

    if (data.elements) {
      data.elements.forEach((el: any) => {
        if (seenIds.has(el.id)) return;
        seenIds.add(el.id);

        let type: POI['type'] = 'attraction';
        if (el.tags.amenity === 'hospital') type = 'hospital';
        else if (el.tags.amenity === 'restaurant') type = 'restaurant';
        else if (el.tags.leisure === 'park' || el.tags.leisure === 'garden') type = 'park';
        else if (el.tags.tourism === 'museum' || el.tags.tourism === 'viewpoint' || el.tags.historic === 'monument') type = 'attraction';

        pois.push({
          id: el.id,
          lat: el.lat,
          lon: el.lon,
          name: el.tags.name || el.tags.operator || el.tags.brand || 'Unnamed Location',
          type,
          details: el.tags
        });
      });
    }

    return pois;
  } catch (error) {
    console.error('Error fetching POIs from Overpass:', error);
    return [];
  }
}
