import React from 'react';
import { useNotifications } from '../hooks/useNotifications';
import { CheckCircle2, Clock, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Notifications = () => {
  const { pendingReminders, loading } = useNotifications();
  const navigate = useNavigate();

  return (
    <div className='space-y-6 animate-in fade-in duration-500 pb-20'>
      <header>
        <h1 className='text-3xl font-bold tracking-tight text-foreground flex items-center gap-3'>
          <Bell className="text-primary" size={32} />
          Notifications
        </h1>
        <p className='text-muted-foreground mt-2 text-sm'>
          Your pending medication reminders.
        </p>
      </header>

      {loading ? (
        <div className='space-y-4'>
          {[1, 2].map(i => (
            <div key={i} className='glass h-20 rounded-2xl animate-pulse' />
          ))}
        </div>
      ) : pendingReminders.length === 0 ? (
        <div className='glass max-w-2xl mx-auto rounded-3xl p-12 text-center border-dashed border-2 border-border flex flex-col items-center mt-8'>
          <div className="bg-primary/10 p-6 rounded-full mb-6">
            <CheckCircle2 size={48} className="text-primary opacity-50" />
          </div>
          <h2 className='text-2xl font-bold text-foreground mb-2'>All Caught Up!</h2>
          <p className='text-muted-foreground max-w-md'>You have no pending medication reminders at this time.</p>
        </div>
      ) : (
        <div className='space-y-3'>
          {pendingReminders.map((reminder) => (
            <div
              key={reminder.id}
              onClick={() => navigate('/')}
              className='flex flex-col sm:flex-row sm:items-center justify-between glass p-4 rounded-2xl transition-all hover:shadow-md border border-destructive/20 bg-destructive/5 cursor-pointer hover:bg-destructive/10'
            >
              <div className='flex items-center gap-4'>
                <div className="p-3 rounded-2xl shadow-sm border text-destructive bg-destructive/10 border-destructive/20">
                  <Bell size={24} />
                </div>
                <div className="flex flex-col gap-1">
                  <p className='text-lg font-bold text-foreground leading-none'>
                    {reminder.medicines?.name || 'Unknown Medicine'}
                  </p>
                  <div className='text-sm font-medium text-destructive flex items-center flex-wrap gap-1.5 mt-0.5'>
                    <Clock size={14} />
                    <span>Overdue since {reminder.reminder_time}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
