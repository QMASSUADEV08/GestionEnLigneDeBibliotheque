import { useMemo } from "react";
import "../styles/tableauDeBord.css";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler
} from "chart.js";
import { Line } from "react-chartjs-2";
import { useDataStore } from "../context/DataContext";
import { Link, useNavigate } from "react-router-dom";
import { DEFAULT_AVATAR_ICON, avatarSrc } from "../utils/avatar";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

function toISODateString(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function weekDays() {
  const out = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d);
  }
  return out;
}

function getDashboardActivityMeta(source, statut) {
  if (source === "emprunt") {
    switch (statut) {
      case "retard":
        return { type: "danger", action: "est en retard sur" };
      case "actif":
        return { type: "info", action: "a emprunté" };
      case "retourne":
        return { type: "success", action: "a retourné" };
      case "prolonge":
        return { type: "warning", action: "a prolongé" };
      default:
        return { type: "muted", action: "a mis à jour" };
    }
  }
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

export default function TableauDeBord() {
  const navigate = useNavigate();
  const { livres, utilisateurs, emprunts, reservations } = useDataStore();
  const livresData = useMemo(() => livres.data || [], [livres.data]);
  const utilisateursData = useMemo(() => utilisateurs.data || [], [utilisateurs.data]);
  const empruntsData = useMemo(() => emprunts.data || [], [emprunts.data]);
  const reservationsData = useMemo(() => reservations.data || [], [reservations.data]);
  const utilisateurByEmail = useMemo(() => {
    const map = new Map();
    (utilisateursData || []).forEach((u) => {
      const email = (u.email || "").toLowerCase();
      if (email) map.set(email, u.id);
    });
    return map;
  }, [utilisateursData]);
  const livreByTitre = useMemo(() => {
    const map = new Map();
    (livresData || []).forEach((l) => {
      const titre = (l.titre || "").toLowerCase();
      if (titre) map.set(titre, l.id);
    });
    return map;
  }, [livresData]);

  const actionsRapides = [
    { libelle: "Ajouter livre", icone: "bi-plus-circle", type: "principal", path: "/livres" },
    { libelle: "Ajouter utilisateur", icone: "bi-person-plus", type: "secondaire", path: "/utilisateurs" },
    { libelle: "Nouvel emprunt", icone: "bi-journal-arrow-up", type: "secondaire", path: "/emprunts/gestion" }
  ];

  const cartes = useMemo(() => {
    const actifs = empruntsData.filter((e) => e.statut === "actif").length;
    const retards = empruntsData.filter((e) => e.statut === "retard").length;
    const reservationsActives = reservationsData.filter((r) => r.statut === "active").length;
    return [
      { titre: "Livres", valeur: livresData.length, couleur: "bleu", icone: "bi-book" },
      { titre: "Utilisateurs", valeur: utilisateursData.length, couleur: "vert", icone: "bi-people" },
      { titre: "Emprunts actifs", valeur: actifs, couleur: "orange", icone: "bi-journal-check" },
      { titre: "Retards", valeur: retards || reservationsActives, couleur: "rouge", icone: "bi-exclamation-circle" }
    ];
  }, [livresData, utilisateursData, empruntsData, reservationsData]);

  const graphiqueEmprunts = useMemo(() => {
    const days = weekDays();
    const map = new Map(days.map((d) => [toISODateString(d), 0]));
    empruntsData.forEach((e) => {
      const key = toISODateString(e.dateEmprunt);
      if (map.has(key)) map.set(key, (map.get(key) || 0) + 1);
    });
    return {
      jours: days.map((d) => d.toLocaleDateString("fr-FR", { weekday: "short" })),
      valeurs: days.map((d) => map.get(toISODateString(d)) || 0),
      libelle: "Emprunts"
    };
  }, [empruntsData]);

  const topLivres = useMemo(() => {
    const counts = new Map();
    empruntsData.forEach((e) => {
      const titre = e.livre?.titre || "—";
      counts.set(titre, (counts.get(titre) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([titre, nombre]) => ({
        titre,
        nombre,
        livreId: livreByTitre.get(String(titre || "").toLowerCase()) || null
      }))
      .sort((a, b) => b.nombre - a.nombre)
      .slice(0, 5);
  }, [empruntsData, livreByTitre]);

  const alertes = useMemo(() => {
    const items = [];
    const ruptures = livresData.filter((l) => (l.stockDisponible ?? l.stock_disponible ?? 0) === 0).length;
    const retards = empruntsData.filter((e) => e.statut === "retard").length;
    const demandesNonValidees = empruntsData.filter(
      (e) => e.statut === "en_attente" || e.statut === "en_attente_livraison"
    ).length;
    if (ruptures > 0) {
      items.push({
        type: "danger",
        icone: "bi-slash-circle",
        titre: `${ruptures} ruptures détectées`,
        detail: "Vérifie le stock"
      });
    }
    if (retards > 0) {
      items.push({
        type: "warning",
        icone: "bi-exclamation-circle",
        titre: `${retards} emprunt(s) en retard`,
        detail: "Relancer les utilisateurs"
      });
    }
    if (demandesNonValidees > 0) {
      items.push({
        type: "warning",
        icone: "bi-patch-exclamation",
        titre: `${demandesNonValidees} demande(s) d'emprunt non validée(s)`,
        detail: "Traiter les codes de retrait"
      });
    }
    if (items.length === 0) {
      items.push({
        type: "info",
        icone: "bi-check2-circle",
        titre: "Aucune alerte",
        detail: "Tout est stable"
      });
    }
    return items;
  }, [livresData, empruntsData]);

  const activites = useMemo(() => {
    const empruntsAct = empruntsData.map((e) => ({
      date: e.dateEmprunt || "",
      statut: e.statut,
      source: "emprunt",
      nom: e.utilisateur?.nom || "Utilisateur",
      userId: e.utilisateur?.id || utilisateurByEmail.get((e.utilisateur?.email || "").toLowerCase()) || null,
      objet: e.livre?.titre || "Livre",
      livreId: e.livre?.id || livreByTitre.get((e.livre?.titre || "").toLowerCase()) || null,
      photo: avatarSrc(e.utilisateur?.photo)
    }));
    const resAct = reservationsData.map((r) => ({
      date: r.date || "",
      statut: r.statut,
      source: "reservation",
      nom: r.utilisateur?.nom || "Utilisateur",
      userId: r.utilisateur?.id || utilisateurByEmail.get((r.utilisateur?.email || "").toLowerCase()) || null,
      objet: r.livre?.titre || "Livre",
      livreId: r.livre?.id || livreByTitre.get((r.livre?.titre || "").toLowerCase()) || null,
      photo: avatarSrc(r.utilisateur?.photo)
    }));
    return [...empruntsAct, ...resAct]
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 6)
      .map((x) => {
        const meta = getDashboardActivityMeta(x.source, x.statut);
        return { ...x, action: meta.action, type: meta.type, moment: x.date || "—" };
      });
  }, [empruntsData, reservationsData, livreByTitre, utilisateurByEmail]);

  const maxTop = Math.max(1, ...topLivres.map((x) => x.nombre));

  const donneesGraphe = {
    labels: graphiqueEmprunts.jours,
    datasets: [
      {
        label: graphiqueEmprunts.libelle,
        data: graphiqueEmprunts.valeurs,
        tension: 0.35,
        fill: true,
        borderWidth: 2,
        borderColor: "#d62828",
        backgroundColor: "rgba(214, 40, 40, 0.18)",
        pointBackgroundColor: "#d62828",
        pointBorderColor: "#d62828"
      }
    ]
  };

  const optionsGraphe = {
    responsive: true,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: "rgba(17, 24, 39, 0.06)" }, ticks: { precision: 0 } }
    }
  };

  return (
    <div className="tdb">
      {/* Entête */}
      <div className="tdb-entete">
        <h2 className="tdb-titre">Dashboard</h2>

        <div className="tdb-actions">
          {actionsRapides.map((btn, i) => (
            <button
              key={i}
              type="button"
              className={`tdb-btn ${btn.type === "principal" ? "tdb-btn-principal" : "tdb-btn-secondaire"}`}
              onClick={() => navigate(btn.path)}
            >
              <i className={`bi ${btn.icone}`} />
              <span>{btn.libelle}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Cartes statistiques */}
      <div className="tdb-cartes">
        {cartes.map((c, i) => (
          <div key={i} className={`tdb-carte tdb-carte-${c.couleur}`}>
            <div className="tdb-carte-bande" />
            <div className="tdb-carte-contenu">
              <div className="tdb-carte-texte">
                <div className="tdb-carte-titre">{c.titre}</div>
                <div className="tdb-carte-valeur">{c.valeur}</div>
              </div>
              <div className="tdb-carte-icone">
                <i className={`bi ${c.icone}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Graph + Top */}
      <div className="tdb-grille-2">
        <div className="tdb-bloc">
          <div className="tdb-bloc-entete">
            <div className="tdb-bloc-titre">Emprunts par semaine</div>
          </div>

          <div className="tdb-graphe-zone">
            <Line data={donneesGraphe} options={optionsGraphe} />
          </div>
        </div>

        <div className="tdb-bloc">
          <div className="tdb-bloc-titre">Livres les plus empruntés</div>

          <div className="tdb-top">
            {topLivres.map((l, idx) => {
              const largeur = maxTop === 0 ? 0 : Math.round((l.nombre / maxTop) * 100);
              return (
                <div key={idx} className={`tdb-top-ligne tdb-top-ligne-${idx % 4}`}>
                  <div className="tdb-top-titre">
                    {l.livreId ? (
                      <Link className="tdb-link" to={`/livres/${l.livreId}`}>{l.titre}</Link>
                    ) : (
                      l.titre
                    )}
                  </div>
                  <div className="tdb-top-barre-zone">
                    <div className="tdb-top-barre" style={{ width: `${largeur}%` }} />
                  </div>
                  <div className="tdb-top-nombre">{l.nombre}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alertes + Activités */}
      <div className="tdb-grille-2">
        <div className="tdb-bloc">
          <div className="tdb-bloc-entete">
            <div className="tdb-bloc-titre">Alertes</div>
            <button className="tdb-btn-icone" type="button" aria-label="options">
              <i className="bi bi-three-dots" />
            </button>
          </div>

          <div className="tdb-alertes">
            {alertes.map((a, idx) => (
              <div key={idx} className={`tdb-alerte-ligne tdb-alerte-${a.type}`}>
                <div className="tdb-alerte-icone">
                  <i className={`bi ${a.icone}`} />
                </div>

                <div className="tdb-alerte-titre">{a.titre}</div>

                <div className="tdb-alerte-detail">{a.detail}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="tdb-bloc">
          <div className="tdb-bloc-entete">
            <div className="tdb-bloc-titre">Activités récentes</div>
            <button className="tdb-btn-icone" type="button" aria-label="options">
              <i className="bi bi-three-dots" />
            </button>
          </div>

          <div className="tdb-activites">
            {activites.map((x, idx) => (
              <div key={idx} className={`tdb-activite tdb-activite-${x.type}`}>
                <img
                  className="tdb-activite-photo"
                  src={avatarSrc(x.photo)}
                  alt={x.nom}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DEFAULT_AVATAR_ICON;
                  }}
                />
                <div className="tdb-activite-texte">
                  <div className="tdb-activite-ligne">
                    {x.userId ? <Link className="tdb-link" to={`/utilisateurs/${x.userId}`}><strong>{x.nom}</strong></Link> : <strong>{x.nom}</strong>}{" "}
                    {x.action}{" "}
                    {x.objet ? (
                      x.livreId ? (
                        <Link className={`tdb-link tdb-activite-objet tdb-activite-objet-${x.type}`} to={`/livres/${x.livreId}`}>
                          "{x.objet}"
                        </Link>
                      ) : (
                        <span className={`tdb-activite-objet tdb-activite-objet-${x.type}`}>"{x.objet}"</span>
                      )
                    ) : null}
                  </div>
                  <div className="tdb-activite-moment">{x.moment}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}

