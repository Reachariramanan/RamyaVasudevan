import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { formatDate } from '../Blog.jsx';
import { SOURCES } from '../../data/sources.js';

export default function Posts() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/api/admin/posts').then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const remove = async (id, title) => {
    if (!window.confirm(`Delete “${title || 'Untitled'}”? This cannot be undone.`)) return;
    try {
      await api.del(`/api/admin/posts/${id}`);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  if (error) return <p className="admin-error" role="alert">{error}</p>;
  if (!data) return <p className="admin-note">Loading…</p>;

  const written = data.drafts.filter((d) => !d.source);
  // Imported drafts, one group per source, newest original post first.
  const imported = Object.entries(SOURCES)
    .map(([platform, { label }]) => ({
      label,
      drafts: data.drafts.filter((d) => d.source?.platform === platform).sort((a, b) => new Date(b.date) - new Date(a.date)),
    }))
    .filter((g) => g.drafts.length > 0);

  const draftList = (drafts, detail) => (
    <ul className="admin-list">
      {drafts.map((d) => (
        <li key={d.id}>
          <div>
            <strong>{d.title || 'Untitled draft'}</strong>
            <small>{detail(d)}</small>
          </div>
          <div className="admin-actions">
            <Link className="admin-btn" to={`/admin/posts/${d.id}`}>Edit</Link>
            <button type="button" className="admin-btn danger" onClick={() => remove(d.id, d.title)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="admin-head">
        <h1>Your posts</h1>
        <Link className="admin-btn primary" to="/admin/posts/new">+ Write a new post</Link>
      </div>

      <h2>Drafts</h2>
      {written.length === 0 && <p className="admin-note">No drafts. Press “Write a new post” to begin.</p>}
      {draftList(written, (d) => `Last saved ${formatDate(d.updatedAt)}`)}

      {imported.map((g) => (
        <section key={g.label}>
          <h2>From {g.label} ({g.drafts.length})</h2>
          <p className="admin-note">Open one, choose its genre, then publish. Delete any that should not be on the website.</p>
          {draftList(g.drafts, (d) => `Posted ${formatDate(d.date)}`)}
        </section>
      ))}

      <h2>Published</h2>
      {data.published.length === 0 && <p className="admin-note">Nothing published yet.</p>}
      <ul className="admin-list">
        {data.published.map((p) => (
          <li key={p.slug}>
            <div>
              <strong>{p.title}</strong>
              <small>
                {p.scheduled ? <span className="admin-pill">Scheduled for {formatDate(p.date)}</span> : `Published ${formatDate(p.date)}`}
              </small>
            </div>
            <div className="admin-actions">
              <Link className="admin-btn" to={`/admin/posts/${p.slug}`}>Edit</Link>
              {!p.scheduled && <a className="admin-btn" href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer">View ↗</a>}
              <button type="button" className="admin-btn danger" onClick={() => remove(p.slug, p.title)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
