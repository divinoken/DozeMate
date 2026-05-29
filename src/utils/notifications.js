export const requestNotificationPermission = async () => { if ('Notification' in window) { await Notification.requestPermission(); } };
