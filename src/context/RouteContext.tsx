import React, { createContext, useContext, useState, useEffect } from 'react';
import { RouteDetail, POI } from '../types';
import { fetchPOIsAlongRoute } from '../lib/overpass';
import { isNearRoute } from '../lib/utils';

interface RouteContextType {
  allRoutes: RouteDetail[];
  setAllRoutes: (routes: RouteDetail[]) => void;
  activeRouteId: string | null;
  setActiveRouteId: (id: string | null) => void;
  activeRoute: RouteDetail | null;
  allPois: POI[];
  setAllPois: (pois: POI[]) => void;
  poisLoading: boolean;
}

const RouteContext = createContext<RouteContextType | undefined>(undefined);

export function RouteProvider({ children }: { children: React.ReactNode }) {
  const [allRoutes, setAllRoutes] = useState<RouteDetail[]>([]);
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [allPois, setAllPois] = useState<POI[]>([]);
  const [poisLoading, setPoisLoading] = useState(false);

  const activeRoute = allRoutes.find(r => r.id === activeRouteId) || allRoutes[0] || null;

  useEffect(() => {
    const fetchNewPois = async () => {
      if (activeRoute && activeRoute.polyline) {
        setPoisLoading(true);
        try {
          const coords = JSON.parse(activeRoute.polyline);
          const results = await fetchPOIsAlongRoute(coords);
          const validResults = results.filter(p => 
            !isNaN(p.lat) && !isNaN(p.lon) && isNearRoute(coords, p.lat, p.lon, 2)
          );
          setAllPois(validResults);
        } catch (e) {
          console.error('POI harvesting failed', e);
          setAllPois([]);
        } finally {
          setPoisLoading(false);
        }
      } else {
        setAllPois([]);
      }
    };
    
    fetchNewPois();
  }, [activeRouteId, allRoutes]);

  return (
    <RouteContext.Provider value={{
      allRoutes,
      setAllRoutes,
      activeRouteId,
      setActiveRouteId,
      activeRoute,
      allPois,
      setAllPois,
      poisLoading
    }}>
      {children}
    </RouteContext.Provider>
  );
}

export function useRoutes() {
  const context = useContext(RouteContext);
  if (context === undefined) {
    throw new Error('useRoutes must be used within a RouteProvider');
  }
  return context;
}
