import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import api, { messageFor } from '../../services/api';
import { Field } from '../ui';

export function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { name: '', email: '', password: '' } });
  const submit = async (values) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, values);
      onAuthenticated(data.user);
      toast.success(mode === 'login' ? 'Welcome back' : 'Your workspace is ready');
    } catch (error) {
      toast.error(messageFor(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-screen">
      <div className="auth-brand">
        <span className="brand-icon">
          <img src="/favicon.svg" alt="" />
        </span>{' '}
        cloudcost
      </div>
      <form className="auth-card" onSubmit={handleSubmit(submit)}>
        <span className="eyebrow">CLOUD SPEND, MADE CLEAR</span>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p>Understand cloud spending. Detect waste. Stay within budget.</p>
        {mode === 'register' && (
          <Field label="Name" error={errors.name?.message}>
            <input
              autoComplete="name"
              {...register('name', {
                required: 'Name is required',
                minLength: { value: 2, message: 'Enter at least 2 characters' },
              })}
            />
          </Field>
        )}
        <Field label="Email" error={errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
            })}
          />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <input
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            {...register('password', {
              required: 'Password is required',
              minLength: {
                value: mode === 'register' ? 10 : 1,
                message: 'Use at least 10 characters',
              },
            })}
          />
        </Field>
        <button className="button primary full" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <button
          className="text-button auth-switch"
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login'
            ? 'New to CloudCost? Create an account'
            : 'Already have an account? Sign in'}
        </button>
      </form>
      <span className="auth-foot">
        Use test credentials: <strong>test@example.com</strong> / <strong>test123456</strong>
      </span>
    </main>
  );
}
