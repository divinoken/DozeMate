import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { useAuthContext } from '../context/AuthContext';
import { Loader2, AlertCircle, Pill, Calendar, Clock, FileText, Activity, Plus, Save, Coffee } from 'lucide-react';
import { buildReminderRows } from '../utils/scheduler';

const AddMedicineForm = ({ onSuccess, onClose, initialData }) => {
    const { user } = useAuthContext();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        name: '',
        dosage: '',
        frequency: '',
        meal_timing: 'any',
        instructions: '',
        start_date: '',
        end_date: '',
        reminder_time: '',
    });

    useEffect(() => {
        if (initialData) {
            setForm({
                name: initialData.name || '',
                dosage: initialData.dosage || '',
                frequency: initialData.frequency || '',
                meal_timing: initialData.meal_timing || 'any',
                instructions: initialData.instructions || '',
                start_date: initialData.start_date || '',
                end_date: initialData.end_date || '',
                reminder_time: initialData.reminders?.[0]?.reminder_time?.slice(0, 5) || '',
            });
        }
    }, [initialData]);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const medData = {
            user_id: user.id,
            name: form.name,
            dosage: form.dosage,
            frequency: form.frequency,
            meal_timing: form.meal_timing,
            instructions: form.instructions,
            start_date: form.start_date || null,
            end_date: form.end_date || null,
        };

        let medicineId = initialData?.id;

        if (medicineId) {
            // Update
            const { error: updateError } = await supabase
                .from('medicines')
                .update(medData)
                .eq('id', medicineId);

            if (updateError) {
                setError(updateError.message);
                setLoading(false);
                return;
            }

            // Delete old reminders
            await supabase.from('reminders').delete().eq('medicine_id', medicineId);
        } else {
            // Insert
            const { data: newMed, error: insertError } = await supabase
                .from('medicines')
                .insert(medData)
                .select()
                .single();

            if (insertError) {
                setError(insertError.message);
                setLoading(false);
                return;
            }
            medicineId = newMed.id;
        }

        // Handle Reminders
        if (form.reminder_time && form.frequency) {
            const rowsToInsert = buildReminderRows(
                medicineId,
                form.frequency,
                form.reminder_time
            );

            if (rowsToInsert.length > 0) {
                const { error: reminderError } = await supabase
                    .from('reminders')
                    .insert(rowsToInsert);
                
                if (reminderError) {
                    console.error("Error inserting reminders:", reminderError);
                }
            }
        }

        if (onSuccess) {
            onSuccess();
        } else {
            navigate('/medicines');
        }
    };

    const inputClasses = "w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground text-sm";
    const labelClasses = "text-xs font-semibold text-muted-foreground ml-1 mb-1 block uppercase tracking-wider";
    const iconClasses = "absolute left-3.5 top-[38px] text-muted-foreground w-4 h-4";

    return (
        <form onSubmit={handleSubmit} className='space-y-4'>
            {error && (
                <div className='flex items-start gap-3 bg-destructive/10 text-destructive p-3 rounded-xl border border-destructive/20 animate-in fade-in slide-in-from-top-2'>
                    <AlertCircle className='w-4 h-4 shrink-0 mt-0.5' />
                    <span className='text-xs font-medium'>{error}</span>
                </div>
            )}

            <div className='relative'>
                <label className={labelClasses}>Medicine Name</label>
                <Pill className={iconClasses} />
                <input
                    type='text'
                    name='name'
                    placeholder='e.g., Amoxicillin'
                    className={inputClasses}
                    value={form.name}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className='grid grid-cols-2 gap-4'>
                <div className='relative'>
                    <label className={labelClasses}>Dosage</label>
                    <Activity className={iconClasses} />
                    <input
                        type='text'
                        name='dosage'
                        placeholder='e.g., 500mg'
                        className={inputClasses}
                        value={form.dosage}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className='relative'>
                    <label className={labelClasses}>Frequency</label>
                    <Activity className={iconClasses} />
                    <select
                        name='frequency'
                        className={inputClasses}
                        value={form.frequency}
                        onChange={handleChange}
                        required
                    >
                        <option value="" disabled>Select Frequency</option>
                        <option value="QD">Once daily (QD)</option>
                        <option value="BID">Twice daily (BID)</option>
                        <option value="TID">Three times daily (TID)</option>
                        <option value="QID">Four times daily (QID)</option>
                        <option value="PRN">As needed (PRN)</option>
                        <option value="Q7D">Once weekly (Q7D)</option>
                    </select>
                </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
                <div className='relative'>
                    <label className={labelClasses}>Meal Timing</label>
                    <Coffee className={iconClasses} />
                    <select
                        name='meal_timing'
                        className={inputClasses}
                        value={form.meal_timing}
                        onChange={handleChange}
                    >
                        <option value="any">Any time</option>
                        <option value="with_food">With Food</option>
                        <option value="empty_stomach">Empty Stomach</option>
                    </select>
                </div>
                <div className='relative'>
                    <label className={labelClasses}>First Dose Time</label>
                    <Clock className={iconClasses} />
                    <input
                        type='time'
                        name='reminder_time'
                        className={inputClasses}
                        value={form.reminder_time}
                        onChange={handleChange}
                        required
                    />
                </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
                <div className='relative'>
                    <label className={labelClasses}>Start Date</label>
                    <Calendar className={iconClasses} />
                    <input
                        type='date'
                        name='start_date'
                        className={inputClasses}
                        value={form.start_date}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className='relative'>
                    <label className={labelClasses}>End Date</label>
                    <Calendar className={iconClasses} />
                    <input
                        type='date'
                        name='end_date'
                        className={inputClasses}
                        value={form.end_date}
                        onChange={handleChange}
                    />
                </div>
            </div>

            <div className='relative'>
                <label className={labelClasses}>Instructions (Optional)</label>
                <FileText className={iconClasses} />
                <textarea
                    name='instructions'
                    placeholder='e.g., Take after meals'
                    className={`${inputClasses} h-20 resize-none pt-2.5`}
                    value={form.instructions}
                    onChange={handleChange}
                />
            </div>

            <div className='flex gap-3 pt-2'>
                {onClose && (
                    <button
                        type='button'
                        onClick={onClose}
                        className='flex-1 px-4 py-3 rounded-xl border border-border text-muted-foreground font-bold text-sm hover:bg-accent hover:text-foreground transition-all'
                    >
                        Cancel
                    </button>
                )}
                <button
                    type='submit'
                    disabled={loading}
                    className={`${onClose ? 'flex-[2]' : 'w-full'} btn-primary flex items-center justify-center gap-2 text-sm font-bold py-3`}
                >
                    {loading ? (
                        <>
                            <Loader2 className='w-4 h-4 animate-spin' />
                            <span>Saving...</span>
                        </>
                    ) : (
                        <>
                            {initialData ? <Save className='w-4 h-4' /> : <Plus className='w-4 h-4' />}
                            <span>{initialData ? 'Update Medicine' : 'Add Medicine'}</span>
                        </>
                    )}
                </button>
            </div>
        </form>
    );
};

export default AddMedicineForm;