import { Children } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import { youtubeId } from '../lib/youtube.js';

/** Privacy-friendly YouTube player. Only ever built from a validated 11-character id. */
export function YouTubeEmbed({ id, title = 'YouTube video' }) {
  return (
    <figure className="embed">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        title={title}
        loading="lazy"
        allow="accelerometer; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </figure>
  );
}

// A paragraph that contains only a YouTube link becomes a video player. In any other
// Markdown tool the same line is simply a link, so posts stay portable.
function Paragraph({ children }) {
  const kids = Children.toArray(children);
  if (kids.length === 1) {
    const only = kids[0];
    const href = typeof only === 'string' ? only.trim() : only?.props?.href;
    const id = href && youtubeId(href);
    if (id) return <YouTubeEmbed id={id} />;
  }
  return <p>{children}</p>;
}

function SafeLink({ href = '', children }) {
  const external = /^https?:\/\//i.test(href);
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

function SafeImage({ src = '', alt = '' }) {
  // Own uploads, archive pictures or https images only.
  if (!(src.startsWith('/api/img/') || src.startsWith('/archive/img/') || /^https:\/\//i.test(src))) return null;
  return <img src={src} alt={alt} loading="lazy" decoding="async" />;
}

/** Renders post Markdown. Raw HTML is not supported and the output is sanitised. */
export default function Markdown({ children }) {
  return (
    <ReactMarkdown rehypePlugins={[rehypeSanitize]} components={{ p: Paragraph, a: SafeLink, img: SafeImage }}>
      {children}
    </ReactMarkdown>
  );
}
