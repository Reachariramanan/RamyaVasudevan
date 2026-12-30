import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Pager from '../components/Pager.jsx';
import PageHero from '../components/PageHero.jsx';
import { GalleryItem } from '../components/Lightbox.jsx';
import usePageMeta from '../hooks/usePageMeta.js';
import { archive, loadCatalogue } from '../lib/archive.js';
import { picturePage, pageCount } from '../data/archive.js';
import { formatDate } from './Blog.jsx';

const IMAGES = [
  ['pastel-storyteller-at-the-studio-microphone', 'Studio microphone', 'Voice · recording', 'tall'],
  ['cozy-pastel-study-with-radha-krishna-art', 'Study with Radha–Krishna art', 'Reading · spirituality'],
  ['pastel-study-with-sherlock-holmes', 'Study with Sherlock Holmes', 'Reading · curiosity'],
  ['pastel-bookstore-author-talk', 'Bookstore author talk', 'Books · conversation', 'wide'],
  ['oil-pastel-speech-at-the-podium', 'Speech at the podium', 'Public speaking'],
  ['pastel-lecture-at-the-podium', 'Lecture at the podium', 'Talks · teaching'],
  ['pastel-portrait-in-a-cozy-study', 'Portrait in a cozy study', 'Writing · reflection', 'tall'],
  ['pastel-garden-portrait-with-plumeria', 'Garden portrait with plumeria', 'Everyday colour'],
  ['pastel-rooftop-conversation-beside-frangipani', 'Rooftop conversation beside frangipani', 'Conversation', 'wide'],
  ['pastel-saree-portrait-in-a-verandah', 'Saree portrait in a verandah', 'Portrait'],
];

const PAGE_SIZE = 24;

export default function Gallery() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const [catalogue, setCatalogue] = useState(null);
  const [view, setView] = useState(null);
  const top = useRef(null);

  useEffect(() => {
    // The portraits above stand on their own, so a failure here just leaves this section out.
    loadCatalogue().then(setCatalogue).catch(() => {});
  }, []);

  // Pictures of published posts only (drafts never reach either list), one page at a time.
  useEffect(() => {
    if (!catalogue) return undefined;
    let live = true;
    picturePage({ ...catalogue, page, size: PAGE_SIZE, loadMonth: archive.month })
      .then((v) => live && setView(v))
      .catch(() => {});
    return () => { live = false; };
  }, [catalogue, page]);

  const turn = (n) => {
    setParams(n === 1 ? {} : { page: n }, { replace: true });
    top.current?.scrollIntoView({ behavior: 'smooth' });
  };

  usePageMeta({
    title: 'Gallery — Ramya Vasudevan',
    description: 'A painterly visual journal of Ramya Vasudevan’s storytelling, reading, books, talks and creative life.',
  });

  return (
    <>
      <PageHero
        eyebrow="Visual journal"
        title={<>A gallery with <em>purpose.</em></>}
        lede="Portraits, reading rooms, microphones and public conversations come together as a visual essay. Open any image to view it in detail."
        actions={<><Link className="button button-primary" to="/media">Pair images with media</Link><Link className="button" to="/">Back to home</Link></>}
        note="The painterly treatment connects the gallery to the tactile world of books, memory and spoken stories."
        image="/assets/images/pastel-garden-portrait-with-plumeria.webp"
        imageAlt="Painterly portrait of Ramya Vasudevan"
      />

      <section className="section shell">
        <div className="gallery-grid">
          {IMAGES.map(([file, caption, label, size]) => (
            <GalleryItem key={file} src={`/assets/images/${file}.webp`} alt={caption} caption={caption} label={label} size={size} />
          ))}
        </div>
      </section>

      {view?.total > 0 && (
        <section className="section shell" ref={top}>
          <div className="section-head">
            <div>
              <p className="section-kicker">From the blog</p>
              <h2>Pictures from her posts</h2>
            </div>
          </div>
          <div className="gallery-grid post-pictures">
            {view.items.map(({ key, src, thumb, post }) => (
              <GalleryItem
                key={key}
                src={thumb}
                full={src}
                alt={`Picture from “${post.title}”`}
                caption={`${post.title} · ${formatDate(post.date)}`}
                label={post.title}
                href={`/blog/${post.slug}`}
                lazy
              />
            ))}
          </div>
          <Pager page={view.page} pages={pageCount(view.total, PAGE_SIZE)} onPage={turn} label="Pages of pictures" />
        </section>
      )}
    </>
  );
}
