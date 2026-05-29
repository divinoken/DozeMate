import React from 'react';
import { LayoutDashboard, Pill, Calendar, History, Settings, LogOut, Sun, Moon } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../context/AuthContext';
import { useTheme } from '../providers/ThemeProvider';

const Sidebar = () => {
  const { signOut } = useAuthContext();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const links = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { name: 'My Medicines', icon: Pill, path: '/medicines' },
    { name: 'History', icon: History, path: '/history' },
    { name: 'Settings', icon: Settings, path: '/settings' },
  ];

  return (
    <aside className="w-64 border-r border-border bg-card/80 backdrop-blur-xl h-[calc(100vh-80px)] flex flex-col p-4 z-40">
      <div className="space-y-1.5 flex-1">
        {links.map((link) => (
          <NavLink
            key={link.name}
            to={link.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden ${isActive
                ? 'bg-primary/10 text-primary font-bold shadow-sm border border-primary/20'
                : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground font-medium border border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-md animate-in slide-in-from-left-2 duration-300"></div>
                )}
                <link.icon size={20} className={`transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                <span>{link.name}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>

      <div className="pt-4 border-t border-border mt-4 space-y-2">
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-muted-foreground hover:bg-accent/50 hover:text-foreground transition-all duration-200 group font-medium focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {theme === 'dark' ? (
              <Sun size={20} className="group-hover:rotate-45 transition-transform" />
          ) : (
              <Moon size={20} className="group-hover:-rotate-12 transition-transform" />
          )}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-200 group font-medium focus:outline-none focus:ring-2 focus:ring-destructive/50"
        >
          <LogOut size={20} className="group-hover:translate-x-1 transition-transform" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;