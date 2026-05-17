import React, { useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RouteDetail } from '../types';
import { formatCurrency, cn, getDistance } from '../lib/utils';
import { ShieldCheck } from 'lucide-react';

// Fix for default Leaflet marker icons
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

// POI Icons
const healthIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const foodIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const placeIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const shoppingIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const getIcon = (type: string) => {
  switch(type) {
    case 'hospital': return healthIcon;
    case 'restaurant': return foodIcon;
    case 'park':
    case 'attraction': return placeIcon;
    case 'shopping': return shoppingIcon;
    default: return foodIcon;
  }
};

const getEmoji = (type: string) => {
  switch(type) {
    case 'hospital': return '🏥';
    case 'restaurant': return '🍽️';
    case 'park': return '🌳';
    case 'attraction': return '📸';
    case 'shopping': return '🏬';
    default: return '📍';
  }
};

export function MapComponent({ 
  routes = [], 
  activeRouteId,
  onSelectRoute,
  pois = [],
  selectedPoi = null,
  zoom = 12,
  loading = false
}: { 
  routes?: RouteDetail[],
  activeRouteId?: string | null,
  onSelectRoute?: (id: string) => void,
  pois?: {type: string, lat: number, lon: number, name: string}[],
  selectedPoi?: {lat: number, lon: number, type: string, name: string} | null,
  zoom?: number,
  loading?: boolean
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  // Bangalore as default
  const defaultCenter: [number, number] = [12.9716, 77.5946];

  // Parse all polylines
  const routesWithCoords = useMemo(() => routes.map(r => {
    try {
      return {
        ...r,
        coords: JSON.parse(r.polyline) as [number, number][]
      };
    } catch (e) {
      return { ...r, coords: [] as [number, number][] };
    }
  }).filter(r => r.coords.length > 0), [routes]);

  const activeRoute = routes.find(r => r.id === activeRouteId);
  const activeCoords = routesWithCoords.find(r => r.id === activeRouteId)?.coords || [];

  // Find nearest point on route for connector
  const nearestPoint = useMemo(() => {
    if (!selectedPoi || activeCoords.length === 0) return null;
    let minIdx = 0;
    let minDist = Infinity;
    activeCoords.forEach((p, idx) => {
      const d = Math.pow(p[0] - selectedPoi.lat, 2) + Math.pow(p[1] - selectedPoi.lon, 2);
      if (d < minDist) {
        minDist = d;
        minIdx = idx;
      }
    });
    return activeCoords[minIdx];
  }, [selectedPoi, activeCoords]);

  useEffect(() => {
    if (!mapRef.current) return;

    // 1. Prevent multiple map creation - destroy old instance if it exists
    if (mapInstance.current !== null) {
      try {
        mapInstance.current.off();
        mapInstance.current.remove();
      } catch (e) {
        console.warn("Pre-init cleanup error:", e);
      }
      mapInstance.current = null;
    }

    // 2. Clear DOM container to prevent Leaflet internal ID conflicts
    if (mapRef.current) {
      (mapRef.current as any)._leaflet_id = null;
    }

    // 3. Initialize new map using the DOM element reference directly (No string ID)
    const initialCenter = activeCoords.length > 0 ? activeCoords[0] : defaultCenter;
    const map = L.map(mapRef.current, {
      zoomControl: false,
      scrollWheelZoom: true
    }).setView(initialCenter, zoom);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors"
    }).addTo(map);

    mapInstance.current = map;

    // 3. Add Layers
    const bounds = L.latLngBounds([]);

    // Add Routes
    routesWithCoords.forEach((r, index) => {
      const isActive = r.id === activeRouteId;
      if (activeRouteId && !isActive) return;

      const routeColor = index === 0 ? "#2563eb" : "#10b981";
      const poly = L.polyline(r.coords, {
        color: routeColor,
        weight: 5,
        opacity: isActive ? 1 : 0.6,
        smoothFactor: 1
      }).addTo(map);

      poly.bindPopup(`
        <div style="font-family: sans-serif;">
          <div style="font-size: 10px; font-weight: bold;">${r.name}</div>
          <div style="font-size: 9px; color: #64748b;">${r.duration} • ${r.distance}</div>
        </div>
      `);

      poly.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectRoute?.(r.id);
      });

      r.coords.forEach(p => bounds.extend(p));
    });

    // Add POIs
    pois.forEach(poi => {
      const isSelected = selectedPoi?.lat === poi.lat && selectedPoi?.lon === poi.lon;
      const marker = L.marker([poi.lat, poi.lon], {
        icon: getIcon(poi.type),
        zIndexOffset: isSelected ? 1000 : 0
      }).addTo(map);

      const distance = activeCoords.length > 0 ? getDistance(activeCoords[0][0], activeCoords[0][1], poi.lat, poi.lon).toFixed(1) : '3.2';

      marker.bindPopup(`
        <div style="font-family: sans-serif;">
          <div style="font-weight: bold; display: flex; align-items: center; gap: 8px;">
            ${getEmoji(poi.type)} ${poi.name}
          </div>
          <div style="font-size: 10px; color: #94a3b8; text-transform: uppercase; font-weight: 900; letter-spacing: 0.05em; margin-top: 4px;">
            ${poi.type} • ${distance} km away
          </div>
        </div>
      `);

      bounds.extend([poi.lat, poi.lon]);
    });

    // Add Navigation Steps
    if (activeRoute && activeRoute.steps) {
      activeRoute.steps.forEach((step, idx) => {
        if (idx === 0) return;
        const circle = L.circleMarker(step.location, {
          radius: 4,
          fillColor: '#3b82f6',
          fillOpacity: 1,
          color: '#fff',
          weight: 1.5
        }).addTo(map);

        const distStr = step.distance > 1000 ? `${(step.distance/1000).toFixed(1)} km` : `${Math.round(step.distance)} m`;

        circle.bindPopup(`
          <div style="font-family: sans-serif; display: flex; flex-direction: column; gap: 2px; min-width: 120px;">
             <div style="font-size: 9px; font-weight: 900; color: #3b82f6; text-transform: uppercase; tracking: -0.05em; margin-bottom: 4px;">Step ${idx + 1}</div>
             <div style="font-weight: bold; font-size: 11px; line-height: 1.2; color: #1e293b;">${step.instruction}</div>
             <div style="font-size: 9px; color: #94a3b8; font-weight: 500; margin-top: 4px;">
               ${distStr} following this
             </div>
          </div>
        `);
      });
    }

    // Add Start/End Markers
    if (activeCoords.length > 0) {
      L.marker(activeCoords[0]).addTo(map).bindPopup(`
        <div style="font-family: sans-serif;">
          <div style="font-weight: bold; color: #2563eb;">Start</div>
          <div style="font-size: 10px; color: #64748b;">${activeRoute?.source}</div>
        </div>
      `);
      L.marker(activeCoords[activeCoords.length - 1]).addTo(map).bindPopup(`
        <div style="font-family: sans-serif;">
          <div style="font-weight: bold; color: #4f46e5;">Destination</div>
          <div style="font-size: 10px; color: #64748b;">${activeRoute?.destination}</div>
        </div>
      `);
    }

    // Add Connector
    if (selectedPoi && nearestPoint) {
      L.polyline([nearestPoint, [selectedPoi.lat, selectedPoi.lon]], {
        color: "#94a3b8",
        dashArray: "10, 10",
        weight: 2
      }).addTo(map);
      bounds.extend([selectedPoi.lat, selectedPoi.lon]);
    }

    // 4. Final adjustments
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [80, 80], animate: true });
    }
    
    const resizeTimer = setTimeout(() => {
      if (mapInstance.current) mapInstance.current.invalidateSize();
    }, 400);

    // 5. Cleanup to prevent crash
    return () => {
      clearTimeout(resizeTimer);
      if (mapInstance.current !== null) {
        try {
          mapInstance.current.eachLayer((layer: any) => {
            if (layer.closePopup) layer.closePopup();
            if (layer.closeTooltip) layer.closeTooltip();
          });
          mapInstance.current.off();
          mapInstance.current.remove();
        } catch (e) {
          console.error("Leaflet cleanup error:", e);
        }
        mapInstance.current = null;
      }
    };
  }, [activeRouteId, routesWithCoords, pois, selectedPoi, zoom]);

  return (
    <div className="w-full h-full relative">
      <div 
        ref={mapRef} 
        className="w-full h-full" 
        style={{ background: '#f8fafc' }}
      />

      {/* 100% FREE BADGE */}
      <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-2">
        <div className="bg-green-600 text-white px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-lg border border-green-500/20 backdrop-blur-sm">
          <ShieldCheck size={14} className="animate-pulse" />
          <span className="text-[11px] font-black uppercase tracking-widest">Free Map Active</span>
        </div>
      </div>

      {/* Floating Tools */}
      <div className="absolute top-4 right-4 flex gap-2 z-[1000]">
        <button className="bg-white px-4 py-2 rounded-lg text-[13px] font-bold shadow-lg flex items-center gap-2 hover:bg-slate-50 text-red-600 border border-slate-100 transition-all active:scale-95">
          <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
          Hospitals
        </button>
        <button className="bg-white px-4 py-2 rounded-lg text-[13px] font-bold shadow-lg flex items-center gap-2 hover:bg-slate-50 text-slate-700 border border-slate-100 transition-all active:scale-95">
          🍽️ Food
        </button>
      </div>

      {loading && (
        <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-[2000] flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-[11px] font-black text-indigo-600 uppercase tracking-widest">Loading real route...</span>
            </div>
        </div>
      )}
    </div>
  );
}

