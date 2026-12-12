import { ArrowRight, CircleCheck, LoaderCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { register } from '../auth.service.js';
import { useAuth } from '../context/useAuth.js';
import AuthField from './AuthField.jsx';
import { readSession } from '../../../lib/auth/session.js';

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
        navigate(location.state?.from ?? (readSession()?.user.role === 'ADMIN' ? '/admin' : '/'), { replace: true });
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
    <div className="py-4 sm:py-5">
      <div className="auth-frame">
        <figure className="auth-photo">
          <img
            src={`${import.meta.env.BASE_URL}images/eventra-concert.jpg`}
            alt="A live concert crowd beneath blue stage lights."
            width="1600"
            height="2000"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[50%_55%]"
          />
          <figcaption className="relative z-10 flex min-h-40 flex-col justify-end p-5 sm:p-8 md:h-full lg:p-10">
            <div aria-hidden="true" className="mb-4 hidden h-0.5 w-10 bg-sky md:block" />
            <p className="max-w-md font-display text-xl leading-tight font-semibold tracking-tight sm:text-2xl lg:text-[2.5rem]">
              {isRegistration ? 'Your next great night starts here.' : 'Some moments deserve to be live.'}
            </p>
            <a href="https://unsplash.com/photos/crowd-at-concert-under-blue-lights-oTRkzmXhAM4" target="_blank" rel="noreferrer" className="mt-3 self-start text-[0.6875rem] leading-4 text-muted-on-dark underline underline-offset-4 hover:text-sky md:mt-5">
              Photo by Emmanuel Black / Unsplash
            </a>
          </figcaption>
        </figure>

        <section className="w-full self-center px-5 py-6 sm:px-8 lg:px-12" aria-labelledby="auth-title">
          <div className="mx-auto max-w-sm">
            <h1 id="auth-title" className="font-display text-[1.875rem] leading-tight font-semibold tracking-tight sm:text-[2.125rem]">
              {isRegistration ? 'Create an account' : 'Welcome back'}
            </h1>
            <p className="mt-2 mb-5 text-sm leading-5 text-muted-on-dark">
              {isRegistration ? 'Create your account to start planning.' : 'Sign in to access your events and tickets.'}
            </p>

            {!isRegistration && location.state?.registrationComplete && (
              <p role="status" className="mb-5 flex items-start gap-2 border-l-2 border-sky bg-deep p-3.5 text-sm text-on-dark">
                <CircleCheck size={18} aria-hidden="true" className="shrink-0 text-sky" />
                Account created. You can now sign in.
              </p>
            )}
            {error && (
              <p role="alert" className="mb-5 border-l-2 border-danger-on-dark bg-deep p-3.5 text-sm text-danger-on-dark">{error}</p>
            )}

            <form onSubmit={handleSubmit} className="space-y-3" aria-label={isRegistration ? 'Registration' : 'Login'}>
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
              <button type="submit" disabled={loading} aria-busy={loading} className="button-primary mt-1 w-full">
                {loading && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
                {loading ? (isRegistration ? 'Creating account…' : 'Signing in…') : (isRegistration ? 'Create account' : 'Sign in')}
                {!loading && <ArrowRight size={17} aria-hidden="true" />}
              </button>
            </form>

            <p className="mt-5 border-t border-border-on-dark pt-4 text-sm text-muted-on-dark">
              {isRegistration ? 'Already have an account? ' : 'New to Eventra? '}
              <Link to={isRegistration ? '/login' : '/register'} className="font-semibold text-sky underline decoration-sky/50 underline-offset-4 transition-colors hover:text-on-dark">
                {isRegistration ? 'Sign in' : 'Create an account'}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
