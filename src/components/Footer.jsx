import { Link } from 'react-router-dom';
import { ExtLink, APPLE_PODCASTS, UNDER_THE_TREE } from './ExtLink.jsx';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <strong>Ramya Vasudevan</strong>
          <p>Storyteller · Author · Under the Tree</p>
        </div>
        <div className="footer-links">
          <Link to="/sources">References</Link>
          <ExtLink href={UNDER_THE_TREE}>Under the Tree ↗</ExtLink>
          <ExtLink href={APPLE_PODCASTS}>Apple Podcasts ↗</ExtLink>
          <Link to="/contact">Contact</Link>
        </div>
      </div>
    </footer>
  );
}
