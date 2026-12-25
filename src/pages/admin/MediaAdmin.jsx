import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { youtubeId } from '../../lib/youtube.js';
import { DEFAULT_MEDIA, MEDIA_LABELS } from '../../data/defaultMedia.js';

const BLANK = { type: 'interview', title: '', source: '', url: '', date: '', description: '', thumb: '' };

export default function MediaAdmin() {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [fetching, setFetching] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/content/media').then((d) => setItems(d.items)).catch((e) => setError(e.message));
  }, []);

  const persist = async (next) => {
    setError(''); setMsg('');
    try {
      const saved = await api.put('/api/admin/media', { items: next });
      setItems(saved.items);
      setMsg('Saved. The Interviews & Talks page and the front-page carousel are updated.');
    } catch (e) { setError(e.message); }
  };

  const field = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const fetchDetails = async () => {
    setError('');
    if (!youtubeId(form.url)) return setError('Paste a YouTube link first.');
    setFetching(true);
    try {
      const d = await api.post('/api/admin/oembed', { url: form.url });
      setForm((f) => ({ ...f, url: d.url, title: f.title || d.title, source: f.source || d.source, thumb: d.thumb }));
    } catch (e) { setError(e.message); } finally { setFetching(false); }
  };

  const add = async (e) => {
    e.preventDefault();
    const id = youtubeId(form.url);
    const item = { ...form, thumb: form.thumb || (id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '') };
    await persist([item, ...(items || [])]);
    setForm(BLANK);
  };

  const remove = (id) => {
    if (window.confirm('Remove this item from the website?')) persist(items.filter((i) => i.id !== id));
  };

  if (!items) return <p className="admin-note">{error || 'Loading…'}</p>;

  return (
    <>
      <div className="admin-head"><h1>Interviews, speeches &amp; talks</h1></div>
      <p className="admin-note">Everything here appears on the “Listen &amp; Watch” page. Paste a YouTube link and press “Fetch details” to fill in the title and picture automatically.</p>
      {msg && <p className="admin-ok" role="status">{msg}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <form className="admin-panel" onSubmit={add}>
        <h2>Add an item</h2>
        <label htmlFor="m-url">Link (YouTube, article or any web address)</label>
        <div className="row">
          <input id="m-url" type="url" required value={form.url} onChange={field('url')} placeholder="https://www.youtube.com/watch?v=…" />
          <button type="button" className="admin-btn" onClick={fetchDetails} disabled={fetching}>{fetching ? 'Fetching…' : 'Fetch details'}</button>
        </div>
        <label htmlFor="m-title">Title</label>
        <input id="m-title" required maxLength={200} value={form.title} onChange={field('title')} />
        <div className="row">
          <div>
            <label htmlFor="m-type">Kind</label>
            <select id="m-type" value={form.type} onChange={field('type')}>
              {Object.entries(MEDIA_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="m-source">Where (channel or publication)</label>
            <input id="m-source" maxLength={100} value={form.source} onChange={field('source')} />
          </div>
          <div>
            <label htmlFor="m-date">Date</label>
            <input id="m-date" type="date" value={form.date} onChange={field('date')} />
          </div>
        </div>
        <label htmlFor="m-desc">One-line description (optional)</label>
        <input id="m-desc" maxLength={400} value={form.description} onChange={field('description')} />
        <div className="admin-actions"><button type="submit" className="admin-btn primary">Add to website</button></div>
      </form>

      <h2>Current list ({items.length})</h2>
      {items.length === 0 && (
        <div className="admin-panel">
          <p>Your list is empty, so the website is showing the original {DEFAULT_MEDIA.length} items. Start from those and edit from there?</p>
          <button type="button" className="admin-btn primary" onClick={() => persist(DEFAULT_MEDIA)}>Start from the current list</button>
        </div>
      )}
      <ul className="admin-list">
        {items.map((i) => (
          <li key={i.id}>
            <div>
              <strong>{i.title}</strong>
              <small>{MEDIA_LABELS[i.type]} · {i.source || 'no source'}{i.date ? ` · ${i.date}` : ''}</small>
            </div>
            <div className="admin-actions">
              <a className="admin-btn" href={i.url} target="_blank" rel="noopener noreferrer">Open ↗</a>
              <button type="button" className="admin-btn danger" onClick={() => remove(i.id)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
