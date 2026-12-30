import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Markdown as MarkdownExt } from 'tiptap-markdown';
import { api } from '../../lib/api.js';
import { prepareImage } from '../../lib/image.js';
import { youtubeId } from '../../lib/youtube.js';
import { THEMES, themeById, borderDataUri } from '../../themes/blogThemes.js';
import BlogFrame from '../../components/BlogFrame.jsx';
import Markdown from '../../components/Markdown.jsx';
import { GENRES } from '../../data/genres.js';
import { SOURCES } from '../../data/sources.js';

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (iso) => {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const EMPTY_META = { title: '', slug: '', excerpt: '', tagsText: '', theme: '', cover: '', publishAt: '', genre: '', source: null };

const toPayload = (m) => ({
  title: m.title,
  slug: m.slug,
  excerpt: m.excerpt,
  tags: m.tagsText.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
  theme: m.theme,
  cover: m.cover,
  publishAt: m.publishAt ? new Date(m.publishAt).toISOString() : '',
  genre: m.genre,
});

const fromServer = (meta = {}) => ({
  title: meta.title || '',
  slug: meta.slug || '',
  excerpt: meta.excerpt || '',
  tagsText: (meta.tags || []).join(', '),
  theme: meta.theme || '',
  cover: meta.cover || '',
  publishAt: toLocalInput(meta.publishAt),
  genre: meta.genre || '',
  source: meta.source || null, // read-only here; the server keeps its own copy
});

function ThemePicker({ value, onChange }) {
  return (
    <div className="theme-grid" role="radiogroup" aria-label="Border theme">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={(value || 'pulli-kolam') === t.id}
          className={(value || 'pulli-kolam') === t.id ? 'theme-chip on' : 'theme-chip'}
          onClick={() => onChange(t.id)}
        >
          <span className="theme-swatch" style={{ background: t.paper, borderImage: `${borderDataUri(t)} 48 round` }} aria-hidden="true" />
          <span>{t.name}<small lang="ta">{t.tamil}</small></span>
        </button>
      ))}
    </div>
  );
}

function Toolbar({ editor, onImage, onYouTube }) {
  if (!editor) return null;
  const B = ({ label, title, active, run, disabled }) => (
    <button type="button" className={active ? 'tb on' : 'tb'} title={title} aria-label={title} aria-pressed={!!active} disabled={disabled} onClick={run}>{label}</button>
  );
  const link = () => {
    const prev = editor.getAttributes('link').href || '';
    let url = window.prompt('Link address (leave empty to remove the link)', prev);
    if (url === null) return;
    url = url.trim();
    if (!url) return editor.chain().focus().extendMarkRange('link').unsetLink().run();
    if (!/^(https?:\/\/|mailto:)/i.test(url)) url = `https://${url}`;
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };
  const c = () => editor.chain().focus();
  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <B label="Heading" title="Large heading" active={editor.isActive('heading', { level: 2 })} run={() => c().toggleHeading({ level: 2 }).run()} />
      <B label="Sub-heading" title="Smaller heading" active={editor.isActive('heading', { level: 3 })} run={() => c().toggleHeading({ level: 3 }).run()} />
      <B label={<b>B</b>} title="Bold" active={editor.isActive('bold')} run={() => c().toggleBold().run()} />
      <B label={<i>I</i>} title="Italic" active={editor.isActive('italic')} run={() => c().toggleItalic().run()} />
      <B label="“ Quote" title="Quote" active={editor.isActive('blockquote')} run={() => c().toggleBlockquote().run()} />
      <B label="• List" title="Bulleted list" active={editor.isActive('bulletList')} run={() => c().toggleBulletList().run()} />
      <B label="1. List" title="Numbered list" active={editor.isActive('orderedList')} run={() => c().toggleOrderedList().run()} />
      <B label="Link" title="Add or edit a link" active={editor.isActive('link')} run={link} />
      <B label="Picture" title="Insert a picture" run={onImage} />
      <B label="Video" title="Insert a YouTube video" run={onYouTube} />
      <B label="― Line" title="Divider line" run={() => c().setHorizontalRule().run()} />
      <B label="Undo" title="Undo" run={() => c().undo().run()} disabled={!editor.can().undo()} />
      <B label="Redo" title="Redo" run={() => c().redo().run()} disabled={!editor.can().redo()} />
    </div>
  );
}

