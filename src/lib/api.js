// Tiny fetch wrapper for our own /api routes. Admin calls rely on the HttpOnly session cookie.

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  if (!res.ok) throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body = {}) => request('POST', url, body),
  put: (url, body) => request('PUT', url, body),
  del: (url) => request('DELETE', url),
};

/** Public reads (posts, settings, media, featured). */
export const content = {
  posts: () => api.get('/api/content/posts').then((d) => d.posts),
  post: (slug) => api.get(`/api/content/posts/${encodeURIComponent(slug)}`),
  settings: () => api.get('/api/content/settings'),
  media: () => api.get('/api/content/media').then((d) => d.items),
  featured: () => api.get('/api/content/featured').then((d) => d.items),
};
