import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuthContext } from '../context/AuthContext';
import { Plus, Search, Pill, X, Inbox } from 'lucide-react';
import MedicineCard from '../components/MedicineCard';
import AddMedicineForm from '../components/AddMedicineForm';

const MedicineList = () => {
    const { user } = useAuthContext();
    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMedicine, setEditingMedicine] = useState(null);

    const fetchMedicines = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('medicines')
                .select('*, reminders(*)')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setMedicines(data || []);
        } catch (error) {
            console.error('Error fetching medicines:', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this medicine?')) return;
        try {
            const { error } = await supabase.from('medicines').delete().eq('id', id);
            if (error) throw error;
            setMedicines(medicines.filter((m) => m.id !== id));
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

    useEffect(() => {
        if (user) fetchMedicines();
    }, [user]);

    const filteredMedicines = medicines.filter(med =>
        med.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className='max-w-7xl mx-auto'>
            {/* Header */}
            <header className='flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8'>
                <div>
                    <h1 className='text-3xl font-bold text-foreground'>My Medicines</h1>
                    <p className='text-muted-foreground mt-1'>Manage your active medications</p>
                </div>
                <button 
                    onClick={() => setIsModalOpen(true)}
                    className='btn-primary flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/40 w-full sm:w-auto'
                >
                    <Plus size={20} />
                    <span className="font-semibold">Add Medicine</span>
                </button>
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
                                fetchMedicines();
                            }} 
                            onClose={handleCloseModal}
                        />
                    </div>
                </div>
            )}

            {/* Filters/Search */}
            <section className='glass p-4 rounded-2xl flex flex-col md:flex-row gap-4 mb-8'>
                <div className='flex-1 relative group'>
                    <Search className='absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors' size={18} />
                    <input
                        placeholder="Search medicines..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 rounded-2xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground"
                    />
                </div>
            </section>

            {/* List */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="glass h-48 rounded-3xl animate-pulse" />
                    ))}
                </div>
            ) : medicines.length === 0 ? (
                <div className='glass max-w-2xl mx-auto rounded-3xl p-12 text-center border-dashed border-2 border-border flex flex-col items-center mt-12'>
                    <div className="bg-primary/10 p-6 rounded-full mb-6">
                        <Inbox size={48} className="text-primary" />
                    </div>
                    <h2 className='text-2xl font-bold text-foreground mb-2'>No medicines added yet</h2>
                    <p className='text-muted-foreground mb-8 max-w-md'>Keep track of your prescriptions, dosages, and schedules by adding your first medicine.</p>
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className='btn-primary px-8 flex items-center gap-2'
                    >
                        <Plus size={20} />
                        <span>Add First Medicine</span>
                    </button>
                </div>
            ) : filteredMedicines.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                    <Search size={32} className="mx-auto mb-3 opacity-50" />
                    <p>No medicines match your search "{searchTerm}".</p>
                </div>
            ) : (
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
                    {filteredMedicines.map((medicine) => (
                        <MedicineCard 
                            key={medicine.id} 
                            medicine={medicine} 
                            onUpdate={handleEdit}
                            onDelete={handleDelete}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default MedicineList;