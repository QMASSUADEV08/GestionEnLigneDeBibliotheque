// src/pages/InventaireDashboard.jsx
import { useMemo, useState } from "react";
import { mockLivres } from "../services/mockData";
import "../styles/inventaire.css";
import { Link, useNavigate } from "react-router-dom";
import { useDataStore } from "../context/DataContext";
import { formatDateFR } from "../utils/date";

export default function InventaireDashboard() {
  const navigation = useNavigate();
  const seuilAlerteStock = mockLivres.seuilAlerteStock ?? 3;
  const [pageHistorique, setPageHistorique] = useState(1);
  const { livres, categories, inventaires, utilisateurs } = useDataStore();
  const { data: livresData } = livres;
  const { data: categoriesData } = categories;
  const { data: inventairesData } = inventaires;
  const { data: utilisateursData } = utilisateurs;

  const resume = useMemo(() => {
    const stockTotal = (livresData || []).reduce((sum, l) => sum + (l.stockTotal || l.stock_total || 0), 0);
    const disponibles = (livresData || []).reduce((sum, l) => sum + (l.stockDisponible || l.stock_disponible || 0), 0);
    const stocksFaibles = (livresData || []).filter((l) => {
      const dispo = l.stockDisponible ?? l.stock_disponible ?? 0;
      return dispo > 0 && dispo <= seuilAlerteStock;
    }).length;
    const ruptures = (livresData || []).filter((l) => (l.stockDisponible ?? l.stock_disponible ?? 0) === 0).length;
    return { stockTotal, disponibles, stocksFaibles, ruptures };
  }, [livresData, seuilAlerteStock]);

  const categoriesListe = useMemo(() => {
    if (Array.isArray(categoriesData) && categoriesData.length > 0) return categoriesData;
    const noms = Array.from(new Set((livresData || []).map((l) => l.categorie).filter(Boolean)));
    return noms.map((nom, idx) => ({ id: idx + 1, nom }));
  }, [categoriesData, livresData]);

  const categoriesStats = useMemo(() => {
    return categoriesListe.map((c) => {
      const livresCat = (livresData || []).filter((l) => l.categorie === c.nom);
      const stockTotal = livresCat.reduce((sum, l) => sum + (l.stockTotal || l.stock_total || 0), 0);
      const disponibles = livresCat.reduce((sum, l) => sum + (l.stockDisponible || l.stock_disponible || 0), 0);
      const stocksFaibles = livresCat.filter((l) => {
        const dispo = l.stockDisponible ?? l.stock_disponible ?? 0;
        return dispo > 0 && dispo <= seuilAlerteStock;
      }).length;
      const ruptures = livresCat.filter((l) => (l.stockDisponible ?? l.stock_disponible ?? 0) === 0).length;
      const inventairesCat = (inventairesData || []).filter((i) => Number(i.categorie_id) === Number(c.id));
      const dernier = inventairesCat.length
        ? inventairesCat
            .slice()
            .sort((a, b) => String(b.date_inventaire || "").localeCompare(String(a.date_inventaire || "")))[0]
        : null;
      const dernierInventaire = dernier?.date_inventaire ? formatDateFR(dernier.date_inventaire) : "—";
      return {
        id: c.id,
        nom: c.nom,
        stockTotal,
        disponibles,
        stocksFaibles,
        ruptures,
        dernierInventaire
      };
    });
  }, [categoriesListe, livresData, inventairesData, seuilAlerteStock]);

  const alertes = useMemo(() => {
    const items = [];
    if (resume.ruptures > 0) {
      items.push({
        type: "danger",
        titre: `${resume.ruptures} ruptures détectées`,
        detail: "Vérifie les catégories concernées"
      });
    }
    if (resume.stocksFaibles > 0) {
      items.push({
        type: "warning",
        titre: `${resume.stocksFaibles} stocks faibles`,
        detail: `Moins de ${seuilAlerteStock} exemplaires`
      });
    }
    const enAttente = (inventairesData || []).filter((i) => i.statut !== "Appliqué").length;
    if (enAttente > 0) {
      items.push({
        type: "info",
        titre: `${enAttente} inventaire(s) en attente`,
        detail: "Valider puis appliquer"
      });
    }
    if (items.length === 0) {
      items.push({
        type: "info",
        titre: "Aucune alerte",
        detail: "Les stocks sont stables"
      });
    }
    return items;
  }, [resume, inventairesData, seuilAlerteStock]);

  const historique = useMemo(() => {
    const usersById = new Map((utilisateursData || []).map((u) => [Number(u.id), u]));
    const catsById = new Map(categoriesListe.map((c) => [Number(c.id), c]));
    return (inventairesData || []).map((i) => {
      const user = usersById.get(Number(i.admin_id));
      const cat = catsById.get(Number(i.categorie_id));
      return {
        id: i.id,
        date: i.date_inventaire ? formatDateFR(i.date_inventaire) : "—",
        categorie: cat?.nom || "—",
        realisePar: user?.nom || "Admin",
        livresComptes: Number(i.livres_comptes || 0),
        livresModifies: Number(i.livres_modifies || 0),
        ecartTotal: Number(i.ecart_total || 0),
        statut: i.statut || "Brouillon"
      };
    });
  }, [inventairesData, utilisateursData, categoriesListe]);

  const historiqueParPage = 6;
  const totalPagesHistorique = Math.max(1, Math.ceil(historique.length / historiqueParPage));
  const pageHistoriqueSafe = Math.min(pageHistorique, totalPagesHistorique);
  const historiquePage = useMemo(() => {
    const debut = (pageHistoriqueSafe - 1) * historiqueParPage;
    return historique.slice(debut, debut + historiqueParPage);
  }, [historique, pageHistoriqueSafe]);

  return (
    <div className="inv">
      {/* Entête */}
      <div className="inv-entete">
        <div>
          <h2 className="inv-titre">Inventaire</h2>
          <div className="inv-sous-titre">Résumé global des stocks & suivi des inventaires</div>
        </div>

        <div className="inv-actions">
          <Link to="/inventaire/nouveau" className="inv-btn inv-btn-principal">
            <i className="bi bi-plus-lg" />
            <span>Nouvel inventaire</span>
          </Link>

          <Link to="/emprunts" className="inv-btn inv-btn-secondaire">
            <i className="bi bi-clock-history" />
            <span>Historique</span>
          </Link>
        </div>
      </div>

      {/* Cartes Résumé */}
      <div className="inv-cartes">
        <CarteResume couleur="bleu" titre="Stock total" sousTitre="(tous livres)" valeur={resume.stockTotal} icone="bi-layers" />
        <CarteResume couleur="bleuClair" titre="Disponibles" sousTitre="" valeur={resume.disponibles} icone="bi-check-circle" />
        <CarteResume couleur="orange" titre="Stocks faibles" sousTitre="" valeur={resume.stocksFaibles} icone="bi-exclamation-circle" />
        <CarteResume couleur="rouge" titre="Ruptures" sousTitre="" valeur={resume.ruptures} icone="bi-slash-circle" />
      </div>

      {/* Grille principale */}
      <div className="inv-grille-2">
        {/* Stocks par catégorie */}
        <div className="inv-bloc">
          <div className="inv-bloc-entete">
            <div className="inv-bloc-titre">Stocks par catégorie</div>
            <div className="inv-bloc-hint">L'inventaire se fait par catégorie.</div>
          </div>

          <div className="inv-table-zone">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Catégorie</th>
                  <th>Stock total</th>
                  <th>Disponibles</th>
                  <th>Stocks faibles</th>
                  <th>Ruptures</th>
                  <th>Dernier inventaire</th>
                  <th className="inv-col-action">Action</th>
                </tr>
              </thead>
              <tbody>
                {categoriesStats.map((c) => (
                  <tr key={c.id}>
                    <td className="inv-td-categorie">{c.nom}</td>
                    <td>{c.stockTotal}</td>
                    <td>{c.disponibles}</td>
                    <td>
                      <Badge nombre={c.stocksFaibles} type={c.stocksFaibles > 0 ? "warning" : "neutre"} />
                    </td>
                    <td>
                      <Badge nombre={c.ruptures} type={c.ruptures > 0 ? "danger" : "neutre"} />
                    </td>
                    <td className="inv-muted">{c.dernierInventaire}</td>
                    <td className="inv-col-action">
                      <Link
                        to={`/inventaire/nouveau?categorie=${encodeURIComponent(c.nom)}`}
                        className="inv-btn-ligne"
                      >
                        Faire inventaire
                        <i className="bi bi-chevron-right" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="inv-note">
              <i className="bi bi-info-circle" /> Livre introuvable ? Crée-le dans <strong>Livres</strong>.
            </div>
          </div>
        </div>

        {/* Alertes */}
        <div className="inv-bloc">
          <div className="inv-bloc-entete">
            <div className="inv-bloc-titre">Alertes</div>
            <button
              type="button"
              className="inv-btn-icone"
              aria-label="options"
              onClick={() => navigation("/inventaire/nouveau")}
              title="Nouvel inventaire"
            >
              <i className="bi bi-three-dots" />
            </button>
          </div>

          <div className="inv-alertes">
            {alertes.map((a, idx) => (
              <Alerte key={idx} type={a.type} titre={a.titre} detail={a.detail} />
            ))}
          </div>
        </div>
      </div>

      {/* Historique */}
      <div className="inv-bloc" id="historique">
        <div className="inv-bloc-entete">
          <div className="inv-bloc-titre">Historique des inventaires</div>
          <div className="inv-muted">Les derniers inventaires effectués.</div>
        </div>

        <div className="inv-table-zone">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Catégorie</th>
                <th>Réalisé par</th>
                <th>Livres comptés</th>
                <th>Livres modifiés</th>
                <th>Écarts</th>
                <th>Statut</th>
                <th className="inv-col-action">Action</th>
              </tr>
            </thead>
            <tbody>
              {historiquePage.map((h) => (
                <tr key={h.id}>
                  <td>{h.date}</td>
                  <td className="inv-td-categorie">{h.categorie}</td>
                  <td>{h.realisePar}</td>
                  <td>{h.livresComptes}</td>
                  <td>{h.livresModifies}</td>
                  <td>
                    <span className={`inv-ecart ${h.ecartTotal > 0 ? "plus" : h.ecartTotal < 0 ? "moins" : "zero"}`}>
                      {h.ecartTotal > 0 ? `+${h.ecartTotal}` : `${h.ecartTotal}`}
                    </span>
                  </td>
                  <td>
                    <StatutInventaire statut={h.statut} />
                  </td>
                  <td className="inv-col-action">
                    <Link to={`/inventaire/nouveau?categorie=${encodeURIComponent(h.categorie || "")}`} className="inv-btn-ligne">
                      Voir <i className="bi bi-chevron-right" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="inv-pagination">
            <span className="inv-muted">
              {historique.length
                ? `${(pageHistoriqueSafe - 1) * historiqueParPage + 1}-${Math.min(
                    pageHistoriqueSafe * historiqueParPage,
                    historique.length
                  )} sur ${historique.length}`
                : "0"}
            </span>
            <button
              className="inv-btn-icone"
              type="button"
              aria-label="précédent"
              onClick={() => setPageHistorique((p) => Math.max(1, p - 1))}
              disabled={pageHistoriqueSafe <= 1}
            >
              <i className="bi bi-chevron-left" />
            </button>
            <button
              className="inv-btn-icone"
              type="button"
              aria-label="suivant"
              onClick={() => setPageHistorique((p) => Math.min(totalPagesHistorique, p + 1))}
              disabled={pageHistoriqueSafe >= totalPagesHistorique}
            >
              <i className="bi bi-chevron-right" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CarteResume({ couleur, titre, sousTitre, valeur, icone }) {
  return (
    <div className={`inv-carte inv-carte-${couleur}`}>
      <div className="inv-carte-bande" />
      <div className="inv-carte-contenu">
        <div className="inv-carte-haut">
          <div className="inv-carte-titre">
            <span>{titre}</span> {sousTitre ? <span className="inv-muted">{sousTitre}</span> : null}
          </div>
          <div className="inv-carte-icone">
            <i className={`bi ${icone}`} />
          </div>
        </div>
        <div className="inv-carte-valeur">{valeur}</div>
      </div>
    </div>
  );
}

function Alerte({ type, titre, detail }) {
  return (
    <div className={`inv-alerte inv-alerte-${type}`}>
      <div className="inv-alerte-icone">
        <i className="bi bi-exclamation-triangle" />
      </div>
      <div className="inv-alerte-texte">
        <div className="inv-alerte-titre">{titre}</div>
        <div className="inv-alerte-detail">{detail}</div>
      </div>
      <div className="inv-alerte-fleche">
        <i className="bi bi-chevron-right" />
      </div>
    </div>
  );
}

function Badge({ nombre, type }) {
  return <span className={`inv-badge inv-badge-${type}`}>{nombre}</span>;
}

function StatutInventaire({ statut }) {
  const classe =
    statut === "Appliqué" ? "applique" : statut === "Validé" ? "valide" : "brouillon";
  return <span className={`inv-statut inv-statut-${classe}`}>{statut}</span>;
}

