import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { Mail, Lock, AlertCircle, Loader2 } from 'lucide-react';

const Login = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const { error } = await supabase.auth.signInWithPassword({ email, password });

        if (error) {
            setError(error.message);
            setLoading(false);
        } else {
            navigate('/');
        }
    };

    return (
        <main className='min-h-screen flex items-center justify-center bg-background bg-gradient-to-br from-background to-primary/10 p-4'>
            <section className='glass p-8 sm:p-10 rounded-3xl w-full max-w-md'>
                <div className='mb-8 text-center'>
                    <h1 className='text-4xl font-bold text-foreground tracking-tight mb-2'>Welcome Back</h1>
                    <p className='text-muted-foreground'>Sign in to your account</p>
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

                <form onSubmit={handleLogin} className='space-y-5' noValidate>
                    <div className='space-y-1.5'>
                        <label htmlFor='email' className='text-sm font-medium text-foreground ml-1'>
                            Email Address
                        </label>
                        <div className='relative group'>
                            <div className='absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors'>
                                <Mail className='w-5 h-5' />
                            </div>
                            <input
                                id='email'
                                type='email'
                                placeholder='you@example.com'
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className='w-full pl-11 pr-4 py-3.5 rounded-2xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground'
                                required
                                aria-invalid={error ? 'true' : 'false'}
                            />
                        </div>
                    </div>

                    <div className='space-y-1.5'>
                        <label htmlFor='password' className='text-sm font-medium text-foreground ml-1'>
                            Password
                        </label>
                        <div className='relative group'>
                            <div className='absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors'>
                                <Lock className='w-5 h-5' />
                            </div>
                            <input
                                id='password'
                                type='password'
                                placeholder='••••••••'
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className='w-full pl-11 pr-4 py-3.5 rounded-2xl border border-border bg-card/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all placeholder:text-muted-foreground'
                                required
                                aria-invalid={error ? 'true' : 'false'}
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
                                <span>Signing in...</span>
                            </>
                        ) : (
                            <span>Sign In</span>
                        )}
                    </button>
                </form>

                <p className='text-center text-muted-foreground mt-8 text-sm'>
                    Don't have an account?{' '}
                    <Link to='/register' className='text-primary font-semibold hover:text-primary/80 hover:underline underline-offset-4 transition-all'>
                        Create one now
                    </Link>
                </p>
            </section>
        </main>
    );
};

export default Login;