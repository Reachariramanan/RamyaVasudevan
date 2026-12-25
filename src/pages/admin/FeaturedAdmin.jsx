import { useEffect, useState } from 'react';
import { api, content } from '../../lib/api.js';
import { DEFAULT_MEDIA, MEDIA_LABELS } from '../../data/defaultMedia.js';

const key = (f) => `${f.kind}:${f.ref}`;

export default function FeaturedAdmin() {
  const [options, setOptions] = useState(null); // everything that can be pinned
  const [pinned, setPinned] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([content.posts(), content.media(), content.featured()])
      .then(([posts, media, featured]) => {
        const m = media.length ? media : DEFAULT_MEDIA;
        setOptions([
          ...posts.map((p) => ({ kind: 'post', ref: p.slug, label: p.title, sub: 'Blog post' })),
          ...m.map((i) => ({ kind: 'media', ref: i.id, label: i.title, sub: MEDIA_LABELS[i.type] })),
        ]);
        setPinned(featured);
      })
      .catch((e) => setError(e.message));
  }, []);

  const move = (i, d) => setPinned((p) => {
    const n = [...p];
    const j = i + d;
    if (j < 0 || j >= n.length) return p;
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });
  const toggle = (opt) => setPinned((p) => (p.some((f) => key(f) === key(opt)) ? p.filter((f) => key(f) !== key(opt)) : p.length >= 12 ? p : [...p, { kind: opt.kind, ref: opt.ref }]));

  const save = async () => {
    setError(''); setMsg('');
    try { await api.put('/api/admin/featured', { items: pinned }); setMsg('Saved. The front-page carousel now shows these first.'); } catch (e) { setError(e.message); }
  };

  if (!options) return <p className="admin-note">{error || 'Loading…'}</p>;
  const label = (f) => options.find((o) => key(o) === key(f))?.label || '(removed item)';

  return (
    <>
      <div className="admin-head"><h1>Front-page carousel</h1></div>
      <p className="admin-note">The carousel on the home page automatically shows your newest posts and talks. Pin up to 12 items here to show them first, in the order below.</p>
      {msg && <p className="admin-ok" role="status">{msg}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <section className="admin-panel">
        <h2>Pinned ({pinned.length}/12)</h2>
        {pinned.length === 0 && <p className="admin-note">Nothing pinned. Newest items are shown automatically.</p>}
        <ol className="admin-list ordered">
          {pinned.map((f, i) => (
            <li key={key(f)}>
              <strong>{label(f)}</strong>
              <div className="admin-actions">
                <button type="button" className="admin-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                <button type="button" className="admin-btn" onClick={() => move(i, 1)} disabled={i === pinned.length - 1} aria-label="Move down">↓</button>
                <button type="button" className="admin-btn danger" onClick={() => toggle(f)}>Unpin</button>
              </div>
            </li>
          ))}
        </ol>
        <div className="admin-actions"><button type="button" className="admin-btn primary" onClick={save}>Save carousel</button></div>
      </section>

      <h2>Choose what to pin</h2>
      <ul className="admin-list">
        {options.map((o) => (
          <li key={key(o)}>
            <label className="check">
              <input type="checkbox" checked={pinned.some((f) => key(f) === key(o))} onChange={() => toggle(o)} />
              <span><strong>{o.label}</strong><small>{o.sub}</small></span>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}
