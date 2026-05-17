/**
 * SmartRoute MongoDB API Client
 * In development: requests go to /api/* and Vite proxies them to localhost:5000
 * In production: set VITE_API_URL to your deployed backend URL
 */

// Use relative path so Vite dev proxy works; fall back to explicit URL in prod
const API_BASE = import.meta.env.VITE_API_URL || '/api';

// ── Generic fetch helper ─────────────────────────────────────
async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `API error ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ── Types ────────────────────────────────────────────────────
export interface MongoUser {
  _id: string;
  firebaseUid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  preferences: {
    defaultPurpose: string;
    defaultHealthCondition: string;
    defaultBudgetRange: string;
    defaultSafetyPriority: string;
  };
  stats: {
    totalRoutes: number;
    totalDistance: number;
  };
  createdAt: string;
}

export interface MongoRoute {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  source: string;
  destination: string;
  distance?: string;
  duration?: string;
  safetyLevel?: string;
  purpose?: string;
  healthCondition?: string;
  budgetRange?: string;
  estimatedCost?: number;
  polyline?: string;
  budget?: {
    estimatedTotal?: number;
    breakdown?: Record<string, number>;
  };
  isFavorite: boolean;
  searchedAt: string;
}

export interface RouteListResponse {
  routes: MongoRoute[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

// ── User API ─────────────────────────────────────────────────

/** Create or update a user record in MongoDB */
export async function syncUserToMongo(data: {
  firebaseUid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
}): Promise<MongoUser> {
  return apiFetch<MongoUser>('/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/** Fetch a user's profile from MongoDB */
export async function getMongoUser(firebaseUid: string): Promise<MongoUser> {
  return apiFetch<MongoUser>(`/users/${firebaseUid}`);
}

// ── Route History API ────────────────────────────────────────

/** Fetch paginated route history for a user */
export async function getUserRoutes(
  userId: string,
  page = 1,
  limit = 20
): Promise<RouteListResponse> {
  return apiFetch<RouteListResponse>(`/routes/${userId}?page=${page}&limit=${limit}`);
}

/** Save a completed route to MongoDB */
export async function saveRoute(routeData: {
  userId: string;
  name: string;
  description?: string;
  source: string;
  destination: string;
  distance?: string;
  duration?: string;
  safetyLevel?: string;
  purpose?: string;
  healthCondition?: string;
  budgetRange?: string;
  estimatedCost?: number;
  polyline?: string;
  budget?: { estimatedTotal?: number; breakdown?: Record<string, number> };
}): Promise<MongoRoute> {
  return apiFetch<MongoRoute>('/routes', {
    method: 'POST',
    body: JSON.stringify(routeData),
  });
}

/** Toggle a route's favorite status */
export async function toggleRouteFavorite(
  routeId: string,
  userId: string,
  isFavorite: boolean
): Promise<MongoRoute> {
  return apiFetch<MongoRoute>(`/routes/${routeId}/favorite`, {
    method: 'PATCH',
    body: JSON.stringify({ userId, isFavorite }),
  });
}

/** Delete a route from history */
export async function deleteRoute(routeId: string, userId: string): Promise<void> {
  return apiFetch<void>(`/routes/${routeId}`, {
    method: 'DELETE',
    body: JSON.stringify({ userId }),
  });
}

/** Check backend health / DB connectivity */
export async function checkApiHealth(): Promise<{ status: string; db: string }> {
  return apiFetch<{ status: string; db: string }>('/health');
}
