const STORAGE_KEYS = [
  "bn_livres",
  "bn_utilisateurs",
  "bn_emprunts",
  "bn_reservations",
  "bn_categories",
  "bn_inventaires",
  "bn_settings",
  "bn_inventaire_draft"
];

export function resetAllData() {
  let removed = 0;
  STORAGE_KEYS.forEach((k) => {
    if (localStorage.getItem(k) != null) {
      localStorage.removeItem(k);
      removed += 1;
    }
  });
  return removed;
}
