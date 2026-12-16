import Reveal from './Reveal.jsx';

/** Standard inner-page hero: copy on the left, taped painterly image on the right. */
export default function PageHero({ eyebrow, title, lede, actions, note, image, imageAlt }) {
  return (
    <section className="page-hero">
      <div className="shell hero-grid">
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="lede">{lede}</p>
          {actions && <div className="actions">{actions}</div>}
          {note && <p className="micro-note">{note}</p>}
        </Reveal>
        <Reveal>
          <div className="paint-frame hero-image">
            <span className="tape a"></span><span className="tape b"></span>
            <img src={image} alt={imageAlt} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
