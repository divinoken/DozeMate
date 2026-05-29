import React, { useState, useEffect, useRef } from 'react';
import { Pill, Bell, User, Clock, CheckCircle2, Sun, Moon } from 'lucide-react';
import { useAuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';
import { useTheme } from '../providers/ThemeProvider';

const Navbar = () => {
  const { user, profile } = useAuthContext();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const { pendingReminders } = useNotifications();
  const { theme, setTheme } = useTheme();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reminders fetched by useNotifications

  return (
    <nav className="h-16 sm:h-20 border-b border-white/5 bg-background/60 backdrop-blur-2xl px-4 sm:px-8 flex items-center justify-between sticky top-0 z-50 shadow-sm">
      {/* Brand / Logo */}
      <div className="flex items-center gap-2 sm:gap-3 group cursor-pointer" onClick={() => navigate('/')}>
        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-tr from-primary to-primary/60 rounded-xl sm:rounded-2xl flex items-center justify-center text-white shadow-lg shadow-primary/30 group-hover:scale-105 group-hover:rotate-3 transition-all duration-300">
          <Pill size={22} className="sm:w-[26px] sm:h-[26px]" strokeWidth={2.5} />
        </div>
        <span className="font-extrabold text-xl sm:text-2xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
          DoseMate
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-5">
        {/* Notification Bell */}
        <div className="relative hidden md:block" ref={dropdownRef}>
          <button 
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative p-2.5 text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <Bell size={22} />
            {pendingReminders.length > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-destructive rounded-full border-2 border-background animate-pulse"></span>
            )}
          </button>

          {/* Dropdown */}
          {showDropdown && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-card/95 backdrop-blur-xl border border-border rounded-2xl shadow-xl overflow-hidden z-50 animate-in slide-in-from-top-2 fade-in">
              <div className="p-4 border-b border-border bg-muted/30">
                <h3 className="font-bold text-foreground">Notifications</h3>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {pendingReminders.length === 0 ? (
                  <div className="p-6 text-center text-muted-foreground">
                    <CheckCircle2 size={32} className="mx-auto mb-2 opacity-20" />
                    <p className="text-sm">You are all caught up!</p>
                  </div>
                ) : (
                  pendingReminders.map(reminder => (
                    <div key={reminder.id} className="p-4 border-b border-border/50 hover:bg-accent/50 transition-colors cursor-pointer" onClick={() => { setShowDropdown(false); navigate('/'); }}>
                      <p className="font-bold text-foreground text-sm">{reminder.medicines?.name}</p>
                      <p className="text-xs text-destructive flex items-center gap-1 mt-1 font-medium">
                        <Clock size={12} /> Overdue since {reminder.reminder_time}
                      </p>
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 bg-muted/20 text-center border-t border-border/50">
                <button onClick={() => { setShowDropdown(false); navigate('/'); }} className="text-xs font-semibold text-primary hover:underline">View Dashboard to take medicines</button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Theme Toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2.5 text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/50 md:hidden"
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
        </button>

        <div className="h-10 w-[1px] bg-border/50 mx-1 hidden md:block"></div>

        {/* User Profile */}
        <button className="flex items-center gap-2 sm:gap-3 hover:bg-accent/40 p-1.5 sm:p-2 sm:pr-4 rounded-full transition-all duration-200 border border-transparent hover:border-border/50 group">
          {user?.user_metadata?.avatar_url ? (
            <img src={user.user_metadata.avatar_url} alt="Profile" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover shadow-inner group-hover:shadow-md border border-border/50 transition-all" />
          ) : (
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-white shadow-inner group-hover:shadow-md transition-all">
              <User size={18} className="sm:w-5 sm:h-5" />
            </div>
          )}
          <div className="text-left flex flex-col justify-center hidden md:flex">
            <p className="text-xs sm:text-sm font-bold text-foreground leading-tight max-w-[80px] sm:max-w-[150px] truncate">
              {profile?.full_name || [user?.user_metadata?.first_name, user?.user_metadata?.last_name].filter(Boolean).join(' ') || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
            </p>
            <p className="text-[10px] sm:text-xs font-medium text-muted-foreground">Patient</p>
          </div>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;