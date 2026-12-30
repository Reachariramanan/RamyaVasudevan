// Places a post can be imported from. A new scraper adds one line here.
export const SOURCES = {
  facebook: { label: 'Facebook', hosts: ['facebook.com'] },
};

/** Only { platform, url } with an https link on that platform's own domain; anything else is null. */
export function cleanSource(source) {
  const platform = SOURCES[source?.platform];
  if (!platform || typeof source.url !== 'string' || source.url.length > 500) return null;
  try {
    const u = new URL(source.url);
    const own = platform.hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
    return u.protocol === 'https:' && own ? { platform: source.platform, url: u.toString() } : null;
  } catch {
    return null;
  }
}
