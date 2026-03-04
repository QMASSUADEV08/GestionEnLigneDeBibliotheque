export const EMPRUNT_STATUS_LABEL = {
  en_attente: "En attente",
  en_attente_livraison: "Attente livraison",
  en_livraison: "En livraison",
  actif: "Actif",
  demande_prolongation: "Demande prolongation",
  retard: "En retard",
  retourne: "Retourné",
  prolonge: "Prolongé",
  annule: "Annulé"
};

export const RESERVATION_STATUS_LABEL = {
  active: "Active",
  notifiee: "Notifiée",
  confirmee: "Confirmée",
  expiree: "Expirée",
  terminee: "Terminée",
  annulee: "Annulée"
};

export function getEmpruntLabel(code) {
  return EMPRUNT_STATUS_LABEL[code] || code;
}

export function getReservationLabel(code) {
  return RESERVATION_STATUS_LABEL[code] || code;
}
