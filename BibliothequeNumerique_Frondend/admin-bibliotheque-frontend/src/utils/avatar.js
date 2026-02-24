const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<circle cx="32" cy="32" r="32" fill="#f1f5f9"/>
<circle cx="32" cy="24" r="12" fill="#94a3b8"/>
<path d="M12 54c2-10 10-16 20-16s18 6 20 16" fill="#94a3b8"/>
</svg>`;

export const DEFAULT_AVATAR_ICON = `data:image/svg+xml;utf8,${encodeURIComponent(SVG)}`;

export function avatarSrc(photo) {
  const value = String(photo || "").trim();
  return value || DEFAULT_AVATAR_ICON;
}
