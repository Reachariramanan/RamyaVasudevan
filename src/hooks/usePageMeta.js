import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'https://ramyavasudevan.com';

function setMeta(selector, attr, value) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

/** Sets document title, description, canonical and og tags for the current page. */
export default function usePageMeta({ title, description, bodyClass = '' }) {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = title;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', SITE + pathname);
    setMeta('link[rel="canonical"]', 'href', SITE + pathname);

    if (bodyClass) document.body.classList.add(bodyClass);
    return () => {
      if (bodyClass) document.body.classList.remove(bodyClass);
    };
  }, [title, description, bodyClass, pathname]);
}
