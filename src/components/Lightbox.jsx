import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const LightboxContext = createContext(() => {});

export function useLightbox() {
  return useContext(LightboxContext);
}

export function LightboxProvider({ children }) {
  const dialogRef = useRef(null);
  const [image, setImage] = useState({ src: '', alt: '', caption: '', href: '' });

  const open = useCallback((src, alt = '', caption = '', href = '') => {
    setImage({ src, alt, caption, href });
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <LightboxContext.Provider value={open}>
      {children}
      <dialog
        className="lightbox"
        id="lightbox"
        ref={dialogRef}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
      >
        <button className="lightbox-close" type="button" aria-label="Close image" onClick={close}>
          ×
        </button>
        <figure>
          {image.src && <img id="lightbox-img" src={image.src} alt={image.alt} />}
          <figcaption id="lightbox-caption">
            {image.caption}
            {image.href && <> · <Link to={image.href} onClick={close}>Read the post ↗</Link></>}
          </figcaption>
        </figure>
      </dialog>
    </LightboxContext.Provider>
  );
}

/** A gallery tile that opens the shared lightbox. */
export function GalleryItem({ src, full, alt, caption, label, size, href, lazy = false }) {
  const open = useLightbox();
  return (
    <button
      type="button"
      className={['gallery-item', size].filter(Boolean).join(' ')}
      onClick={() => open(full || src, alt, caption, href)}
    >
      <img src={src} loading={lazy ? 'lazy' : undefined} decoding="async" alt={alt} />
      <span>{label}</span>
    </button>
  );
}
