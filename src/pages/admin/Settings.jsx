import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { SWATCHES } from '../../themes/swatches.js';
import { THEMES } from '../../themes/blogThemes.js';
import { applySiteSettings, isReadableBackground } from '../../lib/siteTheme.js';

const mb = (b) => (b / 1_000_000).toFixed(1);

export default function Settings() {
  const [bg, setBg] = useState('#f2dfb9');
  const [defaultTheme, setDefaultTheme] = useState('');
  const [usage, setUsage] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/content/settings').then((s) => { if (s.background) setBg(s.background); setDefaultTheme(s.defaultTheme || ''); }).catch(() => {});
    api.get('/api/admin/usage').then(setUsage).catch(() => {});
  }, []);

  const readable = isReadableBackground(bg);

  const pick = (hex) => {
    setBg(hex);
    if (isReadableBackground(hex)) applySiteSettings({ background: hex }); // live preview of the whole page
  };

  const save = async () => {
    setError(''); setMsg('');
    try {
      const saved = await api.put('/api/admin/settings', { background: bg, defaultTheme });
      localStorage.setItem('rv.site.settings', JSON.stringify(saved));
      setMsg('Saved. The new colour is now live on the website.');
    } catch (e) { setError(e.message); }
  };

  const reset = async () => {
    setBg('#f2dfb9');
    applySiteSettings({ background: '#f2dfb9' });
  };

  const reindex = async () => {
    setError(''); setMsg('');
    try { const r = await api.post('/api/admin/reindex'); setMsg(`Blog list rebuilt from ${r.count} posts.`); } catch (e) { setError(e.message); }
  };

  const pct = usage ? Math.min(100, (usage.bytes / usage.limitBytes) * 100) : 0;

  return (
    <>
      <div className="admin-head"><h1>Look &amp; backup</h1></div>
      {msg && <p className="admin-ok" role="status">{msg}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <section className="admin-panel">
        <h2>Website background colour</h2>
        <p className="admin-note">Pick a soft shade. The whole page changes as you choose, so you can see it before saving. Very dark colours are not offered because the text would be hard to read.</p>
        <div className="swatches" role="radiogroup" aria-label="Background colour">
          {SWATCHES.map((s) => (
            <button key={s.hex} type="button" role="radio" aria-checked={bg.toLowerCase() === s.hex} className={bg.toLowerCase() === s.hex ? 'swatch on' : 'swatch'} onClick={() => pick(s.hex)}>
              <span style={{ background: s.hex }} aria-hidden="true" />
              {s.name}<small lang="ta">{s.tamil}</small>
            </button>
          ))}
        </div>
        <label htmlFor="bg-custom">Or choose any colour</label>
        <input id="bg-custom" type="color" value={/^#[0-9a-f]{6}$/i.test(bg) ? bg : '#f2dfb9'} onChange={(e) => pick(e.target.value)} />
        {!readable && <p className="admin-error" role="alert">That colour is too dark for the text to be readable. Please pick a lighter shade.</p>}
        <div className="admin-actions">
          <button type="button" className="admin-btn primary" onClick={save} disabled={!readable}>Save colour</button>
          <button type="button" className="admin-btn" onClick={reset}>Back to original</button>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Default border for new posts</h2>
        <label htmlFor="def-theme">Theme</label>
        <select id="def-theme" value={defaultTheme} onChange={(e) => setDefaultTheme(e.target.value)}>
          <option value="">Pulli Kolam (original)</option>
          {THEMES.map((t) => <option key={t.id} value={t.id}>{t.name} — {t.tamil}</option>)}
        </select>
        <div className="admin-actions"><button type="button" className="admin-btn primary" onClick={save} disabled={!readable}>Save</button></div>
      </section>

      <section className="admin-panel">
        <h2>Backup &amp; storage</h2>
        {usage && (
          <>
            <div className="meter" role="img" aria-label={`${mb(usage.bytes)} MB of ${mb(usage.limitBytes)} MB used`}><span style={{ width: `${pct}%` }} className={pct > 70 ? 'warn' : ''} /></div>
            <p className="admin-note">{mb(usage.bytes)} MB used of {mb(usage.limitBytes)} MB free space · {usage.files} files{pct > 70 ? ' — getting full, consider removing old pictures.' : ''}</p>
          </>
        )}
        <p className="admin-note">Download everything you have written (posts, pictures, settings) as one ZIP file. Keep a copy somewhere safe now and then; it also lets the website move to another host in future.</p>
        <div className="admin-actions">
          <a className="admin-btn primary" href="/api/admin/export" download>Download full backup (ZIP)</a>
          <button type="button" className="admin-btn" onClick={reindex}>Rebuild blog list</button>
        </div>
      </section>
    </>
  );
}
