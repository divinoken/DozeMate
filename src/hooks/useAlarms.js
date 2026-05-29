import { useEffect, useRef } from 'react';

export const useAlarms = (pendingReminders) => {
    const audioRef = useRef(null);

    useEffect(() => {
        // Create audio element for the alarm beep
        // Using a clear, attention-grabbing chime
        audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        
        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }, []);

    useEffect(() => {
        if (!pendingReminders || pendingReminders.length === 0) return;

        const checkAlarms = () => {
            const now = new Date();
            const currentHours = now.getHours();
            const currentMinutes = now.getMinutes();
            const currentTimeMinutes = currentHours * 60 + currentMinutes;

            let shouldNag = false;
            let missedMeds = [];

            pendingReminders.forEach(reminder => {
                if (!reminder.reminder_time) return;
                
                const [remH, remM] = reminder.reminder_time.split(':').map(Number);
                const remTimeMinutes = remH * 60 + remM;

                // If current time is past the reminder time (nagging)
                // Only nag if it was scheduled for today (0 to 24h)
                if (currentTimeMinutes >= remTimeMinutes) {
                    shouldNag = true;
                    missedMeds.push(reminder.medicines?.name || 'Medicine');
                }
            });

            if (shouldNag) {
                // Play sound
                if (audioRef.current) {
                    audioRef.current.play().catch(e => console.log('Audio play blocked:', e));
                }

                // Show notification
                if ('Notification' in window && Notification.permission === 'granted') {
                    new Notification('Time for your medicine!', {
                        body: `Please take: ${missedMeds.join(', ')}`,
                        icon: '/vite.svg'
                    });
                }
            }
        };

        // Check immediately
        checkAlarms();

        // Check every minute
        const interval = setInterval(() => {
            checkAlarms();
        }, 60 * 1000);

        return () => clearInterval(interval);
    }, [pendingReminders]);
};
