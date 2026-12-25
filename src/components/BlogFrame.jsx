import { themeById, frameStyle } from '../themes/blogThemes.js';

/** Wraps content in one of the traditional border themes. */
export default function BlogFrame({ themeId, paper, className = '', children }) {
  const theme = themeById(themeId);
  return (
    <article className={`blog-frame ${className}`.trim()} style={frameStyle(theme, paper)}>
      {children}
    </article>
  );
}
