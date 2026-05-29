import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { Mail, Lock, User, AlertCircle, Loader2 } from 'lucide-react';

const Register = () => {
    const navigate = useNavigate();
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const { data, error } = await supabase.auth.signUp({ email, password });

        if (error) {
            setError(error.message);
            setLoading(false);
            return;
        }

        // Insert into profiles table
        await supabase.from('profiles').insert({
            id: data.user.id,
            full_name: fullName,
            email: email,
        });

        navigate('/');
    };

    return (
        <main className='min-h-screen flex items-center justify-center bg-background bg-gradient-to-br from-background to-primary/10 p-4'>
            <section className='glass p-8 sm:p-10 rounded-3xl w-full max-w-md'>
                <div className='mb-8 text-center'>
                    <h1 className='text-4xl font-bold text-foreground tracking-tight mb-2'>Create Account</h1>
                    <p className='text-muted-foreground'>Sign up to start tracking</p>
                </div>

                {error && (
                    <div 
                        role='alert' 
                        aria-live='assertive'
                        className='flex items-start gap-3 bg-destructive/10 text-destructive p-4 rounded-2xl mb-6 border border-destructive/20'
                    >
                        <AlertCircle className='w-5 h-5 shrink-0 mt-0.5' />
                        <span className='text-sm font-medium'>{error}</span>
                    </div>
                )}

                <form onSubmit={handleRegister} className='space-y-5' noValidate>
                    <div className='space-y-1.5'>
                        <label className='text-sm font-medium text-foreground ml-1'>Full Name</label>
                        <div className='relative group'>
                            <div className='absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors'>
                                <User className='w-5 h-5' />
                            </div>
                            <input
                                type='text'
                                placeholder='John Doe'
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className='w-full pl-11 pr-4 py-3.5 rounded-2xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground'
                                required
                            />
                        </div>
                    </div>

                    <div className='space-y-1.5'>
                        <label className='text-sm font-medium text-foreground ml-1'>Email Address</label>
                        <div className='relative group'>
                            <div className='absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors'>
                                <Mail className='w-5 h-5' />
                            </div>
                            <input
                                type='email'
                                placeholder='you@example.com'
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className='w-full pl-11 pr-4 py-3.5 rounded-2xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground'
                                required
                            />
                        </div>
                    </div>

                    <div className='space-y-1.5'>
                        <label className='text-sm font-medium text-foreground ml-1'>Password</label>
                        <div className='relative group'>
                            <div className='absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors'>
                                <Lock className='w-5 h-5' />
                            </div>
                            <input
                                type='password'
                                placeholder='••••••••'
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className='w-full pl-11 pr-4 py-3.5 rounded-2xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground'
                                required
                            />
                        </div>
                    </div>

                    <button
                        type='submit'
                        disabled={loading}
                        className='w-full btn-primary py-4 mt-6 flex items-center justify-center gap-2 text-base font-semibold rounded-2xl group'
                        aria-busy={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 className='w-5 h-5 animate-spin' />
                                <span>Creating account...</span>
                            </>
                        ) : (
                            <span>Register</span>
                        )}
                    </button>
                </form>

                <p className='text-center text-muted-foreground mt-8 text-sm'>
                    Already have an account?{' '}
                    <Link to='/login' className='text-primary font-semibold hover:text-primary/80 hover:underline underline-offset-4 transition-all'>
                        Sign in here
                    </Link>
                </p>
            </section>
        </main>
    );
};

export default Register;