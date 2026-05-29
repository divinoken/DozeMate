import React, { useEffect, useState } from 'react';
import MedicineCard from '../components/MedicineCard';
import ReminderItem from '../components/ReminderItem';
import { Bell, Activity, Pill, Inbox, X } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { useAuthContext } from '../context/AuthContext';
import AddMedicineForm from '../components/AddMedicineForm';
import { useAlarms } from '../hooks/useAlarms';

const Dashboard = () => {
  const { user, profile } = useAuthContext();
  const [medicines, setMedicines] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [doseLogs, setDoseLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);

  const fetchData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      // Fetch medicines
      const { data: medicinesData } = await supabase
        .from('medicines')
        .select('*, reminders(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Fetch all reminders for active medicines
      const { data: remindersData } = await supabase
        .from('reminders')
        .select('*, medicines!inner(name, user_id, is_active)')
        .eq('medicines.user_id', user.id)
        .eq('medicines.is_active', true)
        .eq('is_active', true)
        .order('reminder_time', { ascending: true });

      // Fetch dose logs for today
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const { data: logsData } = await supabase
        .from('dose_logs')
        .select('*, medicines!inner(user_id)')
        .eq('medicines.user_id', user.id)
        .eq('status', 'taken')
        .gte('taken_at', todayStart.toISOString());

      setMedicines(medicinesData || []);
      setReminders(remindersData || []);

      // We will attach dose_logs to state, or just process them inline.
      // Let's add a state for it.
      setDoseLogs(logsData || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error.message);
      alert('Error fetching dashboard data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this medicine?')) return;
    try {
      const { error } = await supabase.from('medicines').delete().eq('id', id);
      if (error) throw error;
      fetchData();
    } catch (error) {
      console.error('Error deleting medicine:', error.message);
    }
  };

  const handleEdit = (medicine) => {
    setEditingMedicine(medicine);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingMedicine(null);
  };

  const userName = profile?.full_name || [user?.user_metadata?.first_name, user?.user_metadata?.last_name].filter(Boolean).join(' ') || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
  // Check which reminders are taken
  const todayDateStr = new Date().toLocaleDateString('sv-SE');

  const remindersWithStatus = reminders.map(r => {
    const isTaken = doseLogs.some(log => log.reminder_id === r.id);
    return { ...r, isTaken };
  });

  const pendingReminders = remindersWithStatus.filter(r => !r.isTaken);

  // Initialize alarms
  useAlarms(pendingReminders);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <header className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-6 sm:p-8 rounded-[2rem] border border-primary/10 relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Good to see you, <span className="text-primary">{userName}</span>! 👋
          </h1>
          <p className="text-muted-foreground flex items-center gap-2 text-sm sm:text-base">
            <Bell size={18} className="text-primary animate-pulse" />
            <span>You have <strong className="text-foreground">{pendingReminders.length}</strong> pending reminder(s) today.</span>
          </p>
        </div>
      </header>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={handleCloseModal}></div>
          <div className="glass w-full max-w-xl max-h-[95vh] overflow-y-auto relative z-10 rounded-3xl p-6 sm:p-7 animate-in fade-in zoom-in duration-200 shadow-2xl ring-1 ring-black/5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-foreground">
                {editingMedicine ? 'Edit Medicine' : 'Add New Medicine'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-accent rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <AddMedicineForm
              initialData={editingMedicine}
              onSuccess={() => {
                handleCloseModal();
                fetchData();
              }}
              onClose={handleCloseModal}
            />
          </div>
        </div>
      )}

      {/* Quick Stats */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="glass p-6 rounded-3xl flex items-center gap-4 border border-border/80 shadow-sm hover:shadow-md hover:scale-[1.01] hover:-translate-y-0.5 transition-all duration-300">
            <div className="p-4 bg-primary/10 text-primary rounded-2xl shadow-inner border border-primary/5">
              <Pill size={28} className="drop-shadow-[0_2px_8px_rgba(59,130,246,0.2)]" />
            </div>
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Active Medicines</p>
              <p className="text-3xl font-black text-foreground mt-0.5">{medicines.length}</p>
            </div>
          </div>
          <div className="glass p-6 rounded-3xl flex items-center gap-4 border border-border/80 shadow-sm hover:shadow-md hover:scale-[1.01] hover:-translate-y-0.5 transition-all duration-300">
            <div className="p-4 bg-accent text-accent-foreground rounded-2xl border border-border shadow-inner">
              <Activity size={28} className="drop-shadow-[0_2px_8px_rgba(var(--accent),0.2)]" />
            </div>
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pending Reminders</p>
              <p className="text-3xl font-black text-foreground mt-0.5">{pendingReminders.length}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Activity className="text-primary" size={24} />
              Recent Medications
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="glass p-6 rounded-3xl animate-pulse h-48" />
              ))}
            </div>
          ) : medicines.length === 0 ? (
            <div className="glass p-12 rounded-3xl flex flex-col items-center justify-center text-center border-dashed border-2 border-border">
              <div className="bg-background p-4 rounded-full mb-4 border border-border">
                <Inbox size={32} className="text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No medicines yet</h3>
              <p className="text-muted-foreground">Start tracking your medication schedule.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {medicines.slice(0, 4).map((medicine) => (
                <MedicineCard
                  key={medicine.id}
                  medicine={medicine}
                  onUpdate={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Bell className="text-primary" size={24} />
              Today's Reminders
            </h2>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="glass p-4 rounded-2xl animate-pulse h-20" />
              ))}
            </div>
          ) : reminders.length === 0 ? (
            <div className="glass p-8 rounded-3xl text-center border-dashed border-2 border-border">
              <Inbox size={24} className="text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">All caught up!</p>
              <p className="text-xs text-muted-foreground mt-1">No reminders found.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {remindersWithStatus.map((reminder) => (
                <ReminderItem key={reminder.id} reminder={reminder} isTaken={reminder.isTaken} onUpdate={fetchData} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default Dashboard;