import { Link } from 'react-router-dom';
import usePageMeta from '../hooks/usePageMeta.js';

export default function NotFound() {
  usePageMeta({
    title: 'Page not found — Ramya Vasudevan',
    description: 'This page could not be found.',
  });

  return (
    <section className="page-hero">
      <div className="shell">
        <p className="eyebrow">404 · page not found</p>
        <h1>This story <em>isn’t here.</em></h1>
        <p className="lede">The page you were looking for may have moved. Start again from the home page or browse the books.</p>
        <div className="actions">
          <Link className="button button-primary" to="/">Back to home</Link>
          <Link className="button" to="/books">Explore the books</Link>
        </div>
      </div>
    </section>
  );
}
