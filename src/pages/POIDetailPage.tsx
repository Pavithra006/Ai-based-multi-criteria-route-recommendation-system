import React, { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoutes } from '../context/RouteContext';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ChevronLeft, MapPin, Phone, Clock, ShieldCheck, HeartPulse, UtensilsCrossed, Building2, Palmtree, Compass } from 'lucide-react';
import { cn, formatCurrency, getDistance } from '../lib/utils';

// Fix for default Leaflet marker icons
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const greenIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const blueIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const violetIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const getIcon = (type: string) => {
  switch(type) {
    case 'hospital': return redIcon;
    case 'restaurant': return greenIcon;
    case 'park':
    case 'attraction': return blueIcon;
    case 'shopping': return violetIcon;
    default: return blueIcon;
  }
};

export function POIDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { allPois, activeRoute } = useRoutes();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  const poi = allPois.find(p => p.id.toString() === id);
  const startCoord = activeRoute?.polyline ? JSON.parse(activeRoute.polyline)[0] : null;
  const realDistance = startCoord ? Number(getDistance(startCoord[0], startCoord[1], poi?.lat || 0, poi?.lon || 0)).toFixed(1) : 'N/A';

  const isValidCoord = poi && !isNaN(poi.lat) && !isNaN(poi.lon);
  const center: [number, number] = isValidCoord ? [poi.lat, poi.lon] : [0, 0];

  useEffect(() => {
    if (!mapRef.current || !isValidCoord) return;

    // 1. Cleanup old instance if it exists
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

    // 3. Initialize new map
    const map = L.map(mapRef.current, {
      zoomControl: false,
      scrollWheelZoom: true
    }).setView(center, 15);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors"
    }).addTo(map);

    mapInstance.current = map;

    // 4. Add Marker
    L.marker(center, {
      icon: getIcon(poi.type)
    })
    .addTo(map)
    .bindPopup(`<strong>${poi.name}</strong>`)
    .openPopup();

    const timer = setTimeout(() => {
      if (mapInstance.current) mapInstance.current.invalidateSize();
    }, 400);

    // 4. Cleanup
    return () => {
      clearTimeout(timer);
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
  }, [center[0], center[1], isValidCoord, poi?.id]);

  if (!poi || !isValidCoord) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center">
        <h1 className="text-2xl font-bold mb-4 uppercase tracking-tighter">Location invalid or missing</h1>
        <button 
          onClick={() => navigate(-1)}
          className="bg-blue-600 text-white px-6 py-2 rounded-xl font-black uppercase tracking-widest text-xs"
        >Go Back</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-full bg-[#f8fafc]">
      {/* Left panel */}
      <div className="w-full lg:w-[500px] bg-white border-r border-slate-200 overflow-y-auto z-10 shadow-2xl relative">
        <div className="sticky top-0 bg-white/80 backdrop-blur-md p-6 border-b border-slate-100 z-10">
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-400 hover:text-slate-900 transition-colors"
          >
            <ChevronLeft size={14} /> Back to Search
          </button>
        </div>

        <div className="p-8">
           <div className={cn(
             "w-16 h-16 rounded-3xl flex items-center justify-center mb-8",
             poi.type === 'hospital' ? "bg-red-50 text-red-600" :
             poi.type === 'restaurant' ? "bg-green-50 text-green-600" :
             poi.type === 'park' ? "bg-emerald-50 text-emerald-600" :
             "bg-blue-50 text-blue-600"
           )}>
             {poi.type === 'hospital' ? <HeartPulse size={32} /> : 
              poi.type === 'restaurant' ? <UtensilsCrossed size={32} /> : 
              poi.type === 'park' ? <Palmtree size={32} /> :
              <Compass size={32} />}
           </div>

           <h1 className="text-3xl font-black text-slate-900 leading-tight mb-2 uppercase tracking-tighter">{poi.name}</h1>
           <div className="flex items-center gap-2 text-slate-400 mb-8">
              <MapPin size={14} />
              <span className="text-[10px] font-black uppercase tracking-widest">{poi.type} FOUND ON ROUTE</span>
           </div>

           <div className="grid grid-cols-2 gap-4 mb-10">
              <div className="bg-slate-50 p-4 rounded-2xl">
                 <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Status</div>
                 <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-blue-500" />
                    <span className="text-sm font-bold uppercase tracking-widest text-slate-600">Verified Spot</span>
                 </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl">
                 <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Distance</div>
                 <div className="text-xl font-bold uppercase tracking-tighter">{realDistance} km</div>
              </div>
           </div>

           <div className="space-y-8">
              <section>
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Availability</h4>
                <div className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                  <Clock size={20} className="text-slate-400" />
                  <div className="flex-1">
                    <div className="text-[11px] font-bold text-slate-600 uppercase">Operational Status</div>
                    <div className="text-[10px] text-slate-400 tracking-wide uppercase font-black">Data Not Available Locally</div>
                  </div>
                </div>
              </section>

              <section>
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Contact Information</h4>
                <div className="space-y-3">
                   <div className="flex items-center gap-3 p-3 border border-slate-100 rounded-xl">
                      <Phone size={14} className="text-slate-400" />
                      <span className="text-sm font-medium text-slate-600 font-mono tracking-tight">{poi.details?.phone || "Contact Not Registered"}</span>
                   </div>
                </div>
              </section>
           </div>
        </div>
      </div>

      {/* Map panel */}
      <div className="flex-1 relative min-h-[400px]">
        <div 
          ref={mapRef}
          className="w-full h-full"
          style={{ background: '#f8fafc' }}
        />

        <div className="absolute top-4 right-4 z-[1000] bg-white p-2 rounded-xl shadow-lg border border-slate-200">
           <div className="flex items-center gap-2 px-3 py-1">
              <div className="w-2 h-2 rounded-full bg-blue-600" />
              <span className="text-[10px] font-black uppercase tracking-tighter">Satellite Lock: High Precision</span>
           </div>
        </div>
      </div>
    </div>
  );
}
