import { supabase } from './supabaseClient';

export const reminderService = {
  async getAll() {
    const { data, error } = await supabase.from('reminders').select('*');
    return { data, error };
  },
  async add(reminder) {
    const { data, error } = await supabase.from('reminders').insert([reminder]);
    return { data, error };
  }
};
