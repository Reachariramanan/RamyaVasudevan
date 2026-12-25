import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/under-the-tree', label: 'Under the Tree' },
  { to: '/books', label: 'Books' },
  { to: '/blog', label: 'Blog' },
  { to: '/media', label: 'Listen & Watch' },
  { to: '/impact', label: 'Impact' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-header">
      <div className="shell nav-wrap">
        <Link className="brand" to="/" aria-label="Ramya Vasudevan home">
          <span className="brand-mark" aria-hidden="true">✦</span>
          <span>
            <strong>Ramya Vasudevan</strong>
            <small>story · voice · pages</small>
          </span>
        </Link>
        <button
          className="nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          onClick={() => setOpen((value) => !value)}
        >
          <span></span><span></span><span></span><span className="sr-only">Toggle navigation</span>
        </button>
        <nav className={open ? 'site-nav open' : 'site-nav'} id="site-nav" aria-label="Main navigation">
          {NAV.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}>
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
