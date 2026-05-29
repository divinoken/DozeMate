import React, { useState, useRef, useEffect } from 'react';
import { Pill, Clock, MoreVertical, Edit2, Trash2, Calendar } from 'lucide-react';

const MedicineCard = ({ medicine, onUpdate, onDelete }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="glass rounded-3xl p-6 border border-border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-bl-full -z-10 opacity-50 group-hover:scale-110 transition-transform duration-500" />
      
      <div className="flex justify-between items-start mb-5">
        <div className="w-14 h-14 bg-primary/20 rounded-2xl flex items-center justify-center text-primary shadow-inner">
          <Pill size={28} />
        </div>
        
        <div className="relative" ref={menuRef}>
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-accent transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <MoreVertical size={20} />
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 glass rounded-2xl shadow-2xl border border-border z-50 py-2 animate-in fade-in zoom-in duration-150 origin-top-right">
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  if (onUpdate) onUpdate(medicine);
                }}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-accent transition-colors"
              >
                <Edit2 size={16} className="text-primary" />
                <span>Edit Medicine</span>
              </button>
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  if (onDelete) onDelete(medicine.id);
                }}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
              >
                <Trash2 size={16} />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>
      
      <h3 className="font-bold text-xl text-foreground mb-1.5 line-clamp-1">{medicine?.name || 'Aspirin'}</h3>
      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-6 font-medium">
        <span className="bg-accent px-2 py-0.5 rounded-md text-accent-foreground">{medicine?.dosage || '500mg'}</span>
        <span>•</span>
        <span className="line-clamp-1">{medicine?.frequency || 'Twice daily'}</span>
      </div>
      
      {medicine?.reminder_time && (
          <div className="flex items-center gap-2 text-primary bg-primary/10 px-4 py-2.5 rounded-xl text-sm font-semibold border border-primary/20">
            <Clock size={16} />
            <span>Next dose at {medicine.reminder_time}</span>
          </div>
      )}
    </div>
  );
};

export default MedicineCard;
