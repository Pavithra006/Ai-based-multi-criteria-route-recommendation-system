import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoutes } from '../context/RouteContext';
import { POI } from '../types';
import { ChevronRight, MapPin, Star, Clock, Info } from 'lucide-react';
import { cn, getDistance } from '../lib/utils';

interface POIListPageProps {
  type: 'hospital' | 'restaurant' | 'place' | 'all';
  title: string;
}

export function POIListPage({ type, title }: POIListPageProps) {
  const navigate = useNavigate();
  const { allPois, activeRoute } = useRoutes();
  const [search, setSearch] = useState('');

  const startCoord = activeRoute?.polyline ? JSON.parse(activeRoute.polyline)[0] : null;

  const filteredPois = allPois.filter(poi => {
    const matchesSearch = poi.name.toLowerCase().includes(search.toLowerCase());
    if (type === 'all') return matchesSearch;
    if (type === 'place') return (poi.type === 'attraction' || poi.type === 'park') && matchesSearch;
    return poi.type === type && matchesSearch;
  });

  return (
    <div className="flex flex-col h-full bg-[#f8fafc]">
      <div className="p-8 border-b border-slate-200 bg-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">{title}</h1>
            <p className="text-slate-500 text-sm font-medium mt-1">
              Found {filteredPois.length} locations near your active route.
            </p>
          </div>
          
          <div className="relative max-w-sm w-full">
            <Info className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder={`Search ${title.toLowerCase()}...`}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        {filteredPois.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 text-center opacity-30">
             <MapPin size={48} className="mb-4" />
             <p className="text-lg font-bold uppercase tracking-widest">No Results Found</p>
             <p className="text-sm">Try searching for a route first to harvest locations.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredPois.map((poi) => (
              <div 
                key={poi.id}
                onClick={() => navigate(`/${type === 'place' ? 'places' : type + 's'}/${poi.id}`)}
                className="bg-white border border-slate-200 rounded-3xl p-6 hover:shadow-xl hover:border-blue-300 transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={cn(
                    "p-3 rounded-2xl",
                    poi.type === 'hospital' ? "bg-red-50 text-red-500" :
                    poi.type === 'restaurant' ? "bg-green-50 text-green-500" :
                    "bg-blue-50 text-blue-500"
                  )}>
                    <MapPin size={24} />
                  </div>
                </div>

                <h3 className="text-lg font-bold text-slate-800 leading-tight group-hover:text-blue-600 transition-colors uppercase tracking-tight">{poi.name}</h3>
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">{poi.type}</p>
                
                <p className="text-slate-500 text-sm mt-4 line-clamp-2 leading-relaxed">
                  {poi.details?.description || poi.details?.brand || "Real-time location found near your planned route."}
                </p>

                <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
                   <div className="flex items-center gap-2">
                      <Clock size={14} className="text-slate-400" />
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">
                        {startCoord ? `${Number(getDistance(startCoord[0], startCoord[1], poi.lat, poi.lon)).toFixed(1)} km away` : 'Location Verified'}
                      </span>
                   </div>
                   <span className="text-blue-600 text-xs font-bold uppercase tracking-widest flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                     Details <ChevronRight size={14} />
                   </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
