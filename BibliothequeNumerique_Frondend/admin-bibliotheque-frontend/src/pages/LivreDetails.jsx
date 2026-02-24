import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "../styles/livre-details.css";
import { useDataStore } from "../context/DataContext";
import { formatDateFR } from "../utils/date";
import { DEFAULT_BOOK_COVER_ICON, coverSrc } from "../utils/bookCover";

function normalizeLivre(l) {
  if (!l) return null;
  return {
    id: l.id,
    titre: l.titre,
    auteur: l.auteur,
    categorie: l.categorie,
    dureeEmpruntJours: l.dureeEmpruntJours ?? l.duree_emprunt_jours ?? 14,
    isbn: l.isbn || "",
    description: l.description || "",
    couverture: l.couverture || "",
    stockTotal: l.stockTotal ?? l.stock_total ?? 0,
    stockDisponible: l.stockDisponible ?? l.stock_disponible ?? 0,
    dateAjout: l.dateAjout || l.date_ajout || ""
  };
}

export default function LivreDetails() {
  const { id } = useParams();
  const { livres: livresStore, emprunts: empruntsStore, reservations: reservationsStore } = useDataStore();
  const { data: livres } = livresStore;
  const { data: emprunts } = empruntsStore;
  const { data: reservations } = reservationsStore;
  const navigation = useNavigate();

  const livre = useMemo(() => {
    const found = (livres || []).find((l) => String(l.id) === String(id));
    return normalizeLivre(found);
  }, [livres, id]);

  const stats = useMemo(() => {
    if (!livre) return { empruntsActifs: 0, reservationsActives: 0, empruntes: 0 };
    const titre = (livre.titre || "").toLowerCase();
    const empruntsActifs = (emprunts || []).filter(
      (e) => (e.livre?.titre || "").toLowerCase() === titre && e.statut !== "retourne"
    ).length;
    const reservationsActives = (reservations || []).filter(
      (r) =>
        (r.livre?.titre || "").toLowerCase() === titre &&
        (r.statut === "active" || r.statut === "notifiee")
    ).length;
    const empruntes = Math.max(0, (livre.stockTotal || 0) - (livre.stockDisponible || 0));
    return { empruntsActifs, reservationsActives, empruntes };
  }, [livre, emprunts, reservations]);

  const derniersEmprunts = useMemo(() => {
    if (!livre) return [];
    const titre = (livre.titre || "").toLowerCase();
    return (emprunts || [])
      .filter((e) => (e.livre?.titre || "").toLowerCase() === titre)
      .slice()
      .sort((a, b) => String(b.dateEmprunt || "").localeCompare(String(a.dateEmprunt || "")))
      .slice(0, 5);
  }, [livre, emprunts]);

  const dernieresReservations = useMemo(() => {
    if (!livre) return [];
    const titre = (livre.titre || "").toLowerCase();
    return (reservations || [])
      .filter((r) => (r.livre?.titre || "").toLowerCase() === titre)
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 5);
  }, [livre, reservations]);

  if (!livre) {
    return (
      <div className="livre-details">
        <div className="livre-details-entete">
          <div>
            <h2 className="livre-details-titre">Livre introuvable</h2>
            <div className="livre-details-sous">Le livre demandé n'existe pas.</div>
          </div>
          <Link to="/livres" className="ld-btn ld-btn-secondaire">
            <i className="bi bi-arrow-left" />
            <span>Retour</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="livre-details">
      <div className="livre-details-entete">
        <div>
          <h2 className="livre-details-titre">Détails du livre</h2>
          <div className="livre-details-sous">Informations, stock et suivi</div>
        </div>
        <Link to="/livres" className="ld-btn ld-btn-secondaire">
          <i className="bi bi-arrow-left" />
          <span>Retour</span>
        </Link>
      </div>

      <div className="ld-hero">
        <img
          className="ld-cover"
          src={coverSrc(livre.couverture)}
          alt={livre.titre}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = DEFAULT_BOOK_COVER_ICON;
          }}
        />
        <div className="ld-hero-info">
          <div className="ld-badges">
            <span className="ld-badge ld-badge-categorie">{livre.categorie || "—"}</span>
            <span className="ld-badge ld-badge-statut">
              {livre.stockDisponible > 0 ? "Disponible" : "Indisponible"}
            </span>
            <span className="ld-badge ld-badge-info">Empruntés : {stats.empruntes}</span>
            <span className="ld-badge ld-badge-warning">Réservations : {stats.reservationsActives}</span>
          </div>
          <h3 className="ld-titre">{livre.titre}</h3>
          <div className="ld-auteur">Par {livre.auteur || "—"}</div>
          <div className="ld-meta">
            <div><span>ISBN:</span> {livre.isbn || "—"}</div>
            <div><span>Durée emprunt:</span> {livre.dureeEmpruntJours ?? 14} jour(s)</div>
            <div><span>Ajouté le:</span> {formatDateFR(livre.dateAjout) || "—"}</div>
          </div>
          <p className="ld-description">
            {livre.description || "Aucune description fournie pour ce livre."}
          </p>
          <div className="ld-actions">
            <button className="ld-btn ld-btn-principal" type="button" onClick={() => navigation(`/emprunts/gestion?livreId=${livre.id}`)}>
              <i className="bi bi-journal-arrow-up" />
              <span>Créer un emprunt</span>
            </button>
            <button className="ld-btn ld-btn-secondaire" type="button" onClick={() => navigation(`/reservations/gestion?livreId=${livre.id}`)}>
              <i className="bi bi-calendar2-check" />
              <span>Créer une réservation</span>
            </button>
          </div>
        </div>
      </div>

      <div className="ld-stats">
        <StatCard titre="Stock total" valeur={livre.stockTotal} couleur="bleu" icone="bi-collection" />
        <StatCard titre="Disponible" valeur={livre.stockDisponible} couleur="vert" icone="bi-check2-circle" />
        <StatCard titre="Empruntés" valeur={stats.empruntes} couleur="orange" icone="bi-journal-check" />
        <StatCard titre="Réservations actives" valeur={stats.reservationsActives} couleur="rouge" icone="bi-bell" />
      </div>

      <div className="ld-blocs">
        <div className="ld-bloc">
          <div className="ld-bloc-titre">Résumé du stock</div>
          <div className="ld-line">
            <span>Disponibles</span>
            <strong>{livre.stockDisponible}</strong>
          </div>
          <div className="ld-line">
            <span>Empruntés</span>
            <strong>{stats.empruntes}</strong>
          </div>
          <div className="ld-line">
            <span>Total</span>
            <strong>{livre.stockTotal}</strong>
          </div>
        </div>

        <div className="ld-bloc">
          <div className="ld-bloc-titre">Suivi</div>
          <div className="ld-line">
            <span>Emprunts actifs</span>
            <strong>{stats.empruntsActifs}</strong>
          </div>
          <div className="ld-line">
            <span>Réservations actives</span>
            <strong>{stats.reservationsActives}</strong>
          </div>
          <div className="ld-line">
            <span>Dernière mise à jour</span>
            <strong>{formatDateFR(livre.dateAjout) || "—"}</strong>
          </div>
        </div>
      </div>

      <div className="ld-blocs">
        <div className="ld-bloc">
          <div className="ld-bloc-titre">Emprunts récents</div>
          {derniersEmprunts.length === 0 ? (
            <div className="ld-empty">Aucun emprunt pour ce livre.</div>
          ) : (
            <div className="ld-list">
              {derniersEmprunts.map((e) => (
                <div key={e.id} className="ld-item">
                  <div className="ld-item-main">
                    <div className="ld-item-title">{e.utilisateur?.nom || "Utilisateur"}</div>
                    <div className="ld-item-sub">{e.utilisateur?.email || "—"}</div>
                  </div>
                  <div className="ld-item-meta">
                    <span>{formatDateFR(e.dateEmprunt) || "—"}</span>
                    <span className={`ld-pill ld-pill-${e.statut}`}>{e.statut}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ld-bloc">
          <div className="ld-bloc-titre">Réservations récentes</div>
          {dernieresReservations.length === 0 ? (
            <div className="ld-empty">Aucune réservation pour ce livre.</div>
          ) : (
            <div className="ld-list">
              {dernieresReservations.map((r) => (
                <div key={r.id} className="ld-item">
                  <div className="ld-item-main">
                    <div className="ld-item-title">{r.utilisateur?.nom || "Utilisateur"}</div>
                    <div className="ld-item-sub">{r.utilisateur?.email || "—"}</div>
                  </div>
                  <div className="ld-item-meta">
                    <span>{formatDateFR(r.date) || "—"}</span>
                    <span className={`ld-pill ld-pill-${r.statut}`}>{r.statut}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ titre, valeur, couleur, icone }) {
  return (
    <div className={`ld-stat ld-stat-${couleur}`}>
      <div className="ld-stat-texte">
        <div className="ld-stat-titre">{titre}</div>
        <div className="ld-stat-valeur">{valeur}</div>
      </div>
      <div className="ld-stat-icone">
        <i className={`bi ${icone}`} />
      </div>
    </div>
  );
}
