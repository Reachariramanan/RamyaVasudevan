import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import './admin.css';

export default function Login() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | sent | working
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Sign in — Ramya Vasudevan';
    const robots = document.querySelector('meta[name="robots"]');
    robots?.setAttribute('content', 'noindex,nofollow');
    return () => robots?.setAttribute('content', 'index,follow');
  }, []);

  const [hasPassword, setHasPassword] = useState(false);
  const [password, setPassword] = useState('');
  useEffect(() => {
    api.get('/api/auth/options').then((o) => setHasPassword(!!o.password)).catch(() => {});
  }, []);

  const signInWithPassword = async (e) => {
    e.preventDefault();
    setError('');
    setState('working');
    try {
      await api.post('/api/auth/password', { password });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  };

  const requestLink = async (e) => {
    e.preventDefault();
    setError('');
    setState('sending');
    try {
      await api.post('/api/auth/request', { email });
      setState('sent');
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  };

  // The link in the e-mail only opens this page; signing in needs a click, so mail scanners
  // that pre-open links cannot use up the one-time link.
  const confirm = async () => {
    setError('');
    setState('working');
    try {
      await api.post('/api/auth/verify', { token });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  };

  return (
    <div className="admin admin-login">
      <div className="admin-card">
        <p className="admin-kicker">Private area</p>
        <h1>Writing desk</h1>
        {token ? (
          <>
            <p>Welcome back. Press the button to finish signing in on this device.</p>
            <button type="button" className="admin-btn primary" onClick={confirm} disabled={state === 'working'}>
              {state === 'working' ? 'Signing in…' : 'Continue to my dashboard'}
            </button>
          </>
        ) : state === 'sent' ? (
          <p role="status">If that address is allowed, a sign-in link is on its way. Please check your inbox (and spam folder). The link works once for 15 minutes.</p>
        ) : (
          <>
          {hasPassword && (
            <form onSubmit={signInWithPassword}>
              <p>Enter the password you were given.</p>
              <label htmlFor="login-password">Password</label>
              <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="submit" className="admin-btn primary" disabled={state === 'working'}>
                {state === 'working' ? 'Signing in…' : 'Sign in'}
              </button>
              <hr />
            </form>
          )}
          <form onSubmit={requestLink}>
            <p>Enter your email address and we will send you a one-time sign-in link. No password needed.</p>
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" className="admin-btn primary" disabled={state === 'sending'}>
              {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
            </button>
          </form>
          </>
        )}
        {error && <p className="admin-error" role="alert">{error}</p>}
      </div>
    </div>
  );
}
