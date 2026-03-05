import { useMemo } from "react";
import "../styles/emprunts.css";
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
    case "retard":
      return { type: "danger", action: "est en retard sur" };
    case "actif":
      return { type: "info", action: "a emprunté" };
    case "retourne":
      return { type: "success", action: "a retourné" };
    case "prolonge":
      return { type: "warning", action: "a prolongé" };
    case "demande_prolongation":
      return { type: "warning", action: "a demandé une prolongation pour" };
    case "en_attente":
    case "en_attente_livraison":
    case "en_livraison":
      return { type: "warning", action: "attend validation pour" };
    default:
      return { type: "muted", action: "a mis à jour" };
  }
}

export default function Emprunts() {
  const navigation = useNavigate();
  const { emprunts: empruntsStore, settings: settingsStore, utilisateurs: utilisateursStore, livres: livresStore } = useDataStore();
  const { data: emprunts } = empruntsStore;
  const { data: settings } = settingsStore;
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
    const total = emprunts.length;
    const actifs = emprunts.filter((e) => e.statut === "actif").length;
    const retards = emprunts.filter((e) => e.statut === "retard").length;
    const retournes = emprunts.filter((e) => e.statut === "retourne").length;
    return { total, actifs, retards, retournes };
  }, [emprunts]);

  const cartes = useMemo(() => ([
    { titre: "Total emprunts", valeur: stats.total, couleur: "bleu", icone: "bi-journal-bookmark" },
    { titre: "Actifs", valeur: stats.actifs, couleur: "vert", icone: "bi-check2-circle" },
    { titre: "En retard", valeur: stats.retards, couleur: "rouge", icone: "bi-exclamation-circle" },
    { titre: "Retournés", valeur: stats.retournes, couleur: "gris", icone: "bi-arrow-repeat" }
  ]), [stats]);

  const ancreSemaine = useMemo(() => {
    const timestamps = [];
    emprunts.forEach((e) => {
      const raw = e.dateEmprunt || e.dateDemande || e.created_at || e.createdAt;
      const ts = raw ? new Date(raw).getTime() : NaN;
      if (!Number.isNaN(ts)) timestamps.push(ts);
    });
    if (!timestamps.length) return new Date();
    return new Date(Math.max(...timestamps));
  }, [emprunts]);

  const empruntsParSemaine = useMemo(() => {
    const days = weekDays(ancreSemaine);
    const map = new Map(days.map((d) => [toISODateString(d), 0]));
    emprunts.forEach((e) => {
      const key = toISODateString(e.dateEmprunt || e.dateDemande || e.created_at || e.createdAt);
      if (map.has(key)) map.set(key, (map.get(key) || 0) + 1);
    });
    return days.map((d) => ({
      jour: d.toLocaleDateString("fr-FR", { weekday: "short" }),
      valeur: map.get(toISODateString(d)) || 0
    }));
  }, [emprunts, ancreSemaine]);

  const empruntsParSemaineAffiches = empruntsParSemaine;

  const topLivres = useMemo(() => {
    const counts = new Map();
    emprunts.forEach((e) => {
      const titre = e.livre?.titre || "—";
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
  }, [emprunts, livreByTitre, livres]);

  const alertes = useMemo(() => {
    const items = [];
    const demandesNonValidees = emprunts.filter(
      (e) => e.statut === "en_attente" || e.statut === "en_attente_livraison"
    ).length;
    const demandesProlongation = emprunts.filter((e) => e.statut === "demande_prolongation").length;
    const now = new Date();
    const retoursProches = emprunts.filter((e) => {
      if (!e.retourPrevu || e.statut !== "actif") return false;
      const diffMs = new Date(e.retourPrevu).getTime() - now.getTime();
      const diffJours = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      return diffJours >= 0 && diffJours <= 2;
    }).length;

    if (stats.retards > 0) {
      items.push({
        type: "danger",
        icone: "bi-exclamation-triangle",
        titre: `${stats.retards} emprunt(s) en retard`,
        detail: "Relancer les utilisateurs concernés"
      });
    }
    if (demandesNonValidees > 0) {
      items.push({
        type: "warning",
        icone: "bi-patch-exclamation",
        titre: `${demandesNonValidees} demande(s) d'emprunt non validée(s)`,
        detail: "Saisir le code de retrait puis valider"
      });
    }
    if (demandesProlongation > 0) {
      items.push({
        type: "warning",
        icone: "bi-clock-history",
        titre: `${demandesProlongation} demande(s) de prolongation en attente`,
        detail: "Traiter depuis Gestion des emprunts"
      });
    }
    if (retoursProches > 0) {
      items.push({
        type: "info",
        icone: "bi-calendar2-check",
        titre: `${retoursProches} retour(s) proche(s)`,
        detail: "Échéance dans les 48h"
      });
    }
    if (items.length === 0) {
      items.push({
        type: "info",
        icone: "bi-check2-circle",
        titre: "Aucune alerte",
        detail: "Les emprunts sont stables"
      });
    }
    return items;
  }, [stats, emprunts]);

  const activites = useMemo(() => {
    return emprunts
      .slice()
      .sort((a, b) =>
        String(b.dateDemande || b.dateEmprunt || b.created_at || b.createdAt || "").localeCompare(
          String(a.dateDemande || a.dateEmprunt || a.created_at || a.createdAt || "")
        )
      )
      .slice(0, 5)
      .map((e) => {
        const meta = getActivityMeta(e.statut);
        return {
        photo: avatarSrc(e.utilisateur?.photo),
        nom: e.utilisateur?.nom || "Utilisateur",
        userId: e.utilisateur?.id || utilisateurByEmail.get((e.utilisateur?.email || "").toLowerCase()) || null,
        action: meta.action,
        type: meta.type,
        objet: e.livre?.titre || "Livre",
        livreId: e.livre?.id || livreByTitre.get((e.livre?.titre || "").toLowerCase()) || null,
        moment: formatDateFR(e.dateDemande || e.dateEmprunt) || "—"
        };
      });
  }, [emprunts, livreByTitre, utilisateurByEmail]);

  const maxTop = Math.max(1, ...topLivres.map((x) => x.nombre));
  const maxGraph = Math.max(1, ...empruntsParSemaineAffiches.map((x) => x.valeur));

  return (
    <div className="emp emp-nouveau">
      <div className="emp-hero">
        <div className="emp-hero-gauche">
          <div className="emp-eyebrow">Bibliothèque numérique</div>
          <h2 className="emp-titre">Emprunts</h2>
          <div className="emp-sous-titre">
            Durée standard : <strong>{settings?.systeme?.emprunts?.dureeJours || 14} jours</strong>
          </div>
        </div>
        <div className="emp-hero-actions">
          <button
            type="button"
            className="emp-btn emp-btn-principal"
            onClick={() => navigation("/emprunts/gestion")}
          >
            <i className="bi bi-gear" />
            <span>Gérer les emprunts</span>
          </button>
        </div>
      </div>

      <div className="emp-stats">
        {cartes.map((c, idx) => (
          <div key={idx} className={`emp-stat emp-stat-${c.couleur}`}>
            <div className="emp-stat-icone">
              <i className={`bi ${c.icone}`} />
            </div>
            <div className="emp-stat-texte">
              <div className="emp-stat-titre">{c.titre}</div>
              <div className="emp-stat-valeur">{c.valeur}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="emp-panels">
        <div className="emp-panel">
          <div className="emp-panel-entete">
            <div className="emp-panel-titre">Emprunts par semaine</div>
            <div className="emp-panel-sous">Tendance globale</div>
          </div>
          <div className="emp-graph">
            {empruntsParSemaineAffiches.map((p, idx) => {
              const hauteur = maxGraph === 0 ? 0 : Math.round((p.valeur / maxGraph) * 100);
              return (
                <div key={idx} className="emp-graph-col">
                  <div className="emp-graph-barre" style={{ height: `${hauteur}%` }} />
                  <div className="emp-graph-label">{p.jour}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="emp-panel emp-panel-liste">
          <div className="emp-panel-entete">
            <div className="emp-panel-titre">Livres les plus empruntés</div>
            <div className="emp-panel-sous">Top 4 cette semaine</div>
          </div>
          <div className="emp-top">
            {topLivres.map((l, idx) => {
              const largeur = maxTop === 0 ? 0 : Math.round((l.nombre / maxTop) * 100);
              return (
                <div key={idx} className={`emp-top-ligne emp-top-ligne-${idx % 4}`}>
                  <img
                    className="emp-top-img"
                    src={l.image}
                    alt={l.titre}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_BOOK_COVER_ICON;
                    }}
                  />
                  <div className="emp-top-texte">
                    <div className="emp-top-titre">
                      {l.livreId ? (
                        <Link className="emp-link" to={`/livres/${l.livreId}`}>{l.titre}</Link>
                      ) : (
                        l.titre
                      )}
                    </div>
                    <div className="emp-top-barre-zone">
                      <div className="emp-top-barre" style={{ width: `${largeur}%` }} />
                    </div>
                  </div>
                  <div className="emp-top-nombre">{l.nombre}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="emp-panels">
        <div className="emp-panel emp-panel-alertes">
          <div className="emp-panel-entete">
            <div className="emp-panel-titre">Alertes</div>
            <div className="emp-panel-sous">À traiter en priorité</div>
          </div>
          <div className="emp-alertes">
            {alertes.map((a, idx) => (
              <div key={idx} className={`emp-alerte emp-alerte-${a.type}`}>
                <div className="emp-alerte-icone">
                  <i className={`bi ${a.icone}`} />
                </div>
                <div className="emp-alerte-texte">
                  <div className="emp-alerte-titre">{a.titre}</div>
                  <div className="emp-alerte-detail">{a.detail}</div>
                </div>
                <div className="emp-alerte-fleche">
                  <i className="bi bi-chevron-right" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="emp-panel emp-panel-activites">
          <div className="emp-panel-entete">
            <div className="emp-panel-titre">Activités récentes</div>
            <div className="emp-panel-sous">Derniers mouvements</div>
          </div>
          <div className="emp-activites">
            {activites.map((x, idx) => (
              <div key={idx} className={`emp-activite emp-activite-${x.type}`}>
                <img
                  className="emp-activite-photo"
                  src={avatarSrc(x.photo)}
                  alt={x.nom}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DEFAULT_AVATAR_ICON;
                  }}
                />
                <div className="emp-activite-texte">
                  <div className="emp-activite-ligne">
                    {x.userId ? <Link className="emp-link" to={`/utilisateurs/${x.userId}`}><strong>{x.nom}</strong></Link> : <strong>{x.nom}</strong>} {x.action}{" "}
                    {x.objet ? (
                      x.livreId ? (
                        <Link className={`emp-link emp-activite-objet emp-activite-objet-${x.type}`} to={`/livres/${x.livreId}`}>
                          "{x.objet}"
                        </Link>
                      ) : (
                        <span className={`emp-activite-objet emp-activite-objet-${x.type}`}>"{x.objet}"</span>
                      )
                    ) : null}
                  </div>
                  <div className="emp-activite-moment">{x.moment}</div>
                </div>

                <button
                  className="emp-btn-icone"
                  type="button"
                  title="Gérer les emprunts"
                  onClick={() => navigation("/emprunts/gestion")}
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

