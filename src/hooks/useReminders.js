import { useState, useEffect } from 'react';
import { reminderService } from '../services/reminderService';

export const useReminders = () => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReminders = async () => {
      const { data, error } = await reminderService.getAll();
      if (!error) setReminders(data);
      setLoading(false);
    };
    fetchReminders();
  }, []);

  return { reminders, loading };
};
