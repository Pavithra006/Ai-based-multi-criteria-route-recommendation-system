export type SafetyLevel = 'Low' | 'Moderate' | 'High' | 'Very High';

export interface Location {
  lat: number;
  lng: number;
  address?: string;
  name?: string;
}

export interface RouteStep {
  instruction: string;
  distance: number;
  duration: number;
  location: [number, number]; // [lat, lng]
}

export interface RouteDetail {
  id: string;
  name: string; // e.g. "Safest Route", "Shortest Route"
  source: string;
  destination: string;
  distance: string;
  duration: string;
  safetyLevel: SafetyLevel;
  description: string;
  budget: {
    estimatedTotal: number;
    breakdown: {
      travel: number;
      food: number;
      stay?: number;
      other: number;
    };
  };
  pointsOfInterest: {
    hospitals: Location[];
    restaurants: Location[];
    attractions: Location[];
  };
  polyline: string;
  steps?: RouteStep[];
}

export interface SearchParams {
  source: string;
  destination: string;
  purpose: string;
  healthCondition: string;
  budgetRange: string;
  safetyPriority: string;
}

export interface UserPreferences {
  defaultSafetyPriority?: string;
  budgetRange?: string;
  healthConditions?: string[];
}

export interface POI {
  id: number;
  lat: number;
  lon: number;
  name: string;
  type: 'hospital' | 'restaurant' | 'attraction' | 'park' | 'shopping';
  details?: any;
}
