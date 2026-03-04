import { useMemo } from "react";
import "../styles/reservations.css";
import { Link, useNavigate } from "react-router-dom";
import { useDataStore } from "../context/DataContext";
import { formatDateFR } from "../utils/date";
import { DEFAULT_AVATAR_ICON, avatarSrc } from "../utils/avatar";
import { DEFAULT_BOOK_COVER_ICON } from "../utils/bookCover";

function toISODateString(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function weekDays(anchorDate = new Date()) {
  const out = [];
  const base = new Date(anchorDate);
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    out.push(d);
  }
  return out;
}

function getActivityMeta(statut) {
  switch (statut) {
    case "active":
      return { type: "info", action: "a réservé" };
    case "notifiee":
      return { type: "warning", action: "a été notifié pour" };
    case "expiree":
      return { type: "danger", action: "a laissé expirer" };
    case "terminee":
      return { type: "success", action: "a finalisé" };
    default:
      return { type: "muted", action: "a mis à jour" };
  }
}

export default function Reservations() {
  const navigation = useNavigate();
  const { reservations: reservationsStore, utilisateurs: utilisateursStore, livres: livresStore } = useDataStore();
  const { data: reservations } = reservationsStore;
  const { data: utilisateurs } = utilisateursStore;
  const { data: livres } = livresStore;
  const utilisateurByEmail = useMemo(() => {
    const map = new Map();
    (utilisateurs || []).forEach((u) => {
      const email = (u.email || "").toLowerCase();
      if (email) map.set(email, u.id);
    });
    return map;
  }, [utilisateurs]);
  const livreByTitre = useMemo(() => {
    const map = new Map();
    (livres || []).forEach((l) => {
      const titre = (l.titre || "").toLowerCase();
      if (titre) map.set(titre, l.id);
    });
    return map;
  }, [livres]);

  const stats = useMemo(() => {
    const total = reservations.length;
    const actives = reservations.filter((r) => r.statut === "active").length;
    const notifiees = reservations.filter((r) => r.statut === "notifiee").length;
    const expirees = reservations.filter((r) => r.statut === "expiree").length;
    return { total, actives, notifiees, expirees };
  }, [reservations]);

  const cartes = useMemo(() => ([
    { titre: "Total réservations", valeur: stats.total, couleur: "bleu", icone: "bi-calendar2-check" },
    { titre: "Actives", valeur: stats.actives, couleur: "vert", icone: "bi-check2-circle" },
    { titre: "Notifiées", valeur: stats.notifiees, couleur: "orange", icone: "bi-bell" },
    { titre: "Expirées", valeur: stats.expirees, couleur: "gris", icone: "bi-x-circle" }
  ]), [stats]);

  const ancreSemaine = useMemo(() => {
    const timestamps = [];
    reservations.forEach((r) => {
      const raw = r.date || r.dateReservation || r.created_at || r.createdAt;
      const ts = raw ? new Date(raw).getTime() : NaN;
      if (!Number.isNaN(ts)) timestamps.push(ts);
    });
    if (!timestamps.length) return new Date();
    return new Date(Math.max(...timestamps));
  }, [reservations]);

  const reservationsParSemaine = useMemo(() => {
    const days = weekDays(ancreSemaine);
    const map = new Map(days.map((d) => [toISODateString(d), 0]));
    reservations.forEach((r) => {
      const key = toISODateString(r.date || r.dateReservation || r.created_at || r.createdAt);
      if (map.has(key)) map.set(key, (map.get(key) || 0) + 1);
    });
    return days.map((d) => ({
      jour: d.toLocaleDateString("fr-FR", { weekday: "short" }),
      valeur: map.get(toISODateString(d)) || 0
    }));
  }, [reservations, ancreSemaine]);

  const reservationsParSemaineAffichees = reservationsParSemaine;

  const topLivres = useMemo(() => {
    const counts = new Map();
    reservations.forEach((r) => {
      const titre = r.livre?.titre || "—";
      counts.set(titre, (counts.get(titre) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([titre, nombre]) => {
        const livre = (livres || []).find(
          (item) => String(item.titre || "").toLowerCase() === String(titre || "").toLowerCase()
        );
        return {
        titre,
        nombre,
        livreId: livreByTitre.get(String(titre || "").toLowerCase()) || null,
        image: livre?.couverture || livre?.image || null
        };
      })
      .sort((a, b) => b.nombre - a.nombre)
      .slice(0, 4);
  }, [reservations, livreByTitre, livres]);

  const alertes = useMemo(() => {
    const items = [];
    const filesEnAttente = reservations.filter((r) => Number(r.file || 0) > 1).length;
    if (stats.expirees > 0) {
      items.push({
        type: "danger",
        icone: "bi-exclamation-triangle",
        titre: `${stats.expirees} réservation(s) expirée(s)`,
        detail: "Pense à nettoyer ou relancer"
      });
    }
    if (stats.notifiees > 0) {
      items.push({
        type: "warning",
        icone: "bi-bell",
        titre: `${stats.notifiees} réservation(s) notifiée(s)`,
        detail: "En attente de retrait"
      });
    }
    if (filesEnAttente > 0) {
      items.push({
        type: "info",
        icone: "bi-people",
        titre: `${filesEnAttente} réservation(s) en file d'attente`,
        detail: "Prioriser selon l'ordre de file"
      });
    }
    if (items.length === 0) {
      items.push({
        type: "info",
        icone: "bi-check2-circle",
        titre: "Aucune alerte",
        detail: "Les réservations sont stables"
      });
    }
    return items;
  }, [stats, reservations]);

  const activites = useMemo(() => {
    return reservations
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 5)
      .map((r) => {
        const meta = getActivityMeta(r.statut);
        return {
        photo: avatarSrc(r.utilisateur?.photo),
        nom: r.utilisateur?.nom || "Utilisateur",
        userId: r.utilisateur?.id || utilisateurByEmail.get((r.utilisateur?.email || "").toLowerCase()) || null,
        action: meta.action,
        type: meta.type,
        objet: r.livre?.titre || "Livre",
        livreId: r.livre?.id || livreByTitre.get((r.livre?.titre || "").toLowerCase()) || null,
        moment: formatDateFR(r.date) || "—"
        };
      });
  }, [reservations, livreByTitre, utilisateurByEmail]);

  const maxTop = Math.max(1, ...topLivres.map((x) => x.nombre));
  const maxGraph = Math.max(1, ...reservationsParSemaineAffichees.map((x) => x.valeur));

  return (
    <div className="res res-nouveau">
      <div className="res-hero">
        <div className="res-hero-gauche">
          <div className="res-eyebrow">Bibliothèque numérique</div>
          <h2 className="res-titre">Réservations</h2>
          <div className="res-sous-titre">Suivi et gestion des demandes</div>
        </div>
        <div className="res-hero-actions">
          <button
            type="button"
            className="res-btn res-btn-principal"
            onClick={() => navigation("/reservations/gestion")}
          >
            <i className="bi bi-gear" />
            <span>Gérer les réservations</span>
          </button>
        </div>
      </div>

      <div className="res-stats">
        {cartes.map((c, idx) => (
          <div key={idx} className={`res-stat res-stat-${c.couleur}`}>
            <div className="res-stat-icone">
              <i className={`bi ${c.icone}`} />
            </div>
            <div className="res-stat-texte">
              <div className="res-stat-titre">{c.titre}</div>
              <div className="res-stat-valeur">{c.valeur}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="res-panels">
        <div className="res-panel">
          <div className="res-panel-entete">
            <div className="res-panel-titre">Réservations par semaine</div>
            <div className="res-panel-sous">Tendance globale</div>
          </div>
          <div className="res-graph">
            {reservationsParSemaineAffichees.map((p, idx) => {
              const hauteur = maxGraph === 0 ? 0 : Math.round((p.valeur / maxGraph) * 100);
              return (
                <div key={idx} className="res-graph-col">
                  <div className="res-graph-barre" style={{ height: `${hauteur}%` }} />
                  <div className="res-graph-label">{p.jour}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="res-panel res-panel-liste">
          <div className="res-panel-entete">
            <div className="res-panel-titre">Livres les plus réservés</div>
            <div className="res-panel-sous">Top 4 cette semaine</div>
          </div>
          <div className="res-top">
            {topLivres.map((l, idx) => {
              const largeur = maxTop === 0 ? 0 : Math.round((l.nombre / maxTop) * 100);
              return (
                <div key={idx} className={`res-top-ligne res-top-ligne-${idx % 4}`}>
                  <img
                    className="res-top-img"
                    src={l.image}
                    alt={l.titre}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_BOOK_COVER_ICON;
                    }}
                  />
                  <div className="res-top-texte">
                    <div className="res-top-titre">
                      {l.livreId ? (
                        <Link className="res-link" to={`/livres/${l.livreId}`}>{l.titre}</Link>
                      ) : (
                        l.titre
                      )}
                    </div>
                    <div className="res-top-barre-zone">
                      <div className="res-top-barre" style={{ width: `${largeur}%` }} />
                    </div>
                  </div>
                  <div className="res-top-nombre">{l.nombre}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="res-panels">
        <div className="res-panel res-panel-alertes">
          <div className="res-panel-entete">
            <div className="res-panel-titre">Alertes</div>
            <div className="res-panel-sous">À traiter en priorité</div>
          </div>
          <div className="res-alertes">
            {alertes.map((a, idx) => (
              <div key={idx} className={`res-alerte res-alerte-${a.type}`}>
                <div className="res-alerte-icone">
                  <i className={`bi ${a.icone}`} />
                </div>
                <div className="res-alerte-texte">
                  <div className="res-alerte-titre">{a.titre}</div>
                  <div className="res-alerte-detail">{a.detail}</div>
                </div>
                <div className="res-alerte-fleche">
                  <i className="bi bi-chevron-right" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="res-panel res-panel-activites">
          <div className="res-panel-entete">
            <div className="res-panel-titre">Activités récentes</div>
            <div className="res-panel-sous">Derniers mouvements</div>
          </div>
          <div className="res-activites">
            {activites.map((x, idx) => (
              <div key={idx} className={`res-activite res-activite-${x.type}`}>
                <img
                  className="res-activite-photo"
                  src={avatarSrc(x.photo)}
                  alt={x.nom}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DEFAULT_AVATAR_ICON;
                  }}
                />
                <div className="res-activite-texte">
                  <div className="res-activite-ligne">
                    {x.userId ? <Link className="res-link" to={`/utilisateurs/${x.userId}`}><strong>{x.nom}</strong></Link> : <strong>{x.nom}</strong>} {x.action}{" "}
                    {x.objet ? (
                      x.livreId ? (
                        <Link className={`res-link res-activite-objet res-activite-objet-${x.type}`} to={`/livres/${x.livreId}`}>
                          "{x.objet}"
                        </Link>
                      ) : (
                        <span className={`res-activite-objet res-activite-objet-${x.type}`}>"{x.objet}"</span>
                      )
                    ) : null}
                  </div>
                  <div className="res-activite-moment">{x.moment}</div>
                </div>

                <button
                  className="res-btn-icone"
                  type="button"
                  title="Gérer les réservations"
                  onClick={() => navigation("/reservations/gestion")}
                >
                  <i className="bi bi-three-dots" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

