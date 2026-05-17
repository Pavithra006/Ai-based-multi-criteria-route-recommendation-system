import React, { useState, useEffect, useMemo, Component, ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { MapComponent } from './components/Map';
import { analyzeRoutes, analyzeUserBehavior } from './lib/gemini';
import { 
  Search, 
  MapPin, 
  Navigation, 
  Shield, 
  HeartPulse, 
  Palmtree, 
  UtensilsCrossed, 
  Building2,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  Clock,
  Route as RouteIcon,
  ChevronRight,
  TrendingUp,
  History,
  Sparkles,
  Compass,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatCurrency, getDistanceFromRoute, isNearRoute } from './lib/utils';
import { db } from './lib/firebase';
import { collection, addDoc, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { SearchParams, RouteDetail } from './types';
import { saveRoute, getUserRoutes, deleteRoute, MongoRoute } from './lib/mongodb';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

import { geocode } from './lib/osrm';
import { fetchPOIsAlongRoute } from './lib/overpass';
import { Routes, Route, Navigate } from 'react-router-dom';
import { RouteProvider, useRoutes } from './context/RouteContext';
import { POIListPage } from './pages/POIListPage';
import { POIDetailPage } from './pages/POIDetailPage';

function Login() {
  const { login, loginWithEmail, registerWithEmail } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        if (!name) throw new Error('Please enter your name');
        await registerWithEmail(email, password, name);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err: any) {
      let message = err.message || 'Authentication failed';
      if (err.code === 'auth/invalid-credential') {
        message = isRegister 
          ? 'This email format is invalid or already in use.' 
          : 'Incorrect email or password. Please try again or sign up if you are new.';
      } else if (err.code === 'auth/email-already-in-use') {
        message = 'This email is already registered. Please sign in instead.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password is too weak. Please use at least 6 characters.';
      } else if (err.code === 'auth/user-not-found') {
        message = 'No account found with this email. Please sign up first.';
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-[2rem] p-10 shadow-2xl overflow-hidden relative"
      >
        {/* Design Accents */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
        
        <div className="relative z-10 text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-600/20">
            <RouteIcon className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">SmartRoute <span className="text-blue-500">AI</span></h1>
          <p className="text-slate-400 mb-8 text-sm font-medium">{isRegister ? 'Create your professional travel profile.' : 'Sign in to your secure companion.'}</p>
          
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {isRegister && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-1">Username / Name</label>
                <input 
                  type="text" 
                  placeholder="John Doe"
                  required
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-1">Email Address</label>
              <input 
                type="email" 
                placeholder="name@company.com"
                required
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-1">Secret Password</label>
              <input 
                type="password" 
                placeholder="••••••••"
                required
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-xs text-red-500 font-bold bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                {error}
              </p>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white font-bold py-4 px-6 rounded-xl hover:bg-blue-700 transition-all active:scale-[0.98] shadow-lg shadow-blue-600/20 disabled:opacity-50"
            >
              {loading ? 'Processing...' : isRegister ? 'Register Account' : 'Sign In Now'}
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest text-slate-500"><span className="bg-slate-900 px-4">Or Quick Access</span></div>
          </div>

          <button 
            onClick={login}
            className="w-full flex items-center justify-center gap-3 bg-slate-800 text-white font-semibold py-3.5 px-6 rounded-xl hover:bg-slate-700 transition-all active:scale-[0.98] border border-slate-700"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/0/google.svg" className="w-4 h-4" alt="Google" />
            <span className="text-sm">Sign in with Google</span>
          </button>

          <p className="mt-8 text-xs text-slate-500 font-medium">
            {isRegister ? 'Already have an account?' : "Don't have an account yet?"}
            <button 
              onClick={() => setIsRegister(!isRegister)}
              className="ml-1 text-blue-500 font-bold hover:underline"
            >
              {isRegister ? 'Login here' : 'Sign up for free'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function PlanningView({ onSearch, error }: { onSearch: (params: SearchParams) => any, error?: string | null, key?: React.Key }) {
  const [params, setParams] = useState<SearchParams>({
    source: '',
    destination: '',
    purpose: 'Health & Emergency',
    healthCondition: 'None',
    budgetRange: 'Medium',
    safetyPriority: 'High'
  });

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Route Planning</label>
        <div className="space-y-2">
          <div className="relative">
             <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
             <input 
                type="text" 
                placeholder="From: Location"
                className="w-full border border-slate-200 rounded p-2.5 pl-9 text-sm bg-slate-50 outline-none focus:border-blue-500"
                value={params.source}
                onChange={(e) => setParams({ ...params, source: e.target.value })}
              />
          </div>
          <div className="relative">
             <Navigation className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
             <input 
                type="text" 
                placeholder="To: Destination"
                className="w-full border border-slate-200 rounded p-2.5 pl-9 text-sm bg-slate-50 outline-none focus:border-blue-500"
                value={params.destination}
                onChange={(e) => setParams({ ...params, destination: e.target.value })}
              />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 border border-slate-200 rounded bg-white">
            <div className="text-[9px] text-slate-400 font-bold uppercase mb-1">Purpose</div>
            <select 
              className="w-full text-xs font-semibold bg-transparent outline-none p-0 cursor-pointer"
              value={params.purpose}
              onChange={(e) => setParams({ ...params, purpose: e.target.value })}
            >
              <option>Health & Emergency</option>
              <option>Tour & Outings</option>
              <option>Shopping</option>
              <option>Business</option>
            </select>
          </div>
          <div className="p-2 border border-slate-200 rounded bg-white">
            <div className="text-[9px] text-slate-400 font-bold uppercase mb-1">Health</div>
            <select 
              className="w-full text-xs font-semibold bg-transparent outline-none p-0 cursor-pointer"
              value={params.healthCondition}
              onChange={(e) => setParams({ ...params, healthCondition: e.target.value })}
            >
              <option>None</option>
              <option>Cardiac Care</option>
              <option>Respiratory</option>
              <option>Mobility</option>
            </select>
          </div>
        </div>

        <button 
          onClick={() => onSearch(params)}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md text-sm"
        >
          Generate Optimized Routes
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2 items-start mb-4">
          <AlertTriangle className="text-red-500 w-4 h-4 mt-0.5 shrink-0" />
          <p className="text-[11px] text-red-600 leading-tight font-medium">{error}</p>
        </div>
      )}

      <div className="pt-6 border-t border-slate-100">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">AI Insights</h3>
        <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
          Based on your past Friday logins, we suggest the 101-S alternate to avoid recurring 5 PM congestion near hospitals.
        </p>
      </div>
    </div>
  );
}

function RouteResultView({ 
  currentRoute,
  allRoutes,
  onBack, 
  onPoiClick,
  onSelectRoute,
  onCompareAll
}: { 
  currentRoute: RouteDetail, 
  allRoutes: RouteDetail[],
  onBack: () => void,
  onPoiClick: (type: string) => void,
  onSelectRoute: (route: RouteDetail) => void,
  onCompareAll: () => void,
  key?: React.Key
}) {

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">
           Planned Routes
        </h3>
        <button onClick={onBack} className="text-[10px] uppercase font-bold text-slate-400 hover:text-slate-600">New Search</button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2 -mr-2">
        {allRoutes.length === 1 && (
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl mb-2">
            <p className="text-[10px] text-amber-700 font-medium">Only one optimal route available for this location.</p>
          </div>
        )}
        {allRoutes.map((route, idx) => {
          const isActive = route.id === currentRoute.id;

          return (
            <div 
              key={route.id}
              onClick={() => onSelectRoute(route)}
              className={cn(
                 "border rounded-2xl p-4 cursor-pointer transition-all hover:border-blue-300 relative group",
                 isActive 
                  ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600 shadow-sm" 
                  : "border-slate-200 bg-white"
              )}
            >
              {isActive && (
                <div className="absolute -top-2 -right-2 bg-blue-600 text-white p-1 rounded-full shadow-lg">
                   <ShieldCheck size={12} />
                </div>
              )}
              
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className={cn("font-bold text-sm", isActive ? "text-blue-700" : "text-slate-800")}>
                    {route.name}
                  </span>
                  <div className="flex gap-2 mt-0.5">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{route.distance}</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">•</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{route.duration}</span>
                  </div>
                </div>
                <span className={cn(
                  "text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-tighter",
                  idx === 0 ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                )}>
                  {idx === 0 ? "Fastest" : "Alternative"}
                </span>
              </div>
              
              <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2 italic">
                {route.description}
              </p>

              {isActive && (
                 <div className="mt-4 grid grid-cols-2 gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onPoiClick('health'); }}
                      className="bg-white border border-blue-200 text-[9px] font-bold uppercase p-2 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors"
                    >
                      <HeartPulse size={12} className="text-red-500" />
                      Hospitals
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onPoiClick('food'); }}
                      className="bg-white border border-blue-200 text-[9px] font-bold uppercase p-2 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors"
                    >
                      <UtensilsCrossed size={12} className="text-orange-500" />
                      Food Stops
                    </button>
                 </div>
              )}
            </div>
          );
        })}
      </div>

      <button 
        onClick={onCompareAll}
        className="w-full bg-slate-900 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest hover:bg-black transition-all group active:scale-95 shrink-0"
      >
        <Sparkles size={14} className="text-blue-400 group-hover:scale-125 transition-transform" />
        Full Comparison View
      </button>

      <div className="pt-4 border-t border-slate-100">
         <div className="flex items-center gap-2 text-blue-600 mb-1">
            <AlertCircle size={12} />
            <span className="text-[10px] font-bold uppercase">Safe Routing Active</span>
         </div>
         <p className="text-[9px] text-slate-400 leading-tight">
            Switch routes by clicking cards here or directly on the map paths.
         </p>
      </div>
    </div>
  );
}

// ─── Vehicle-Based Insights Component ────────────────────────────────────────
const VEHICLE_CONFIG = {
  Car:  { mileage: 15, fuelPrice: 100, timeMultiplier: 1.0,    icon: '🚗', color: 'blue',   label: 'Car',  fuelLabel: 'Petrol/Diesel' },
  Bike: { mileage: 40, fuelPrice: 100, timeMultiplier: 0.85,   icon: '🏍️', color: 'orange', label: 'Bike', fuelLabel: 'Petrol'        },
  Bus:  { mileage: 0,  fuelPrice: 0,   timeMultiplier: 1.3,    icon: '🚌', color: 'green',  label: 'Bus',  fuelLabel: 'Ticket Fare'   },
} as const;
type VehicleType = keyof typeof VEHICLE_CONFIG;

function InsightsView({ route }: { route: RouteDetail }) {
  const [vehicle, setVehicle] = useState<VehicleType>('Car');

  // Parse raw distance and duration from the route
  // Distance may be "145.2 km" or a plain number
  const rawDistKm = (() => {
    const s = String(route.distance ?? '');
    const n = parseFloat(s.replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  })();

  const rawMins = (() => {
    const s = String(route.duration ?? '');
    // Handle "2h 30m", "150 mins", "150", or number
    const hoursMatch = s.match(/(\d+)\s*h/);
    const minsMatch  = s.match(/(\d+)\s*m(?:in)?/);
    if (hoursMatch || minsMatch) {
      return (hoursMatch ? parseInt(hoursMatch[1]) * 60 : 0) + (minsMatch ? parseInt(minsMatch[1]) : 0);
    }
    const n = parseInt(s);
    return isNaN(n) ? 0 : n;
  })();

  const cfg = VEHICLE_CONFIG[vehicle];

  // Adjusted time
  const adjMins = Math.round(rawMins * cfg.timeMultiplier);
  const timeStr = adjMins >= 60
    ? `${Math.floor(adjMins / 60)}h ${adjMins % 60}m`
    : `${adjMins} min`;

  // Budget
  const budget = vehicle === 'Bus'
    ? Math.round(rawDistKm * 2)
    : Math.round((rawDistKm / cfg.mileage) * cfg.fuelPrice);

  const perKm = vehicle === 'Bus' ? 2 : parseFloat((cfg.fuelPrice / cfg.mileage).toFixed(1));

  const colorMap: Record<string, string> = {
    blue:   'bg-blue-600',
    orange: 'bg-orange-500',
    green:  'bg-emerald-600',
  };
  const ringMap: Record<string, string> = {
    blue:   'ring-blue-400',
    orange: 'ring-orange-400',
    green:  'ring-emerald-400',
  };
  const textMap: Record<string, string> = {
    blue:   'text-blue-600',
    orange: 'text-orange-500',
    green:  'text-emerald-600',
  };
  const bgLightMap: Record<string, string> = {
    blue:   'bg-blue-50',
    orange: 'bg-orange-50',
    green:  'bg-emerald-50',
  };

  return (
    <div className="space-y-5 flex flex-col h-full pb-4">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <h2 className="text-xs font-black uppercase tracking-widest text-slate-800">Route Insights</h2>
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-1 rounded-lg">
          {route.name}
        </span>
      </div>

      {/* Vehicle Selector */}
      <div className="shrink-0 bg-slate-100 p-1.5 rounded-2xl flex gap-1.5">
        {(Object.keys(VEHICLE_CONFIG) as VehicleType[]).map(v => {
          const isActive = vehicle === v;
          return (
            <button
              key={v}
              onClick={() => setVehicle(v)}
              className={cn(
                'flex-1 flex flex-col items-center py-2.5 rounded-xl transition-all duration-200 gap-0.5',
                isActive
                  ? `${colorMap[VEHICLE_CONFIG[v].color]} text-white shadow-lg scale-[1.03]`
                  : 'text-slate-500 hover:bg-white hover:shadow-sm'
              )}
            >
              <span className="text-lg leading-none">{VEHICLE_CONFIG[v].icon}</span>
              <span className="text-[10px] font-black uppercase tracking-widest">{v}</span>
            </button>
          );
        })}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-2.5 shrink-0">
        {/* Distance */}
        <div className="bg-white border border-slate-100 rounded-2xl p-3 text-center shadow-sm">
          <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Distance</div>
          <div className="text-lg font-black text-slate-900 leading-tight">{rawDistKm.toFixed(1)}</div>
          <div className="text-[8px] font-bold text-slate-400">km</div>
        </div>
        {/* Time */}
        <div className={cn('rounded-2xl p-3 text-center shadow-sm', bgLightMap[cfg.color])}>
          <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Est. Time</div>
          <div className={cn('text-lg font-black leading-tight', textMap[cfg.color])}>{timeStr}</div>
          <div className="text-[8px] font-bold text-slate-400">
            {vehicle === 'Bike' ? '15% faster' : vehicle === 'Bus' ? '30% slower' : 'normal'}
          </div>
        </div>
        {/* Budget */}
        <div className="bg-white border border-slate-100 rounded-2xl p-3 text-center shadow-sm">
          <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Budget</div>
          <div className="text-lg font-black text-emerald-600 leading-tight">₹{budget}</div>
          <div className="text-[8px] font-bold text-slate-400">total</div>
        </div>
      </div>

      {/* Breakdown Card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm shrink-0 space-y-3">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cost Breakdown</h3>

        <div className="flex justify-between items-center py-2 border-b border-slate-50">
          <span className="text-[11px] font-bold text-slate-600">Distance</span>
          <span className="text-[11px] font-black text-slate-800">{rawDistKm.toFixed(1)} km</span>
        </div>

        <div className="flex justify-between items-center py-2 border-b border-slate-50">
          <span className="text-[11px] font-bold text-slate-600">Rate</span>
          <span className="text-[11px] font-black text-slate-800">
            {vehicle === 'Bus' ? '₹2 / km (Bus Fare)' : `₹${perKm}/km (${cfg.fuelLabel})`}
          </span>
        </div>

        {vehicle !== 'Bus' && (
          <div className="flex justify-between items-center py-2 border-b border-slate-50">
            <span className="text-[11px] font-bold text-slate-600">Fuel Needed</span>
            <span className="text-[11px] font-black text-slate-800">
              {(rawDistKm / cfg.mileage).toFixed(2)} L
            </span>
          </div>
        )}

        <div className="flex justify-between items-center py-2">
          <span className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Total</span>
          <span className={cn('text-base font-black', textMap[cfg.color])}>₹{budget}</span>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 shrink-0">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">All Vehicles</h3>
        <div className="space-y-2">
          {(Object.keys(VEHICLE_CONFIG) as VehicleType[]).map(v => {
            const c = VEHICLE_CONFIG[v];
            const vBudget = v === 'Bus'
              ? Math.round(rawDistKm * 2)
              : Math.round((rawDistKm / c.mileage) * c.fuelPrice);
            const vMins = Math.round(rawMins * c.timeMultiplier);
            const vTime = vMins >= 60 ? `${Math.floor(vMins/60)}h ${vMins%60}m` : `${vMins}m`;
            const isActive = v === vehicle;
            return (
              <button
                key={v}
                onClick={() => setVehicle(v)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all text-left',
                  isActive
                    ? `${colorMap[c.color]} text-white shadow-md`
                    : 'hover:bg-white'
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{c.icon}</span>
                  <span className={cn('text-[11px] font-black uppercase', isActive ? 'text-white' : 'text-slate-700')}>{v}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className={cn('text-[10px] font-bold', isActive ? 'text-white/80' : 'text-slate-500')}>{vTime}</span>
                  <span className={cn('text-[11px] font-black', isActive ? 'text-white' : textMap[c.color])}>₹{vBudget}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Tip */}
      <div className={cn('rounded-2xl p-4 shrink-0 flex items-start gap-3', bgLightMap[cfg.color])}>
        <Sparkles size={14} className={cn('mt-0.5 shrink-0', textMap[cfg.color])} />
        <p className="text-[10px] text-slate-600 leading-relaxed font-medium">
          {vehicle === 'Car'  && 'Tip: Avoid peak hours to reduce fuel consumption. Use AC moderately on highway stretches.'}
          {vehicle === 'Bike' && 'Tip: Maintain 60–80 km/h for best mileage. Avoid hard braking on downhill sections.'}
          {vehicle === 'Bus'  && 'Tip: Book express bus services for this route to save up to 30 minutes compared to regular stops.'}
        </p>
      </div>
    </div>
  );
}

function BudgetView({ 
  route 
}: { 
  route: RouteDetail 
}) {
  const data = Object.entries(route?.budget?.breakdown || {}).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value
  }));

  const COLORS = ['#10b981', '#f59e0b', '#3b82f6', '#ef4444'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-zinc-200 dark:border-zinc-800"
      >
        <h2 className="text-xl font-bold mb-8 uppercase tracking-widest">Expense Distribution</h2>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#18181b', 
                  border: '1px solid #27272a', 
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px'
                }} 
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }}
        className="bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-zinc-200 dark:border-zinc-800"
      >
        <h2 className="text-xl font-bold mb-8 uppercase tracking-widest">Budget Optimization</h2>
        <div className="space-y-6">
          <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
            <h4 className="font-bold text-emerald-500 text-sm mb-1">AI Recommendation</h4>
            <p className="text-xs text-zinc-500 leading-relaxed">By choosing this route, you save approximately 15% on fuel compared to the shortest distance route due to optimized incline management.</p>
          </div>
          
          <div className="space-y-4">
            {data.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between">
                 <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                   <span className="text-sm font-medium">{item.name}</span>
                 </div>
                 <span className="font-bold">{formatCurrency(item.value)}</span>
              </div>
            ))}
            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
              <span className="font-bold uppercase tracking-widest text-[10px] text-zinc-400">Total Budget</span>
              <span className="text-2xl font-bold">{route?.budget?.estimatedTotal !== undefined ? formatCurrency(route.budget.estimatedTotal) : 'N/A'}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function RouteComparisonView({ routes, onSelect, onClose }: { routes: RouteDetail[], onSelect: (r: RouteDetail) => void, onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[9999] bg-slate-950/95 backdrop-blur-3xl flex flex-col p-6 md:p-16 overflow-y-auto"
    >
      <div className="flex justify-between items-center mb-12">
        <div>
          <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Select Alternate Path</h2>
          <p className="text-slate-400 font-medium tracking-wide">Choose the real-time optimized route for your destination</p>
        </div>
        <button 
          onClick={onClose}
          className="bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {routes.map((route, i) => (
          <motion.div 
            key={route.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { delay: i * 0.1 } }}
            onClick={() => { onSelect(route); onClose(); }}
            className={cn(
              "bg-slate-900 border border-slate-800 rounded-[2rem] p-8 cursor-pointer hover:border-blue-500 transition-all group relative overflow-hidden"
            )}
          >
            {i === 0 && (
              <div className="absolute top-0 right-0 bg-blue-600 text-white px-6 py-2 rounded-bl-2xl text-[10px] font-black uppercase tracking-widest">
                Recommended
              </div>
            )}
            
            <h3 className="text-xl font-bold text-white mb-2">{route.name}</h3>
            <p className="text-slate-400 text-sm mb-8 leading-relaxed h-12 overflow-hidden line-clamp-2">{route.description}</p>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-slate-800/50 p-4 rounded-2xl">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Distance</div>
                <div className="text-xl font-bold text-white tracking-tight">{route.distance}</div>
              </div>
              <div className="bg-slate-800/50 p-4 rounded-2xl">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Duration</div>
                <div className="text-xl font-bold text-white tracking-tight">{route.duration}</div>
              </div>
            </div>

            <div className="flex items-center justify-between">
               <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Safety</div>
                  <div className="flex items-center gap-2">
                    <Shield className={cn("w-4 h-4", i === 0 ? "text-emerald-500" : "text-blue-500")} />
                    <span className="text-sm font-bold text-white">{route.safetyLevel}</span>
                  </div>
               </div>
               <div className="text-right">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Est. Cost</div>
                  <div className="text-xl font-bold text-white">
                    {route?.budget?.estimatedTotal !== undefined 
                      ? formatCurrency(route.budget.estimatedTotal).split('.')[0] 
                      : 'N/A'}
                  </div>
               </div>
            </div>

            <div className="mt-8 pt-8 border-t border-slate-800 flex justify-center">
              <span className="text-blue-500 font-bold text-xs uppercase tracking-widest group-hover:translate-x-2 transition-transform inline-flex items-center gap-2">
                Select This Route <ChevronRight size={14} />
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function MainApp({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) {
  const { user } = useAuth();
  const { 
    allRoutes, setAllRoutes, 
    activeRouteId, setActiveRouteId, 
    activeRoute, 
    allPois, setAllPois,
    poisLoading 
  } = useRoutes();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  const [selectedPoi, setSelectedPoi] = useState<POI | null>(null);
  const [poiCategory, setPoiCategory] = useState<'all' | 'hospital' | 'restaurant' | 'place' | 'shopping'>('all');
  const [routeHistory, setRouteHistory] = useState<MongoRoute[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const routeCoords = useMemo(() => {
    if (!activeRoute?.polyline) return [];
    try {
      return JSON.parse(activeRoute.polyline);
    } catch (e) {
      console.error("Polyline parse error:", e);
      return [];
    }
  }, [activeRoute?.polyline]);

  // Clear selection when switching tabs main-nav
  useEffect(() => {
    setSelectedPoi(null);
  }, [activeTab]);

  // Only update the MAP FILTER (poiCategory) based on route purpose.
  // NEVER call setActiveTab here — it would override the user's manual navigation.
  useEffect(() => {
    if (!activeRoute?.purpose) return;
    const lowerPurpose = activeRoute.purpose.toLowerCase();
    if (lowerPurpose.includes("emergency") || lowerPurpose.includes("health")) {
      setPoiCategory("hospital");
    } else if (lowerPurpose.includes("shopping")) {
      setPoiCategory("shopping");
    } else if (lowerPurpose.includes("tour") || lowerPurpose.includes("outing")) {
      setPoiCategory("place");
    } else {
      setPoiCategory('all');
    }
  }, [activeRoute?.purpose]);

  const filteredPois = allPois.filter(poi => {
    // 1. Proximity Check: Only show POIs within 2km of the route
    if (routeCoords.length > 0) {
      if (!isNearRoute(routeCoords, poi.lat, poi.lon, 2)) {
        return false;
      }
    }

    // 2. Category Check
    if (poiCategory === 'all') {
      if (!activeRoute?.purpose) return true;
      const purpose = activeRoute.purpose.toLowerCase();
      if (purpose.includes('emergency') || purpose.includes('health')) {
        return poi.type === 'hospital';
      }
      if (purpose.includes('shopping')) {
        return poi.type === 'shopping';
      }
      if (purpose.includes('tour') || purpose.includes('outing')) {
        return poi.type === 'attraction' || poi.type === 'park' || poi.type === 'restaurant';
      }
      return true; // general or fallback
    }
    if (poiCategory === 'place') return poi.type === 'attraction' || poi.type === 'park';
    return poi.type === poiCategory;
  });

  const handleSearch = async (params: SearchParams) => {
    setLoading(true);
    setError(null);
    setAllRoutes([]);
    setActiveRouteId(null);
    
    try {
      // 1. Geocode source and destination
      const [start, end] = await Promise.all([
        geocode(params.source),
        geocode(params.destination)
      ]);

      if (!start || !end) {
        throw new Error('Could not find those locations. Please be more specific.');
      }

      // 2. Fetch diverse routes proactively
      const url = `https://router.project-osrm.org/route/v1/driving/${start.lon},${start.lat};${end.lon},${end.lat}?overview=full&geometries=geojson&alternatives=true&steps=true`;
      
      const resp = await fetch(url);
      const res = await resp.json();
      
      let allFoundRoutes: any[] = [];
      if (res.code === 'Ok' && res.routes) {
        allFoundRoutes = res.routes;
      }
      
      if (allFoundRoutes.length === 0) {
        throw new Error('No valid routes available for this location.');
      }

      const routesData = allFoundRoutes.map((r: any, idx: number) => {
        const coordinates = r.geometry.coordinates.map((c: any) => [c[1], c[0]]);
        const steps = r.legs[0].steps
          .filter((s: any) => {
            // Filter out tiny segments except depart/arrive
            const t = s.maneuver?.type;
            if (t === 'depart' || t === 'arrive') return true;
            return s.distance >= 50; // skip steps shorter than 50m
          })
          .map((s: any) => {
            const type     = s.maneuver?.type     || 'continue';
            const modifier = s.maneuver?.modifier || '';
            const road     = s.name ? s.name : '';
            const roadText = road ? ` onto ${road}` : '';

            let instruction = '';
            if (type === 'depart') {
              instruction = road ? `Start on ${road}` : 'Start from your location';
            } else if (type === 'arrive') {
              instruction = 'You have arrived at your destination';
            } else if (type === 'roundabout' || type === 'rotary') {
              instruction = `Take the roundabout${roadText}`;
            } else if (type === 'merge') {
              instruction = `Merge${roadText}`;
            } else if (type === 'on ramp') {
              instruction = `Take the ramp${roadText}`;
            } else if (type === 'off ramp') {
              instruction = `Take the exit${roadText}`;
            } else if (type === 'fork') {
              instruction = modifier.includes('left')
                ? `Keep left${roadText}` : `Keep right${roadText}`;
            } else if (modifier === 'left') {
              instruction = `Turn left${roadText}`;
            } else if (modifier === 'right') {
              instruction = `Turn right${roadText}`;
            } else if (modifier === 'sharp left') {
              instruction = `Sharp left${roadText}`;
            } else if (modifier === 'sharp right') {
              instruction = `Sharp right${roadText}`;
            } else if (modifier === 'slight left') {
              instruction = `Slight left${roadText}`;
            } else if (modifier === 'slight right') {
              instruction = `Slight right${roadText}`;
            } else if (modifier === 'uturn') {
              instruction = `Make a U-turn${roadText}`;
            } else {
              instruction = road ? `Continue on ${road}` : 'Continue straight';
            }

            return {
              instruction,
              distance: s.distance,
              duration: s.duration,
              type,
              modifier,
              road,
              location: [s.maneuver.location[1], s.maneuver.location[0]]
            };
          });

        console.log(`Route ${idx} coordinates length:`, coordinates.length);
        if (coordinates.length < 5) {
          console.warn(`Route ${idx} has very few coordinates! Real road data might be missing.`);
        }
        return {
          id: `route-${idx}`,
          distance: `${(r.distance / 1000).toFixed(1)} km`,
          duration: `${Math.round(r.duration / 60)} mins`,
          coordinates: coordinates, // [lat, lon]
          steps: steps,
          rawIndex: idx
        };
      });

      // 3. AI Analysis (Gemini will name them uniquely)
      const result = await analyzeRoutes(params, routesData);
      
      const getRawIndex = (routeId: string | undefined, fallback: number) => {
        if (!routeId) return fallback % routesData.length;
        const match = routeId.match(/route-(\d+)/);
        const idx = match ? parseInt(match[1]) : fallback % routesData.length;
        return isNaN(idx) ? (fallback % routesData.length) : idx;
      };

      const finalBest = {
        ...result.bestRoute,
        id: `route-best-${Date.now()}`,
        polyline: JSON.stringify(routesData[getRawIndex(result.bestRoute?.id, 0)].coordinates),
        steps: routesData[getRawIndex(result.bestRoute?.id, 0)].steps,
        source: start.display_name,
        destination: end.display_name,
        purpose: params.purpose
      };

      const finalAlternates = (result.alternates || []).slice(0, routesData.length - 1).map((alt: any, idx: number) => {
        const rawIndex = getRawIndex(alt.id, idx + 1);
        return {
          ...alt,
          id: `route-alt-${idx}-${Date.now()}`,
          polyline: JSON.stringify(routesData[rawIndex].coordinates),
          steps: routesData[rawIndex].steps,
          source: start.display_name,
          destination: end.display_name,
          purpose: params.purpose
        };
      });

      const merged = [finalBest, ...finalAlternates];
      setAllRoutes(merged as RouteDetail[]);
      setActiveRouteId(merged[0].id);

      // ── Save best route to MongoDB ─────────────────────────
      if (user) {
        try {
          await saveRoute({
            userId: user.uid,
            name: finalBest.name,
            description: finalBest.description,
            source: start.display_name,
            destination: end.display_name,
            distance: finalBest.distance,
            duration: finalBest.duration,
            safetyLevel: finalBest.safetyLevel,
            purpose: params.purpose,
            healthCondition: params.healthCondition,
            budgetRange: params.budgetRange,
            estimatedCost: finalBest.budget?.estimatedTotal,
            polyline: finalBest.polyline,
            budget: finalBest.budget,
          });
        } catch (saveErr) {
          // Non-blocking — don't surface save errors to user
          console.warn('Route save to MongoDB failed:', saveErr);
        }
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message || 'An error occurred while planning your route.');
    } finally {
      setLoading(false);
    }
  };

  // ── Load route history when user opens the History tab ────
  const loadHistory = async () => {
    if (!user) return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const data = await getUserRoutes(user.uid, 1, 30);
      setRouteHistory(data.routes);
    } catch (e: any) {
      setHistoryError(e.message || 'Could not load history. Is the backend running?');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteHistory = async (routeId: string) => {
    if (!user) return;
    try {
      await deleteRoute(routeId, user.uid);
      setRouteHistory(prev => prev.filter(r => r._id !== routeId));
    } catch (e) {
      console.error('Delete route failed:', e);
    }
  };

  const renderSidebarContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center p-12 text-center h-full">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <h3 className="text-sm font-bold uppercase tracking-tight">Loading real route...</h3>
          <p className="text-[11px] text-slate-500 mt-2">Checking hospital availability and weather patterns...</p>
        </div>
      );
    }

    if (activeTab === 'dashboard') {
      return !activeRoute ? (
        <PlanningView onSearch={handleSearch} error={error} />
      ) : (
        <RouteResultView 
          currentRoute={activeRoute} 
          allRoutes={allRoutes}
          onBack={() => setAllRoutes([])} 
          onPoiClick={(type) => {
            if (type === 'health') {
              setPoiCategory('hospital');
              setActiveTab('hospitals');
            } else {
              setPoiCategory('restaurant');
              setActiveTab('restaurants');
            }
          }}
          onSelectRoute={(route) => setActiveRouteId(route.id)}
          onCompareAll={() => setShowComparison(true)}
        />
      );
    }

    if (activeTab === 'hospitals') {
      if (selectedPoi && selectedPoi.type === 'hospital') {
        const routeCoords = activeRoute?.polyline ? JSON.parse(activeRoute.polyline) : [];
        const distFromRoute = getDistanceFromRoute(selectedPoi.lat, selectedPoi.lon, routeCoords);
        return (
          <div className="space-y-6 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Hospital Detail</h1>
              <button 
                onClick={() => setSelectedPoi(null)} 
                className="text-[10px] font-black text-blue-600 uppercase"
              >Back to List</button>
            </div>
            <div className="bg-white border-2 border-red-500 p-6 rounded-[2rem] shadow-xl">
               <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mb-4">
                  <HeartPulse className="text-red-500 w-6 h-6" />
               </div>
               <h2 className="text-xl font-black text-slate-900 mb-2 leading-tight">{selectedPoi.name}</h2>
               <div className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Est. Travel From Route</span>
                    <span className="text-sm font-bold text-slate-800">{Math.ceil(distFromRoute * 2)} mins</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Proximity To Path</span>
                    <span className="text-sm font-bold text-slate-800">{distFromRoute.toFixed(2)} km</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Consultation Fee</span>
                    <span className="text-sm font-bold text-emerald-600">{formatCurrency(500)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Emergency Tier</span>
                    <span className="text-sm font-bold text-red-600">{formatCurrency(5000)} - Max</span>
                  </div>
                  <div className="pt-2">
                    <div className="flex items-center gap-2 text-emerald-500 mb-2">
                       <ShieldCheck size={14} />
                       <span className="text-[10px] font-black uppercase tracking-widest">24/7 Availability Confirmed</span>
                    </div>
                  </div>
               </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 italic text-[11px] text-slate-500 leading-relaxed font-medium">
               This facility is directly reachable via the main corridor. Recommended for cardiac and trauma stabilization.
            </div>
          </div>
        );
      }

      const hospitals = [...allPois].filter(p => p.type === 'hospital');
      return (
        <div className="space-y-6 h-full flex flex-col">
          <div className="flex items-center justify-between">
            <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Critical Care Sync</h1>
            <button onClick={() => setActiveTab('dashboard')} className="text-[10px] font-bold text-blue-600">Back</button>
          </div>
          <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center gap-3 shadow-sm">
             <HeartPulse className="text-red-600 w-5 h-5 shrink-0 animate-pulse" />
             <p className="text-[10px] text-red-800 font-bold leading-tight uppercase">Emergency mode active. Identifying nearest medical facilities.</p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 -mr-2">
            {hospitals.length === 0 ? (
               <div className="flex flex-col items-center justify-center p-12 opacity-40">
                  <HeartPulse size={40} className="mb-2" />
                  <p className="text-[11px] font-bold uppercase tracking-widest">No data synced</p>
               </div>
            ) : (
              hospitals.map((h, i) => (
                <div 
                  key={h.id} 
                  onClick={() => setSelectedPoi(h)}
                  className={cn(
                    "bg-white border p-4 rounded-2xl shadow-sm transition-all group hover:scale-[1.02] cursor-pointer",
                    i === 0 ? "border-red-500 ring-2 ring-red-500/10" : "border-slate-100"
                  )}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="text-sm font-black text-slate-800">{h.name}</div>
                    {i === 0 && (
                      <span className="bg-red-600 text-white text-[8px] font-black px-2 py-0.5 rounded shadow-lg uppercase tracking-widest">Nearest</span>
                    )}
                  </div>
                  <div className="text-[10px] text-red-500 font-bold uppercase tracking-widest mb-3 flex items-center gap-1">
                    <ShieldCheck size={10} /> 24/7 Response Available
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                     <span>{formatCurrency(500)} - {formatCurrency(5000)}</span>
                     <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (activeTab === 'restaurants') {
      if (selectedPoi && selectedPoi.type === 'restaurant') {
        const routeCoords = activeRoute?.polyline ? JSON.parse(activeRoute.polyline) : [];
        const distFromRoute = getDistanceFromRoute(selectedPoi.lat, selectedPoi.lon, routeCoords);
        return (
          <div className="space-y-6 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Dining Detail</h1>
              <button 
                onClick={() => setSelectedPoi(null)} 
                className="text-[10px] font-black text-blue-600 uppercase"
              >Back to List</button>
            </div>
            <div className="bg-white border-2 border-orange-500 p-6 rounded-[2rem] shadow-xl">
               <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center mb-4">
                  <UtensilsCrossed className="text-orange-500 w-6 h-6" />
               </div>
               <h2 className="text-xl font-black text-slate-900 mb-2 leading-tight">{selectedPoi.name}</h2>
               <div className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Off-Route Distance</span>
                    <span className="text-sm font-bold text-slate-800">{distFromRoute.toFixed(2)} km</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Price Range</span>
                    <span className="text-sm font-bold text-orange-600">{formatCurrency(200)} - {formatCurrency(2000)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rating</span>
                    <span className="text-sm font-bold text-slate-800">4.5/5.0</span>
                  </div>
               </div>
               <button className="w-full mt-6 bg-orange-500 text-white font-black py-4 rounded-xl uppercase text-[10px] tracking-widest shadow-lg shadow-orange-500/20 active:scale-95 transition-all">Add to Itinerary</button>
            </div>
          </div>
        );
      }

      const restaurants = allPois.filter(p => p.type === 'restaurant');
      return (
        <div className="space-y-6 h-full flex flex-col">
           <div className="flex items-center justify-between">
            <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Route Dining</h1>
            <button onClick={() => setActiveTab('dashboard')} className="text-[10px] font-bold text-blue-600 font-black">Back</button>
          </div>
          <div className="bg-orange-50 border border-orange-200 p-4 rounded-xl flex items-center gap-3">
             <UtensilsCrossed className="text-orange-600 w-5 h-5 shrink-0" />
             <p className="text-[10px] text-orange-800 font-black tracking-tight uppercase">Discovering {restaurants.length} gastronomy stops on your path.</p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 -mr-2">
            {restaurants.length === 0 ? (
               <p className="text-[11px] text-slate-400 font-black uppercase tracking-widest text-center py-12">Checking for local flavor...</p>
            ) : (
              restaurants.map(r => (
                <div 
                  key={r.id} 
                  onClick={() => setSelectedPoi(r)}
                  className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:border-orange-300 transition-all cursor-pointer group"
                >
                  <div className="flex justify-between items-center">
                    <div className="text-sm font-black text-slate-800 mb-1 group-hover:text-orange-600 transition-colors">{r.name}</div>
                    <ChevronRight size={12} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2 mt-1">
                    <span className="text-orange-500">Premium</span> • <span className="text-emerald-500">Budget Friendly</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (activeTab === 'places') {
      if (selectedPoi && (selectedPoi.type === 'attraction' || selectedPoi.type === 'park')) {
        const routeCoords = activeRoute?.polyline ? JSON.parse(activeRoute.polyline) : [];
        const distFromRoute = getDistanceFromRoute(selectedPoi.lat, selectedPoi.lon, routeCoords);
        return (
          <div className="space-y-6 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Place Context</h1>
              <button 
                onClick={() => setSelectedPoi(null)} 
                className="text-[10px] font-black text-blue-600 uppercase"
              >Back to List</button>
            </div>
            <div className="bg-white border-2 border-emerald-500 p-6 rounded-[2rem] shadow-xl">
               <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-4">
                  <Compass className="text-emerald-500 w-6 h-6" />
               </div>
               <h2 className="text-xl font-black text-slate-900 mb-2 leading-tight">{selectedPoi.name}</h2>
               <div className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Category</span>
                    <span className="text-sm font-bold text-emerald-600 uppercase tracking-widest">{selectedPoi.type}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Proximity</span>
                    <span className="text-sm font-bold text-slate-800">{distFromRoute.toFixed(2)} km</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Entry Est.</span>
                    <span className="text-sm font-bold text-slate-800">{formatCurrency(0)} - {formatCurrency(1000)}</span>
                  </div>
               </div>
            </div>
          </div>
        );
      }

      const places = allPois.filter(p => p.type === 'attraction' || p.type === 'park');
      return (
        <div className="space-y-6 h-full flex flex-col">
           <div className="flex items-center justify-between">
            <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Cultural Discovery</h1>
            <button onClick={() => setActiveTab('dashboard')} className="text-[10px] font-bold text-blue-600">Back</button>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center gap-3">
             <Compass className="text-emerald-600 w-5 h-5 shrink-0" />
             <p className="text-[10px] text-emerald-800 font-black uppercase tracking-tight">Syncing {places.length} landmarks and leisure zones.</p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 -mr-2">
            {places.length === 0 ? (
               <p className="text-[11px] text-slate-400 italic text-center font-bold tracking-widest uppercase py-12">Mapping tourist interest points...</p>
            ) : (
              places.map(p => (
                <div 
                  key={p.id} 
                  onClick={() => setSelectedPoi(p)}
                  className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm hover:border-emerald-300 transition-all relative overflow-hidden group cursor-pointer"
                >
                  <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                    {p.type === 'park' ? <Palmtree size={48} /> : <Compass size={48} />}
                  </div>
                  <div className="relative z-10">
                    <div className="flex justify-between items-center">
                      <div className="text-sm font-black text-slate-800 mb-1">{p.name}</div>
                      <ChevronRight size={12} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
                    </div>
                    <div className="text-[10px] text-emerald-600 font-black uppercase tracking-[0.1em]">{p.type === 'park' ? 'Green Space' : 'Landmark Site'}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (activeTab === 'shopping') {
      if (selectedPoi && selectedPoi.type === 'shopping') {
        const routeCoords = activeRoute?.polyline ? JSON.parse(activeRoute.polyline) : [];
        const distFromRoute = getDistanceFromRoute(selectedPoi.lat, selectedPoi.lon, routeCoords);
        return (
          <div className="space-y-6 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Shopping Center Pivot</h1>
              <button 
                onClick={() => setSelectedPoi(null)} 
                className="text-[10px] font-black text-blue-600 uppercase"
              >Back to List</button>
            </div>
            <div className="bg-white border-2 border-purple-500 p-6 rounded-[2rem] shadow-xl">
               <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center mb-4">
                  <Building2 className="text-purple-500 w-6 h-6" />
               </div>
               <h2 className="text-xl font-black text-slate-900 mb-2 leading-tight">{selectedPoi.name}</h2>
               <div className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Type</span>
                    <span className="text-sm font-bold text-purple-600 uppercase tracking-widest">Retail / Market</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-50">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Off-Route Detour</span>
                    <span className="text-sm font-bold text-slate-800">{distFromRoute.toFixed(2)} km</span>
                  </div>
               </div>
            </div>
          </div>
        );
      }

      const shops = allPois.filter(p => p.type === 'shopping');
      return (
        <div className="space-y-6 h-full flex flex-col">
           <div className="flex items-center justify-between">
            <h1 className="text-sm font-black uppercase tracking-widest text-slate-800">Shopping Destinations</h1>
            <button onClick={() => setActiveTab('dashboard')} className="text-[10px] font-bold text-blue-600">Back</button>
          </div>
          <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl flex items-center gap-3">
             <Building2 className="text-purple-600 w-5 h-5 shrink-0" />
             <p className="text-[10px] text-purple-800 font-black uppercase tracking-tight">Identified {shops.length} malls & markets along route.</p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 -mr-2">
            {shops.length === 0 ? (
               <p className="text-[11px] text-slate-400 italic text-center font-bold tracking-widest uppercase py-12">Checking commercial hubs...</p>
            ) : (
              shops.map(p => (
                <div 
                  key={p.id} 
                  onClick={() => setSelectedPoi(p)}
                  className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm hover:border-purple-300 transition-all relative overflow-hidden group cursor-pointer"
                >
                  <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Building2 size={48} />
                  </div>
                  <div className="relative z-10">
                    <div className="flex justify-between items-center">
                      <div className="text-sm font-black text-slate-800 mb-1">{p.name}</div>
                      <ChevronRight size={12} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
                    </div>
                    <div className="text-[10px] text-purple-600 font-black uppercase tracking-[0.1em]">Retail Complex</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (activeTab === 'alternates') {
      return (
        <div className="space-y-4 h-full flex flex-col">
          <div className="flex items-center justify-between shrink-0">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-800">Route History</h2>
            <button
              onClick={loadHistory}
              disabled={historyLoading}
              className="text-[10px] font-bold text-blue-600 uppercase hover:underline disabled:opacity-40"
            >
              {historyLoading ? 'Loading...' : 'Refresh'}
            </button>
          </div>

          {historyError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-[10px] text-red-600 font-bold">{historyError}</p>
              <p className="text-[9px] text-red-400 mt-1">Make sure the backend server is running: <code>npm run server</code></p>
            </div>
          )}

          {historyLoading ? (
            <div className="flex flex-col items-center justify-center flex-1 opacity-40">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
              <p className="text-[10px] font-bold uppercase tracking-widest">Fetching history...</p>
            </div>
          ) : routeHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 text-center opacity-40 py-12">
              <History size={36} className="mb-3" />
              <p className="text-[11px] font-bold uppercase tracking-widest">No routes yet</p>
              <p className="text-[10px] mt-1">Search for a route to start building history.</p>
              <button
                onClick={loadHistory}
                className="mt-4 text-[10px] text-blue-600 font-bold uppercase hover:underline"
              >Load History</button>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 -mr-1">
              {routeHistory.map((r) => (
                <div key={r._id} className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm hover:border-blue-200 transition-all group">
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-black text-slate-800 truncate">{r.name}</p>
                      <p className="text-[9px] text-slate-400 mt-0.5 truncate">
                        {r.source?.split(',')[0]} → {r.destination?.split(',')[0]}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteHistory(r._id)}
                      className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity text-slate-300 hover:text-red-500"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tight flex items-center gap-1">
                      <RouteIcon size={9} className="text-blue-500" />{r.distance || '—'}
                    </span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tight flex items-center gap-1">
                      <Clock size={9} className="text-emerald-500" />{r.duration || '—'}
                    </span>
                    {r.purpose && (
                      <span className="ml-auto text-[8px] px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded font-bold uppercase tracking-tight">
                        {r.purpose.split(' ')[0]}
                      </span>
                    )}
                  </div>
                  <p className="text-[8px] text-slate-300 mt-2">
                    {new Date(r.searchedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'directions' && activeRoute) {
      const steps = activeRoute.steps || [];

      // Icon helper: returns emoji + tailwind color class
      const getStepIcon = (type: string, modifier: string): { icon: string; bg: string; text: string } => {
        if (type === 'depart')                         return { icon: '📍', bg: 'bg-blue-600',   text: 'text-white' };
        if (type === 'arrive')                         return { icon: '🏁', bg: 'bg-emerald-600', text: 'text-white' };
        if (type === 'roundabout' || type === 'rotary') return { icon: '🔄', bg: 'bg-purple-100', text: 'text-purple-700' };
        if (modifier === 'left' || modifier === 'sharp left')   return { icon: '↰', bg: 'bg-amber-50',  text: 'text-amber-600' };
        if (modifier === 'right' || modifier === 'sharp right') return { icon: '↱', bg: 'bg-amber-50',  text: 'text-amber-600' };
        if (modifier === 'slight left')  return { icon: '↖', bg: 'bg-slate-100', text: 'text-slate-600' };
        if (modifier === 'slight right') return { icon: '↗', bg: 'bg-slate-100', text: 'text-slate-600' };
        if (modifier === 'uturn')        return { icon: '↩', bg: 'bg-red-50',    text: 'text-red-600' };
        return { icon: '↑', bg: 'bg-slate-100', text: 'text-slate-600' };
      };

      return (
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center gap-2 mb-4 shrink-0">
            <div className="w-7 h-7 bg-blue-600 rounded-xl flex items-center justify-center">
              <Navigation size={14} className="text-white" />
            </div>
            <div>
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-800">Turn-by-Turn</h2>
              <p className="text-[9px] text-slate-400 font-medium">
                {steps.length} steps · {activeRoute.distance} · {activeRoute.duration}
              </p>
            </div>
          </div>

          {steps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center opacity-40 flex-1">
              <Navigation size={32} className="mb-2" />
              <p className="text-[10px] font-bold uppercase">No directions found for this route.</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-1 -mr-1 pb-10">
              {/* Origin */}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-blue-100 shrink-0 ml-2" />
                <span className="text-[10px] font-black text-blue-700 uppercase tracking-widest line-clamp-1">
                  {activeRoute.source}
                </span>
              </div>

              {/* Steps */}
              {steps.map((step: any, idx: number) => {
                const { icon, bg, text } = getStepIcon(step.type || '', step.modifier || '');
                const distLabel = step.distance >= 1000
                  ? `${(step.distance / 1000).toFixed(1)} km`
                  : `${Math.round(step.distance)} m`;
                const minLabel = Math.ceil(step.duration / 60);
                const isLast = idx === steps.length - 1;

                return (
                  <div key={idx} className="flex gap-3 items-stretch group">
                    {/* Icon + connector line */}
                    <div className="flex flex-col items-center shrink-0">
                      <div className={cn(
                        'w-8 h-8 rounded-xl flex items-center justify-center text-base font-bold shrink-0 transition-all group-hover:scale-110',
                        bg, text
                      )}>
                        {icon}
                      </div>
                      {!isLast && (
                        <div className="w-0.5 flex-1 bg-slate-100 my-1 min-h-[16px]" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pb-3">
                      <p className="text-[12px] font-bold text-slate-800 leading-snug">
                        {step.instruction}
                      </p>
                      {step.road && step.type !== 'depart' && step.type !== 'arrive' && (
                        <span className="inline-block mt-1 text-[9px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-wide">
                          {step.road}
                        </span>
                      )}
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-tight">
                          {distLabel}
                        </span>
                        {minLabel > 0 && (
                          <span className="text-[9px] font-medium text-slate-400">
                            ~ {minLabel} min
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Destination */}
              <div className="flex items-center gap-3 mt-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100 shrink-0 ml-2" />
                <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest line-clamp-1">
                  {activeRoute.destination}
                </span>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeTab === 'budget') {
      if (!activeRoute) {
        return (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-30 py-12">
            <TrendingUp size={40} className="mb-3" />
            <p className="text-[10px] font-black uppercase tracking-widest">Search a route to see insights</p>
          </div>
        );
      }
      return <InsightsView route={activeRoute} />;
    }
    return (
      <div className="p-12 text-center opacity-30">
        <p className="text-[10px] font-black uppercase tracking-widest">Select a route to continue</p>
      </div>
    );
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
      sidebar={renderSidebarContent()}
    >
      <div className="relative h-full w-full overflow-hidden">
        <AnimatePresence>
          {showComparison && (
            <RouteComparisonView 
               routes={allRoutes} 
               onSelect={(r) => setActiveRouteId(r.id)}
               onClose={() => setShowComparison(false)} 
            />
          )}
        </AnimatePresence>

        <div className="h-full flex flex-col relative">
            {/* Mobile Overlay for Sidebar content when visible */}
            <div className="lg:hidden absolute inset-0 z-50 bg-white overflow-y-auto hidden">
              {renderSidebarContent()}
            </div>
            
            {/* POI Filter Bar */}
            {activeRoute && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200 shadow-xl flex items-center gap-1 shrink-0">
                <button 
                  onClick={() => setPoiCategory('all')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    poiCategory === 'all' ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
                  )}
                >All</button>
                <button 
                  onClick={() => setPoiCategory('hospital')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                    poiCategory === 'hospital' ? "bg-red-600 text-white" : "text-slate-500 hover:bg-slate-100"
                  )}
                >
                  <HeartPulse size={12} />
                  Hospitals
                </button>
                <button 
                  onClick={() => setPoiCategory('restaurant')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                    poiCategory === 'restaurant' ? "bg-orange-500 text-white" : "text-slate-500 hover:bg-slate-100"
                  )}
                >
                  <UtensilsCrossed size={12} />
                  Restaurants
                </button>
                <button 
                  onClick={() => setPoiCategory('place')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                    poiCategory === 'place' ? "bg-emerald-600 text-white" : "text-slate-500 hover:bg-slate-100"
                  )}
                >
                  <Palmtree size={12} />
                  Places
                </button>
                <button 
                  onClick={() => setPoiCategory('shopping')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                    poiCategory === 'shopping' ? "bg-purple-600 text-white" : "text-slate-500 hover:bg-slate-100"
                  )}
                >
                  <Building2 size={12} />
                  Shopping
                </button>
              </div>
            )}

            {/* Harvesting Indicator */}
            {poisLoading && (
              <div className="absolute bottom-10 left-10 z-[1000] bg-blue-600 text-white px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 animate-bounce">
                <Sparkles size={14} className="animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-tighter">Harvesting real-time spots...</span>
              </div>
            )}
            
            <MapComponent 
              routes={allRoutes}
              activeRouteId={activeRouteId}
              onSelectRoute={setActiveRouteId}
              pois={filteredPois}
              selectedPoi={selectedPoi}
              loading={loading}
            />
        </div>
      </div>
    </Layout>
  );
}

function AppContent() {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-600/20 animate-pulse">
          <RouteIcon className="text-white w-8 h-8" />
        </div>
        <p className="text-slate-400 font-medium animate-pulse">Initializing SmartRoute AI...</p>
      </div>
    );
  }

  if (!user) return <Login />;

  return (
    <RouteProvider>
      <Routes>
        <Route path="/planner" element={<MainApp activeTab={activeTab} setActiveTab={setActiveTab} />} />
        <Route path="/hospitals" element={<Layout activeTab="hospitals" setActiveTab={setActiveTab} sidebar={null}><POIListPage type="hospital" title="Nearby Hospitals" /></Layout>} />
        <Route path="/hospitals/:id" element={<Layout activeTab="hospitals" setActiveTab={setActiveTab} sidebar={null}><POIDetailPage /></Layout>} />
        <Route path="/restaurants" element={<Layout activeTab="restaurants" setActiveTab={setActiveTab} sidebar={null}><POIListPage type="restaurant" title="Recommended Restaurants" /></Layout>} />
        <Route path="/restaurants/:id" element={<Layout activeTab="restaurants" setActiveTab={setActiveTab} sidebar={null}><POIDetailPage /></Layout>} />
        <Route path="/places" element={<Layout activeTab="places" setActiveTab={setActiveTab} sidebar={null}><POIListPage type="place" title="Cultural Discovery" /></Layout>} />
        <Route path="/places/:id" element={<Layout activeTab="places" setActiveTab={setActiveTab} sidebar={null}><POIDetailPage /></Layout>} />
        <Route path="/" element={<Navigate to="/planner" />} />
        <Route path="*" element={<Navigate to="/planner" />} />
      </Routes>
    </RouteProvider>
  );
}

// Global Error Boundary to prevent blank white screens
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class GlobalErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    (this as any).state = {
      hasError: false,
      error: null
    };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("CRITICAL UI ERROR:", error, errorInfo);
  }

  render() {
    const currentState = (this as any).state;
    if (currentState.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans">
          <div className="max-w-xl w-full bg-slate-900 border border-red-500/30 rounded-3xl p-8 shadow-2xl">
            <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center mb-6">
              <AlertTriangle className="text-red-500 w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-4">The application crashed</h1>
            <p className="text-slate-400 mb-6 text-sm leading-relaxed">
              This usually happens because of a missing API key or a network error on your local machine.
            </p>
            <div className="bg-black/40 rounded-xl p-4 mb-6 border border-slate-800">
               <code className="text-red-400 text-xs break-all line-clamp-3">
                 {currentState.error?.message || "Unknown error"}
               </code>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-xl transition-all"
            >
              Reload Page
            </button>
            <p className="text-slate-500 text-[10px] mt-6 text-center italic">
              Check Tip: Press F12 in your browser to see the "Console" for secret error details.
            </p>
          </div>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

export default function App() {
  return (
    <GlobalErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </GlobalErrorBoundary>
  );
}
