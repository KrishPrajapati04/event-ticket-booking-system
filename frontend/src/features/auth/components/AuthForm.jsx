import { ArrowRight, CircleCheck, LoaderCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { register } from '../auth.service.js';
import { useAuth } from '../context/useAuth.js';
import AuthField from './AuthField.jsx';

export default function AuthForm({ mode }) {
  const isRegistration = mode === 'register';
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const pending = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  function clearFieldError(event) {
    const { name } = event.target;
    event.target.setCustomValidity('');
    setFieldErrors(errors => ({ ...errors, [name]: '' }));
    setError('');
  }

  function handleInvalid(event) {
    const input = event.target;
    const message = input.validity.valueMissing ? 'This field is required.'
      : input.validity.typeMismatch ? 'Enter a valid email address.'
        : input.validationMessage;
    setFieldErrors(errors => ({ ...errors, [input.name]: message }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    values.email = values.email.trim();
    if (isRegistration) {
      values.name = values.name.trim();
      const errors = {};
      if (!values.name) errors.name = 'Enter your name.';
      if (values.password.length < 8) errors.password = 'Use at least 8 characters.';
      if (new TextEncoder().encode(values.password).length > 72) {
        errors.password = 'Use no more than 72 UTF-8 bytes; some characters use more than one byte.';
      }
      if (Object.keys(errors).length) {
        setFieldErrors(errors);
        const field = form.elements.namedItem(Object.keys(errors)[0]);
        field.setCustomValidity(Object.values(errors)[0]);
        field.focus();
        return;
      }
    }

    pending.current = true;
    setLoading(true);
    setError('');
    try {
      if (isRegistration) {
        await register(values);
        navigate('/login', { replace: true, state: { registrationComplete: true } });
      } else {
        await login(values);
        navigate('/', { replace: true });
      }
    } catch (failure) {
      setError(failure.message || 'Something went wrong. Please try again.');
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  const fieldProps = name => ({
    name,
    disabled: loading,
    error: fieldErrors[name],
    onChange: clearFieldError,
    onInvalid: handleInvalid
  });

  return (
    <div className="grid gap-10 py-10 sm:py-16 lg:min-h-[calc(100dvh-10rem)] lg:grid-cols-2 lg:gap-20 lg:py-20">
      <aside className="hidden flex-col justify-between border-r border-border pr-12 lg:flex" aria-label="About Eventra">
        <div>
          <p className="mb-8 text-xs font-medium tracking-[0.18em] text-muted uppercase">Life, off-screen.</p>
          <h2 className="font-display text-[clamp(3rem,5vw,5rem)] leading-[1.1] font-semibold tracking-[-0.05em]">
            More nights<br />to remember<span className="text-accent">.</span>
          </h2>
          <div aria-hidden="true" className="mt-10 h-1 w-14 bg-accent" />
        </div>
        <p className="mt-16 max-w-xs text-sm leading-relaxed text-muted">
          Find your next event. Keep your tickets close.
        </p>
      </aside>

      <section className="mx-auto w-full max-w-md self-center" aria-labelledby="auth-title">
        <p className="mb-3 text-xs font-medium tracking-[0.16em] text-muted uppercase">Your Eventra account</p>
        <h1 id="auth-title" className="font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          {isRegistration ? 'Create an account' : 'Welcome back'}
        </h1>
        <p className="mt-3 mb-8 text-sm leading-relaxed text-muted">
          {isRegistration ? 'A new account. A few more possibilities.' : 'Sign in to pick up where you left off.'}
        </p>

        {!isRegistration && location.state?.registrationComplete && (
          <p role="status" className="mb-6 flex items-start gap-2 border-l-2 border-ink bg-surface p-4 text-sm">
            <CircleCheck size={18} aria-hidden="true" className="shrink-0" />
            Account created. You can now sign in.
          </p>
        )}
        {error && (
          <p role="alert" className="mb-6 border-l-2 border-accent-strong bg-surface p-4 text-sm text-accent-strong">{error}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" aria-label={isRegistration ? 'Registration' : 'Login'}>
          {isRegistration && <AuthField {...fieldProps('name')} label="Full name" autoComplete="name" />}
          <AuthField {...fieldProps('email')} label="Email address" type="email" autoComplete="email" autoCapitalize="none" />
          <AuthField
            {...fieldProps('password')}
            label="Password"
            type="password"
            autoComplete={isRegistration ? 'new-password' : 'current-password'}
            minLength={isRegistration ? 8 : undefined}
            hint={isRegistration ? 'At least 8 characters. Maximum 72 UTF-8 bytes.' : undefined}
          />
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-3 rounded-sm bg-ink px-5 py-3 text-sm font-semibold text-surface transition-colors hover:bg-accent-strong disabled:cursor-wait disabled:opacity-60"
          >
            {loading && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
            {loading ? (isRegistration ? 'Creating account…' : 'Signing in…') : (isRegistration ? 'Create account' : 'Sign in')}
            {!loading && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-muted">
          {isRegistration ? 'Already have an account? ' : 'New to Eventra? '}
          <Link to={isRegistration ? '/login' : '/register'} className="font-semibold text-ink underline decoration-border underline-offset-4 transition-colors hover:text-accent-strong">
            {isRegistration ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
    </div>
  );
}
