// Extracts the 11-character video id from the usual YouTube URL shapes; null for anything else.
// (Mirrors api/_lib/site.js so the browser and the server agree on what counts as YouTube.)
export function youtubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else {
        const m = /^\/(?:embed|shorts|live|v)\/([^/?]+)/.exec(u.pathname);
        id = m ? m[1] : null;
      }
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export const youtubeThumb = (id) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
