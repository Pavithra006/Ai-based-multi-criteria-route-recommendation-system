import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Map as MapIcon, 
  Route as RouteIcon, 
  ShieldCheck, 
  Stethoscope, 
  Wallet, 
  LogOut,
  Menu,
  X,
  Compass,
  Navigation
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useLocation, useNavigate } from 'react-router-dom';

interface SidebarItemProps {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick: () => void;
  key?: React.Key;
}

function SidebarItem({ icon: Icon, label, active, onClick }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 w-full p-4 transition-all duration-200 group",
        active 
          ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 font-medium border-r-4 border-emerald-500" 
          : "text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"
      )}
    >
      <Icon className={cn("w-5 h-5", active ? "text-emerald-500" : "group-hover:scale-110 transition-transform")} />
      <span className="text-sm uppercase tracking-wider">{label}</span>
    </button>
  );
}

export function Layout({ children, sidebar, activeTab, setActiveTab }: { 
  children: React.ReactNode, 
  sidebar?: React.ReactNode,
  activeTab: string, 
  setActiveTab: (tab: string) => void 
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return <>{children}</>;

  const menuItems = [
    { id: 'dashboard', label: 'Planner', icon: Compass, path: '/planner' },
    { id: 'directions', label: 'Directions', icon: Navigation, path: '/planner?tab=directions' },
    { id: 'hospitals', label: 'Hospitals', icon: Stethoscope, path: '/hospitals' },
    { id: 'restaurants', label: 'Restaurants', icon: RouteIcon, path: '/restaurants' },
    { id: 'places', label: 'Visiting Places', icon: MapIcon, path: '/places' },
    { id: 'budget', label: 'Insights', icon: Wallet, path: '/planner?tab=budget' },
  ];

  const currentActiveId = menuItems.find(item => {
    if (item.path.includes('?')) {
      const base = item.path.split('?')[0];
      return location.pathname === base && location.search === '?' + item.path.split('?')[1];
    }
    return location.pathname === item.path;
  })?.id || activeTab;

  return (
    <div className="flex h-screen bg-[#f4f7f9] text-slate-900 overflow-hidden font-sans">
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top Bar */}
        <nav className="h-[70px] bg-[#000d1a] text-white flex items-center justify-between px-6 shrink-0 z-30 shadow-md">
          <div className="flex items-center gap-6">
            <span 
              onClick={() => navigate('/')}
              className="font-bold text-xl tracking-tight cursor-pointer"
            >SmartRoute <span className="text-blue-400">AI</span></span>
            <div className="hidden md:flex items-center bg-slate-800 rounded-lg px-3 py-1 ml-6 border border-slate-700">
              <span className="text-[10px] text-slate-400 mr-2 font-bold uppercase tracking-widest">SYSTEM:</span>
              <span className="text-[10px] font-semibold text-emerald-400 uppercase">Active Monitoring</span>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <div className="hidden lg:flex items-center gap-6 text-[13px] font-medium">
              {menuItems.map(item => (
                <button 
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.path.startsWith('/planner?')) {
                      navigate('/planner');
                    } else {
                      navigate(item.path);
                    }
                  }}
                  className={cn(
                    "transition-all border-b-2 py-5 h-[70px] flex items-center",
                    currentActiveId === item.id 
                      ? "text-blue-400 border-blue-400" 
                      : "text-slate-300 border-transparent hover:text-white"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            
            <div className="flex items-center gap-3 border-l border-slate-700 pl-6 ml-2">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center font-bold text-xs ring-2 ring-blue-500/20">
                {user.displayName?.charAt(0) || 'U'}
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-[11px] leading-tight text-slate-100">{user.displayName}</span>
                <button onClick={logout} className="text-[9px] text-slate-400 hover:text-red-400 transition-colors text-left uppercase font-black tracking-tighter">Log Out Session</button>
              </div>
            </div>
          </div>
        </nav>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className="w-[350px] bg-white border-r border-slate-200 flex flex-col overflow-y-auto shrink-0 z-20 shadow-xl relative">
            <div className="p-6 flex-1 flex flex-col min-h-0">
               {sidebar}
            </div>
          </aside>

          {/* Main Map Content */}
          <main className="flex-1 relative overflow-hidden bg-slate-100 h-full w-full">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
