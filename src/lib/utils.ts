import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

export function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

export function getDistanceFromRoute(poiLat: number, poiLon: number, routeCoords: [number, number][]) {
  if (!routeCoords || routeCoords.length === 0) return 0;
  let minDistance = Infinity;
  for (const [rLat, rLon] of routeCoords) {
    const dist = getDistance(poiLat, poiLon, rLat, rLon);
    const numericDist = Number(dist);
    if (numericDist < minDistance) minDistance = numericDist;
  }
  return minDistance;
}

/**
 * Check if a point is within `bufferKm` km of any point along the route
 */
export function isNearRoute(routeCoords: [number, number][], placeLat: number, placeLng: number, bufferKm: number = 2) {
  for (let i = 0; i < routeCoords.length; i++) {
    const [rLat, rLon] = routeCoords[i];
    const dist = getDistance(placeLat, placeLng, rLat, rLon);
    if (dist <= bufferKm) return true;
  }
  return false;
}
