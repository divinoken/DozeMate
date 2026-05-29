import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuthContext } from '../context/AuthContext';
import { CheckCircle, XCircle, SkipForward, History as HistoryIcon, Clock } from 'lucide-react';

const statusIcon = {
    taken: <CheckCircle className='text-emerald-500' size={24} />,
    missed: <XCircle className='text-destructive' size={24} />,
    skipped: <SkipForward className='text-amber-500' size={24} />,
};

const statusStyle = {
    taken: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    missed: 'bg-destructive/10 text-destructive border-destructive/20',
    skipped: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
};

const statusIconColor = {
    taken: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    missed: 'text-destructive bg-destructive/10 border-destructive/20',
    skipped: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
};

const History = () => {
    const { user } = useAuthContext();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            const { data } = await supabase
                .from('dose_logs')
                .select('*, medicines!inner(name, dosage, user_id)')
                .eq('medicines.user_id', user.id)
                .order('taken_at', { ascending: false });

            setLogs(data || []);
            setLoading(false);
        };

        if (user) fetchLogs();
    }, [user]);

    return (
        <div className='space-y-8 animate-in fade-in duration-500'>
            <header className='flex flex-col sm:flex-row sm:items-end justify-between gap-4'>
                <div>
                    <h1 className='text-3xl sm:text-4xl font-bold tracking-tight text-foreground flex items-center gap-3'>
                        <HistoryIcon className="text-primary" size={32} />
                        Log History
                    </h1>
                    <p className='text-muted-foreground mt-2 text-sm'>
                        Review your past medication records and adherence.
                    </p>
                </div>
            </header>

            {loading ? (
                <div className='space-y-4'>
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className='glass h-24 rounded-2xl animate-pulse' />
                    ))}
                </div>
            ) : logs.length === 0 ? (
                <div className='glass max-w-2xl mx-auto rounded-3xl p-12 text-center border-dashed border-2 border-border flex flex-col items-center mt-12'>
                    <div className="bg-primary/10 p-6 rounded-full mb-6">
                        <Clock size={48} className="text-primary" />
                    </div>
                    <h2 className='text-2xl font-bold text-foreground mb-2'>No history found</h2>
                    <p className='text-muted-foreground max-w-md'>Your medication intake logs will appear here once you start tracking your reminders.</p>
                </div>
            ) : (
                <div className='space-y-3 max-w-4xl'>
                    {logs.map((log) => (
                        <div
                            key={log.id}
                            className='flex flex-col sm:flex-row sm:items-center justify-between glass p-4 sm:p-5 rounded-2xl transition-all hover:shadow-md border border-border/50 bg-card/40 hover:bg-card/60'
                        >
                            <div className='flex items-center gap-4 sm:gap-5'>
                                <div className={`p-2.5 sm:p-3 rounded-2xl shadow-sm border ${statusIconColor[log.status]}`}>
                                    {statusIcon[log.status]}
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <p className='text-lg font-bold text-foreground leading-none'>
                                        {log.medicines?.name || 'Unknown Medicine'}
                                    </p>
                                    <div className='text-sm font-medium text-muted-foreground flex items-center flex-wrap gap-2 mt-0.5'>
                                        <span className="bg-accent/80 text-foreground px-2 py-0.5 rounded-md text-xs font-semibold shadow-sm border border-border/50">
                                            {log.medicines?.dosage || 'No dosage'}
                                        </span>
                                        <span className="opacity-40">•</span>
                                        <div className="flex items-center gap-1.5 opacity-80">
                                            <Clock size={14} />
                                            <span>{new Date(log.taken_at || log.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex mt-4 sm:mt-0 pt-4 sm:pt-0 border-t border-border/50 sm:border-none">
                                <span className={`text-sm font-bold px-5 py-2 sm:py-1.5 rounded-full capitalize border w-full sm:w-auto text-center shadow-sm ${statusStyle[log.status]}`}>
                                    {log.status}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default History;