export default function Editor() {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [id, setId] = useState(routeId === 'new' ? null : routeId);
  const [status, setStatus] = useState('draft');
  const [meta, setMeta] = useState(EMPTY_META);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(routeId !== 'new');
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [preview, setPreview] = useState(false);

  const dirty = useRef(false);
  const settingContent = useRef(false);
  const created = useRef(null); // id we just created, so the URL change does not trigger a reload
  const chain = useRef(Promise.resolve());
  const latest = useRef({});
  latest.current = { id, status, meta, body };
  const fileInput = useRef(null);
  const coverInput = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
      Image,
      Placeholder.configure({ placeholder: 'Start writing here… (Tamil or English)' }),
      MarkdownExt.configure({ html: false, linkify: false, breaks: false }),
    ],
    content: '',
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: 'post-body editor-surface', 'aria-label': 'Post text', role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor: ed }) => {
      if (settingContent.current) return;
      dirty.current = true;
      setBody(ed.storage.markdown.getMarkdown());
    },
  });

  // Load an existing post once the editor exists.
  useEffect(() => {
    if (!editor) return undefined;
    if (routeId === 'new') { setLoading(false); return undefined; }
    if (created.current === routeId) { created.current = null; return undefined; }
    let live = true;
    setLoading(true);
    api.get(`/api/admin/posts/${routeId}`)
      .then((post) => {
        if (!live) return;
        setId(post.id);
        setStatus(post.status);
        setMeta(fromServer(post.meta));
        setBody(post.body);
        settingContent.current = true;
        editor.commands.setContent(post.body);
        settingContent.current = false;
        dirty.current = false;
        setLoading(false);
      })
      .catch((e) => { if (live) { setError(e.message); setLoading(false); } });
    return () => { live = false; };
  }, [editor, routeId]);

  // One save at a time, always using the newest text.
  const save = useCallback(() => {
    chain.current = chain.current.then(async () => {
      const { id: cur, meta: m, body: b } = latest.current;
      if (!cur && !m.title.trim() && !b.trim()) return;
      setSaving(true);
      setError('');
      try {
        const payload = { meta: toPayload(m), body: b };
        if (!cur) {
          const r = await api.post('/api/admin/posts', payload);
          created.current = r.id;
          latest.current = { ...latest.current, id: r.id }; // state updates are async; publish() reads this next
          setId(r.id);
          navigate(`/admin/posts/${r.id}`, { replace: true });
        } else {
          await api.put(`/api/admin/posts/${cur}`, payload);
        }
        dirty.current = false;
        setSavedAt(new Date());
      } catch (e) {
        setError(`Could not save: ${e.message}`);
        throw e;
      } finally {
        setSaving(false);
      }
    }).catch(() => {});
    return chain.current;
  }, [navigate]);

  // Drafts save themselves; published posts only change when she presses "Save changes".
  useEffect(() => {
    if (!dirty.current || status !== 'draft' || loading) return undefined;
    const t = setTimeout(save, 2500);
    return () => clearTimeout(t);
  }, [meta, body, status, loading, save]);

  useEffect(() => {
    const warn = (e) => { if (dirty.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const setField = (k) => (e) => { dirty.current = true; setMeta((m) => ({ ...m, [k]: e.target.value })); };
  const setValue = (k, v) => { dirty.current = true; setMeta((m) => ({ ...m, [k]: v })); };

  const upload = async (file) => {
    setBusy('Preparing picture…');
    try {
      const data = await prepareImage(file);
      setBusy('Uploading picture…');
      return (await api.post('/api/admin/upload', { data })).url;
    } finally {
      setBusy('');
    }
  };

  const onBodyImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await upload(file);
      const alt = window.prompt('Describe this picture for people who cannot see it (optional)') || '';
      editor.chain().focus().setImage({ src: url, alt }).run();
    } catch (err) { setError(err.message); }
  };

  const onCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setValue('cover', await upload(file)); } catch (err) { setError(err.message); }
  };

  const addYouTube = () => {
    const url = (window.prompt('Paste the YouTube link') || '').trim();
    if (!url) return;
    if (!youtubeId(url)) { setError('That does not look like a YouTube link.'); return; }
    editor.chain().focus().insertContent({ type: 'paragraph', content: [{ type: 'text', text: url }] }).run();
  };

  const publish = async () => {
    if (!meta.title.trim()) return setError('Please add a title first.');
    if (meta.source && !meta.genre) {
      document.getElementById('post-genre')?.focus(); // also scrolls it into view
      return setError('Please choose a genre first.');
    }
    setBusy('Publishing…');
    setError('');
    try {
      await save();
      if (dirty.current || !latest.current.id) throw new Error('Your latest changes could not be saved. Please try again.');
      const { slug } = await api.post(`/api/admin/posts/${latest.current.id}/publish`, {});
      dirty.current = false;
      navigate(`/admin/posts/${slug}`, { replace: true, state: { notice: 'Published! Your post is live.' } });
      setStatus('published');
      setNotice('Published! Your post is live.');
    } catch (e) { setError(e.message); } finally { setBusy(''); }
  };

  const saveChanges = async () => {
    setBusy('Saving…');
    try { await save(); setNotice('Changes saved and live.'); } finally { setBusy(''); }
  };

  const unpublish = async () => {
    if (!window.confirm('Move this post back to drafts? It will disappear from the website.')) return;
    try {
      const { id: draftId } = await api.post(`/api/admin/posts/${id}/unpublish`, {});
      dirty.current = false;
      navigate(`/admin/posts/${draftId}`, { replace: true });
    } catch (e) { setError(e.message); }
  };

  if (loading || !editor) return <p className="admin-note">Loading…</p>;

  const isFuture = meta.publishAt && new Date(meta.publishAt) > new Date();
  const theme = themeById(meta.theme);

  return (
    <>
      <div className="admin-head">
        <h1>{status === 'published' ? 'Edit published post' : 'Write a post'}</h1>
        <p className="save-state" role="status" aria-live="polite">
          {busy || (saving ? 'Saving…' : savedAt ? `Saved ${savedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : status === 'draft' ? 'Drafts save automatically' : '')}
        </p>
      </div>
      {notice && <p className="admin-ok" role="status">{notice} {status === 'published' && id && <a href={`/blog/${id}`} target="_blank" rel="noopener noreferrer">View post ↗</a>}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <div className="editor-grid">
        <section className="editor-main">
          <label htmlFor="post-title">Title</label>
          <input id="post-title" className="title-input" value={meta.title} onChange={setField('title')} maxLength={200} placeholder="Post title" />

          <div className="editor-tabs">
            <button type="button" className={!preview ? 'tab on' : 'tab'} onClick={() => setPreview(false)}>Write</button>
            <button type="button" className={preview ? 'tab on' : 'tab'} onClick={() => setPreview(true)}>Preview in theme</button>
          </div>

          <div hidden={preview}>
            <Toolbar editor={editor} onImage={() => fileInput.current?.click()} onYouTube={addYouTube} />
            <EditorContent editor={editor} />
            <input ref={fileInput} type="file" accept="image/*" hidden onChange={onBodyImage} />
          </div>
          {preview && (
            <BlogFrame themeId={meta.theme}>
              <header className="post-head"><h1>{meta.title || 'Untitled'}</h1></header>
              {meta.cover && <img className="post-hero-img" src={meta.cover} alt="" />}
              <div className="post-body"><Markdown>{body || '*Nothing written yet.*'}</Markdown></div>
            </BlogFrame>
          )}
        </section>

        <aside className="editor-side">
          {meta.source && (
            <p className="admin-note">
              From {SOURCES[meta.source.platform]?.label}.{' '}
              <a href={meta.source.url} target="_blank" rel="noopener noreferrer">View the original ↗</a>
            </p>
          )}

          <label htmlFor="post-genre">Genre</label>
          <select id="post-genre" value={meta.genre} onChange={setField('genre')}>
            <option value="">Choose a genre…</option>
            {GENRES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>

          <fieldset>
            <legend>Border theme</legend>
            <ThemePicker value={meta.theme} onChange={(v) => setValue('theme', v)} />
            <p className="admin-note">Chosen: <strong>{theme.name}</strong> <span lang="ta">({theme.tamil})</span></p>
          </fieldset>

          <fieldset>
            <legend>Cover picture</legend>
            {meta.cover ? <img className="cover-preview" src={meta.cover} alt="Cover" /> : <p className="admin-note">No cover yet. It appears on the blog list and in WhatsApp previews.</p>}
            <div className="admin-actions">
              <button type="button" className="admin-btn" onClick={() => coverInput.current?.click()}>{meta.cover ? 'Change' : 'Choose a picture'}</button>
              {meta.cover && <button type="button" className="admin-btn" onClick={() => setValue('cover', '')}>Remove</button>}
            </div>
            <input ref={coverInput} type="file" accept="image/*" hidden onChange={onCover} />
          </fieldset>

          <label htmlFor="post-excerpt">Short summary (shown in lists and shares)</label>
          <textarea id="post-excerpt" rows="3" maxLength={400} value={meta.excerpt} onChange={setField('excerpt')} />

          <label htmlFor="post-tags">Tags (separate with commas)</label>
          <input id="post-tags" value={meta.tagsText} onChange={setField('tagsText')} placeholder="reading, stories" />

          {status === 'draft' && (
            <>
              <label htmlFor="post-slug">Web address ending (optional, English letters)</label>
              <input id="post-slug" value={meta.slug} onChange={setField('slug')} placeholder="made from the title if empty" pattern="[a-z0-9]+(-[a-z0-9]+)*" />
            </>
          )}

          <label htmlFor="post-when">{status === 'published' || meta.source ? 'Date shown on the post' : 'Publish later (optional)'}</label>
          <input id="post-when" type="datetime-local" value={meta.publishAt} onChange={setField('publishAt')} />

          <div className="admin-actions stack">
            {status === 'draft' ? (
              <>
                <button type="button" className="admin-btn primary" onClick={publish} disabled={!!busy}>{isFuture ? 'Schedule post' : 'Publish now'}</button>
                <button type="button" className="admin-btn" onClick={() => save()} disabled={saving}>Save draft</button>
              </>
            ) : (
              <>
                <button type="button" className="admin-btn primary" onClick={saveChanges} disabled={!!busy || saving}>Save changes</button>
                <button type="button" className="admin-btn" onClick={unpublish}>Move back to drafts</button>
              </>
            )}
            <Link className="admin-btn" to="/admin">← All posts</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
