import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "../styles/utilisateur-details.css";
import { useDataStore } from "../context/DataContext";
import { formatDateFR } from "../utils/date";
import { DEFAULT_AVATAR_ICON, avatarSrc } from "../utils/avatar";

function normalizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    nom: u.nom,
    email: u.email,
    role: u.role,
    statut: u.statut,
    photo: u.photo,
    telephone: u.telephone || "",
    dateInscription: u.dateInscription || u.created_at || ""
  };
}

export default function UtilisateurDetails() {
  const { id } = useParams();
  const navigation = useNavigate();
  const { utilisateurs, emprunts, reservations } = useDataStore();
  const { data: users } = utilisateurs;
  const { data: empruntsData } = emprunts;
  const { data: reservationsData } = reservations;

  const user = useMemo(() => {
    const found = (users || []).find((u) => String(u.id) === String(id));
    return normalizeUser(found);
  }, [users, id]);

  const stats = useMemo(() => {
    if (!user) return { empruntsActifs: 0, reservationsActives: 0, empruntsTotal: 0, reservationsTotal: 0 };
    const email = (user.email || "").toLowerCase();
    const empruntsUser = (empruntsData || []).filter(
      (e) => (e.utilisateur?.email || "").toLowerCase() === email
    );
    const reservationsUser = (reservationsData || []).filter(
      (r) => (r.utilisateur?.email || "").toLowerCase() === email
    );
    const empruntsActifs = empruntsUser.filter((e) => e.statut !== "retourne").length;
    const reservationsActives = reservationsUser.filter(
      (r) => r.statut === "active" || r.statut === "notifiee"
    ).length;
    return {
      empruntsActifs,
      reservationsActives,
      empruntsTotal: empruntsUser.length,
      reservationsTotal: reservationsUser.length
    };
  }, [user, empruntsData, reservationsData]);

  const derniersEmprunts = useMemo(() => {
    if (!user) return [];
    const email = (user.email || "").toLowerCase();
    return (empruntsData || [])
      .filter((e) => (e.utilisateur?.email || "").toLowerCase() === email)
      .slice()
      .sort((a, b) => String(b.dateEmprunt || "").localeCompare(String(a.dateEmprunt || "")))
      .slice(0, 6);
  }, [user, empruntsData]);

  const dernieresReservations = useMemo(() => {
    if (!user) return [];
    const email = (user.email || "").toLowerCase();
    return (reservationsData || [])
      .filter((r) => (r.utilisateur?.email || "").toLowerCase() === email)
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 6);
  }, [user, reservationsData]);

  if (!user) {
    return (
      <div className="user-details">
        <div className="user-details-entete">
          <div>
            <h2 className="user-details-titre">Utilisateur introuvable</h2>
            <div className="user-details-sous">Le compte demandé n'existe pas.</div>
          </div>
          <Link to="/utilisateurs" className="ud-btn ud-btn-secondaire">
            <i className="bi bi-arrow-left" />
            <span>Retour</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="user-details">
      <div className="user-details-entete">
        <div>
          <h2 className="user-details-titre">Détails utilisateur</h2>
          <div className="user-details-sous">Profil, emprunts et réservations</div>
        </div>
        <Link to="/utilisateurs" className="ud-btn ud-btn-secondaire">
          <i className="bi bi-arrow-left" />
          <span>Retour</span>
        </Link>
      </div>

      <div className="ud-hero">
        <img
          className="ud-photo"
          src={avatarSrc(user.photo)}
          alt={user.nom}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = DEFAULT_AVATAR_ICON;
          }}
        />
        <div className="ud-hero-info">
          <div className="ud-badges">
            <span className="ud-badge ud-badge-role">{user.role || "Lecteur"}</span>
            <span className={`ud-badge ud-badge-statut ${user.statut === "Bloqué" ? "bloque" : "actif"}`}>
              {user.statut || "Actif"}
            </span>
          </div>
          <h3 className="ud-nom">{user.nom}</h3>
          <div className="ud-email">{user.email}</div>
          <div className="ud-meta">
            <div><span>Téléphone:</span> {user.telephone || "—"}</div>
            <div><span>Inscription:</span> {formatDateFR(user.dateInscription) || "—"}</div>
          </div>
          <div className="ud-actions">
            <button className="ud-btn ud-btn-principal" type="button" onClick={() => navigation(`/emprunts/gestion?userId=${user.id}`)}>
              <i className="bi bi-journal-arrow-up" />
              <span>Créer un emprunt</span>
            </button>
            <button className="ud-btn ud-btn-secondaire" type="button" onClick={() => navigation(`/reservations/gestion?userId=${user.id}`)}>
              <i className="bi bi-calendar2-check" />
              <span>Créer une réservation</span>
            </button>
          </div>
        </div>
      </div>

      <div className="ud-stats">
        <StatCard titre="Emprunts actifs" valeur={stats.empruntsActifs} couleur="bleu" icone="bi-journal-check" />
        <StatCard titre="Réservations actives" valeur={stats.reservationsActives} couleur="orange" icone="bi-bell" />
        <StatCard titre="Total emprunts" valeur={stats.empruntsTotal} couleur="vert" icone="bi-collection" />
        <StatCard titre="Total réservations" valeur={stats.reservationsTotal} couleur="rouge" icone="bi-bookmark" />
      </div>

      <div className="ud-blocs">
        <div className="ud-bloc">
          <div className="ud-bloc-titre">Emprunts récents</div>
          {derniersEmprunts.length === 0 ? (
            <div className="ud-empty">Aucun emprunt pour cet utilisateur.</div>
          ) : (
            <div className="ud-list">
              {derniersEmprunts.map((e) => (
                <div key={e.id} className="ud-item">
                  <div className="ud-item-main">
                    <div className="ud-item-title">{e.livre?.titre || "Livre"}</div>
                    <div className="ud-item-sub">{e.livre?.categorie || "—"}</div>
                  </div>
                  <div className="ud-item-meta">
                    <span>{formatDateFR(e.dateEmprunt) || "—"}</span>
                    <span className={`ud-pill ud-pill-${e.statut}`}>{e.statut}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ud-bloc">
          <div className="ud-bloc-titre">Réservations récentes</div>
          {dernieresReservations.length === 0 ? (
            <div className="ud-empty">Aucune réservation pour cet utilisateur.</div>
          ) : (
            <div className="ud-list">
              {dernieresReservations.map((r) => (
                <div key={r.id} className="ud-item">
                  <div className="ud-item-main">
                    <div className="ud-item-title">{r.livre?.titre || "Livre"}</div>
                    <div className="ud-item-sub">{r.livre?.categorie || "—"}</div>
                  </div>
                  <div className="ud-item-meta">
                    <span>{formatDateFR(r.date) || "—"}</span>
                    <span className={`ud-pill ud-pill-${r.statut}`}>{r.statut}</span>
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
    <div className={`ud-stat ud-stat-${couleur}`}>
      <div className="ud-stat-texte">
        <div className="ud-stat-titre">{titre}</div>
        <div className="ud-stat-valeur">{valeur}</div>
      </div>
      <div className="ud-stat-icone">
        <i className={`bi ${icone}`} />
      </div>
    </div>
  );
}
