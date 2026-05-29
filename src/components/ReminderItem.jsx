import React, { useState } from 'react';
import { Bell, Clock, Check, CheckCircle2, Circle } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

const ReminderItem = ({ reminder, isTaken, onUpdate }) => {
    const [loading, setLoading] = useState(false);

    const handleToggle = async () => {
        try {
            setLoading(true);
            const today = new Date().toISOString().split('T')[0];
            const startOfDay = new Date(`${today}T00:00:00Z`).toISOString();
            
            if (isTaken) {
                // Delete today's log to 'untake'
                const { error } = await supabase
                    .from('dose_logs')
                    .delete()
                    .eq('reminder_id', reminder.id)
                    .gte('taken_at', startOfDay);
                
                if (error) throw error;
            } else {
                // Insert new log
                const { error } = await supabase
                    .from('dose_logs')
                    .insert({
                        medicine_id: reminder.medicine_id,
                        reminder_id: reminder.id,
                        scheduled_for: new Date().toISOString(), // roughly now, or compute from reminder_time
                        taken_at: new Date().toISOString(),
                        status: 'taken'
                    });
                
                if (error) throw error;
            }
            
            if (onUpdate) onUpdate();
        } catch (error) {
            console.error('Error updating dose log:', error.message);
            alert('Error updating dose log: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div 
            onClick={handleToggle}
            className={`group flex items-center justify-between p-4 mb-2 glass border transition-all cursor-pointer rounded-2xl ${
                isTaken ? 'bg-accent/50 border-transparent opacity-60' : 'border-border hover:shadow-md hover:border-primary'
            }`}
        >
            <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shadow-inner ${
                    isTaken ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white'
                }`}>
                    <Bell size={20} />
                </div>
                <div>
                    <p className={`font-bold transition-all ${isTaken ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                        {reminder?.medicines?.name || 'Medicine'}
                    </p>
                    <p className='text-xs font-medium text-muted-foreground flex items-center gap-1.5 mt-0.5'>
                        <Clock size={12} />
                        {reminder?.reminder_time || 'No time set'}
                    </p>
                </div>
            </div>
            <button 
                disabled={loading}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all focus:outline-none focus:ring-2 focus:ring-ring ${
                    isTaken ? 'text-primary' : 'text-muted-foreground/30 hover:text-primary hover:bg-primary/5'
                }`}
            >
                {isTaken ? <CheckCircle2 size={24} /> : <Circle size={24} />}
            </button>
        </div>
    );
};

export default ReminderItem;