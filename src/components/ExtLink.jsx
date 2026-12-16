export const UNDER_THE_TREE = 'https://underthetree.me/';
export const APPLE_PODCASTS =
  'https://podcasts.apple.com/in/podcast/tamil-short-stories-under-the-tree/id1528099254';
export const LINKEDIN = 'https://in.linkedin.com/in/ramya-vasudevan-52604066';

/** External link that opens in a new tab. */
export function ExtLink({ href, children, ...rest }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  );
}
