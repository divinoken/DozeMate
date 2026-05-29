import { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuthContext } from '../context/AuthContext';

export const useNotifications = () => {
  const { user } = useAuthContext();
  const [pendingReminders, setPendingReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReminders = async () => {
      if (!user) return;
      try {
        const { data: remindersData } = await supabase
          .from('reminders')
          .select('*, medicines!inner(name, user_id, is_active)')
          .eq('medicines.user_id', user.id)
          .eq('medicines.is_active', true)
          .eq('is_active', true);
        
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const { data: logsData } = await supabase
          .from('dose_logs')
          .select('reminder_id')
          .eq('status', 'taken')
          .gte('taken_at', todayStart.toISOString());
          
        const takenIds = (logsData || []).map(l => l.reminder_id);
        const pending = (remindersData || []).filter(r => !takenIds.includes(r.id));
        
        const now = new Date();
        const currentMins = now.getHours() * 60 + now.getMinutes();
        
        const pastDue = pending.filter(r => {
           if(!r.reminder_time) return false;
           const [h, m] = r.reminder_time.split(':').map(Number);
           return currentMins >= (h * 60 + m);
        });
        
        setPendingReminders(pastDue);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchReminders();
    const interval = setInterval(fetchReminders, 60000);
    return () => clearInterval(interval);
  }, [user]);

  return { pendingReminders, loading };
};
