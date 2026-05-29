import React from 'react';
import { LayoutDashboard, Pill, History, Settings, Bell } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';

const MobileNav = () => {
  const { pendingReminders } = useNotifications();
  const links = [
    { name: 'Home', icon: LayoutDashboard, path: '/' },
    { name: 'Meds', icon: Pill, path: '/medicines' },
    { name: 'Notifications', icon: Bell, path: '/notifications' },
    { name: 'History', icon: History, path: '/history' },
    { name: 'Settings', icon: Settings, path: '/settings' },
  ];

  return (
    <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-[400px] z-50 animate-in slide-in-from-bottom-8 fade-in duration-500">
      <nav className="
        flex items-center justify-around px-2 py-2
        bg-slate-600/10 dark:bg-white/10
        backdrop-blur-2xl backdrop-saturate-200
        border border-slate-500/20 dark:border-white/15
        shadow-[0_8px_32px_rgba(0,0,0,0.1),inset_0_1px_0_rgba(255,255,255,0.5)]
        dark:shadow-[0_8px_32px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.18)]
        rounded-[2rem]
      ">
        {links.map((link) => (
          <NavLink
            key={link.name}
            to={link.path}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center w-14 h-14 rounded-[1.25rem] gap-0.5 transition-all duration-300 ${isActive
                ? 'bg-slate-700/12 dark:bg-white/15 text-slate-900 dark:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                : 'text-slate-600 dark:text-white/45 hover:text-slate-800 dark:hover:text-white/70 hover:bg-slate-500/8 dark:hover:bg-white/8 hover:-translate-y-0.5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <link.icon
                    size={22}
                    strokeWidth={isActive ? 2.5 : 1.8}
                    className={`transition-transform duration-300 ${isActive ? 'scale-110' : ''}`}
                  />
                  {link.name === 'Notifications' && pendingReminders?.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white/80 dark:border-background animate-pulse" />
                  )}
                </div>
                <span className={`text-[9px] font-semibold tracking-wide transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-70'
                  }`}>
                  {link.name}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default MobileNav;