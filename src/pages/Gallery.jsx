import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import { GalleryItem } from '../components/Lightbox.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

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

export default function Gallery() {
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
    </>
  );
}
