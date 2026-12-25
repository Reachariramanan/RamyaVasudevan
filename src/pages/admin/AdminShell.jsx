import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.js';
import './admin.css';

const LINKS = [
  ['/admin', 'Posts', true],
  ['/admin/media', 'Interviews & talks'],
  ['/admin/featured', 'Front-page carousel'],
  ['/admin/settings', 'Look & backup'],
];

/** Wraps every admin screen: keeps it out of search engines and sends signed-out visitors to sign in. */
export default function AdminShell() {
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Admin — Ramya Vasudevan';
    const robots = document.querySelector('meta[name="robots"]');
    robots?.setAttribute('content', 'noindex,nofollow');
    return () => robots?.setAttribute('content', 'index,follow');
  }, []);

  useEffect(() => {
    api.get('/api/auth/me').then((d) => (d.authenticated ? setReady(true) : navigate('/admin/login', { replace: true })))
      .catch(() => navigate('/admin/login', { replace: true }));
  }, [navigate]);

  const signOut = async () => {
    await api.post('/api/auth/logout').catch(() => {});
    navigate('/admin/login', { replace: true });
  };

  if (!ready) return <div className="admin"><p className="admin-note">Checking sign-in…</p></div>;

  return (
    <div className="admin">
      <header className="admin-bar">
        <strong>Ramya Vasudevan · Writing desk</strong>
        <nav aria-label="Admin">
          {LINKS.map(([to, label, end]) => <NavLink key={to} to={to} end={end}>{label}</NavLink>)}
          <a href="/" target="_blank" rel="noopener noreferrer">View site ↗</a>
          <button type="button" onClick={signOut}>Sign out</button>
        </nav>
      </header>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}
