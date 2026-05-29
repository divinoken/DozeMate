import { supabase } from './supabaseClient';

export const medicineService = {
  async getAll() {
    const { data, error } = await supabase.from('medicines').select('*');
    return { data, error };
  },
  async add(medicine) {
    const { data, error } = await supabase.from('medicines').insert([medicine]);
    return { data, error };
  },
  async update(id, updates) {
    const { data, error } = await supabase.from('medicines').update(updates).eq('id', id);
    return { data, error };
  },
  async delete(id) {
    const { error } = await supabase.from('medicines').delete().eq('id', id);
    return { error };
  }
};
