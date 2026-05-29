import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuthContext } from '../context/AuthContext';
import { Settings as SettingsIcon, User, Mail, Loader2, CheckCircle2, AlertCircle, Camera } from 'lucide-react';

const Settings = () => {
    const { user, signOut } = useAuthContext();
    const [fullName, setFullName] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');
    const [avatar, setAvatar] = useState(user?.user_metadata?.avatar_url || '');
    const [avatarLoading, setAvatarLoading] = useState(false);

    // Sync avatar state if user metadata changes
    useEffect(() => {
        if (user?.user_metadata?.avatar_url) {
            setAvatar(user.user_metadata.avatar_url);
        }
    }, [user]);

    const handleAvatarChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setAvatarLoading(true);
        setSuccess('');
        setError('');

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = async () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 120;
                const MAX_HEIGHT = 120;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);

                try {
                    const { error } = await supabase.auth.updateUser({
                        data: { avatar_url: compressedDataUrl }
                    });

                    if (error) throw error;

                    setAvatar(compressedDataUrl);
                    setSuccess('Profile picture updated successfully!');
                } catch (err) {
                    console.error('Error updating avatar:', err);
                    setError('Failed to save profile picture: ' + err.message);
                } finally {
                    setAvatarLoading(false);
                }
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    };

    useEffect(() => {
        const fetchProfile = async () => {
            const { data } = await supabase
                .from('profiles')
                .select('full_name')
                .eq('id', user.id)
                .single();

            if (data) setFullName(data.full_name || '');
        };

        if (user) fetchProfile();
    }, [user]);

    const handleUpdate = async (e) => {
        e.preventDefault();
        setLoading(true);
        setSuccess('');
        setError('');

        const { error } = await supabase
            .from('profiles')
            .upsert({ 
                id: user.id, 
                full_name: fullName
            });

        if (error) {
            console.error('Profile update error:', error);
            setError(error.message);
        } else {
            setSuccess('Profile updated successfully!');
        }
        
        setLoading(false);
    };

    return (
        <div className='space-y-6 max-w-5xl animate-in fade-in duration-500 pb-20'>
            <header>
                <h1 className='text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground flex items-center gap-3'>
                    <SettingsIcon className="text-primary" size={32} />
                    Settings
                </h1>
                <p className='text-muted-foreground mt-2 text-sm'>
                    Manage your account preferences and profile information.
                </p>
            </header>

            {/* Profile Overview Header Card */}
            <div className="glass p-6 sm:p-8 rounded-[2rem] border border-border/80 flex flex-col sm:flex-row items-center gap-6 relative overflow-hidden bg-gradient-to-br from-indigo-500/5 to-purple-500/5 shadow-sm">
                <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
                
                {/* Photo Upload Container */}
                <div className="relative group cursor-pointer shrink-0">
                    <input 
                        type="file" 
                        id="avatar-upload" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleAvatarChange}
                        disabled={avatarLoading}
                    />
                    <label htmlFor="avatar-upload" className="cursor-pointer block relative">
                        {avatarLoading ? (
                            <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center border border-border animate-pulse">
                                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                            </div>
                        ) : avatar ? (
                            <img src={avatar} alt="Avatar" className="w-20 h-20 rounded-full object-cover border border-border group-hover:opacity-85 shadow-lg shadow-indigo-500/15 transition-all duration-300" />
                        ) : (
                            <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-white text-3xl font-extrabold shadow-lg shadow-indigo-500/20 group-hover:scale-95 transition-transform duration-300">
                                {fullName ? fullName[0].toUpperCase() : 'U'}
                            </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <Camera className="text-white w-6 h-6" />
                        </div>
                    </label>
                </div>

                <div className="text-center sm:text-left space-y-1">
                    <h2 className="text-2xl font-extrabold text-foreground">{fullName || 'User'}</h2>
                    <p className="text-sm text-muted-foreground">{user?.email}</p>
                    <div className="pt-2">
                        <span className="inline-block bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-full">Patient Account</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Profile Form */}
                <section className='lg:col-span-2 glass p-6 sm:p-8 rounded-[2rem] border border-border/80 shadow-sm space-y-6'>
                    <h3 className='text-lg font-extrabold text-foreground flex items-center gap-2 border-b border-border pb-4'>
                        <User className="text-muted-foreground" size={20} />
                        Profile Information
                    </h3>

                    {success && (
                        <div className='flex items-start gap-3 bg-emerald-500/10 text-emerald-600 p-4 rounded-2xl border border-emerald-500/20' role="alert">
                            <CheckCircle2 className='w-5 h-5 shrink-0 mt-0.5' />
                            <span className='text-sm font-medium'>{success}</span>
                        </div>
                    )}

                    {error && (
                        <div className='flex items-start gap-3 bg-destructive/10 text-destructive p-4 rounded-2xl border border-destructive/20' role="alert">
                            <AlertCircle className='w-5 h-5 shrink-0 mt-0.5' />
                            <span className='text-sm font-medium'>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleUpdate} className='space-y-5'>
                        <div className='space-y-1.5'>
                            <label className='text-sm font-semibold text-foreground ml-1'>Full Name</label>
                            <div className='relative group'>
                                <div className='absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors'>
                                    <User size={18} />
                                </div>
                                <input
                                    type='text'
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className='w-full pl-11 pr-4 py-3.5 rounded-2xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground'
                                    placeholder='Your full name'
                                />
                            </div>
                        </div>

                        <div className='space-y-1.5'>
                            <label className='text-sm font-semibold text-foreground ml-1'>Email Address</label>
                            <div className='relative'>
                                <div className='absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground'>
                                    <Mail size={18} />
                                </div>
                                <input
                                    type='text'
                                    value={user?.email}
                                    disabled
                                    className='w-full pl-11 pr-4 py-3.5 rounded-2xl border border-border bg-accent text-muted-foreground cursor-not-allowed opacity-80'
                                />
                            </div>
                            <p className="text-xs text-muted-foreground ml-1 mt-1">Email address cannot be changed currently.</p>
                        </div>

                        <button
                            type='submit'
                            disabled={loading}
                            className='w-full sm:w-auto px-8 bg-primary hover:bg-primary/90 text-white py-3.5 mt-6 flex items-center justify-center gap-2 text-base font-semibold rounded-2xl transition-all shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 duration-300'
                        >
                            {loading ? (
                                <>
                                    <Loader2 className='w-5 h-5 animate-spin' />
                                    <span>Saving changes...</span>
                                </>
                            ) : (
                                <span>Save Changes</span>
                            )}
                        </button>
                    </form>
                </section>
                
                {/* Danger Zone Side Card */}
                <aside className='glass p-6 sm:p-8 rounded-[2rem] border border-border/80 shadow-sm flex flex-col justify-between space-y-6'>
                    <div className="space-y-3">
                        <h3 className='text-lg font-extrabold text-destructive flex items-center gap-2'>
                            <AlertCircle size={20} />
                            Danger Zone
                        </h3>
                        <p className='text-sm text-muted-foreground leading-relaxed'>
                            Log out of your account on this device. You will need your password or magic link to log back in.
                        </p>
                    </div>
                    
                    <button
                        onClick={signOut}
                        className='w-full py-3.5 bg-destructive/10 text-destructive hover:bg-destructive/20 font-bold rounded-2xl transition-all border border-destructive/20 flex items-center justify-center gap-2 hover:-translate-y-0.5 active:translate-y-0 duration-300'
                    >
                        Sign Out
                    </button>
                </aside>
            </div>
        </div>
    );
};

export default Settings;