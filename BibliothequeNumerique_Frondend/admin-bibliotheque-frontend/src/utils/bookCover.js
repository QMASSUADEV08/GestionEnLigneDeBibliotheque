const BOOK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect x="8" y="6" width="48" height="52" rx="8" fill="#eff6ff"/>
<path d="M20 18h24v4H20zm0 9h24v4H20zm0 9h16v4H20z" fill="#3b82f6"/>
<path d="M16 12h4v40h-4z" fill="#93c5fd"/>
</svg>`;

export const DEFAULT_BOOK_COVER_ICON = `data:image/svg+xml;utf8,${encodeURIComponent(BOOK_SVG)}`;

export function coverSrc(cover) {
  const value = String(cover || "").trim();
  return value || DEFAULT_BOOK_COVER_ICON;
}
