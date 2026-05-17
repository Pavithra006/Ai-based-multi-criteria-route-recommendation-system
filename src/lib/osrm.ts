
export interface GeocodeResult {
  lat: number;
  lon: number;
  display_name: string;
}

export async function geocode(query: string): Promise<GeocodeResult | null> {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
    const data = await response.json();
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
        display_name: data[0].display_name
      };
    }
  } catch (error) {
    console.error('Geocoding error:', error);
  }
  return null;
}

export interface OSRMRoute {
  distance: number;
  duration: number;
  geometry: {
    coordinates: [number, number][];
    type: "LineString";
  };
}

export async function getRoute(start: [number, number], end: [number, number]): Promise<OSRMRoute | null> {
  try {
    // OSRM expects lon,lat
    const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      return data.routes[0] as OSRMRoute;
    }
  } catch (error) {
    console.error('OSRM error:', error);
  }
  return null;
}
