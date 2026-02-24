import { useMemo, useState } from "react";
import "../styles/categories.css";
import CollapsibleCard from "../components/CollapsibleCard";
import FiltersBar from "../components/FiltersBar";
import EmptyState from "../components/EmptyState";
import { useDataStore } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { api } from "../services/api";

export default function Categories() {
  const { categories: categoriesStore, livres: livresStore } = useDataStore();
  const { data: categories, setData: setCategories, reset: resetCategories } = categoriesStore;
  const { data: livres } = livresStore;
  const { push } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editionId, setEditionId] = useState(null);
  const [nom, setNom] = useState("");
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");

  const categoriesEnrichies = useMemo(() => {
    const counts = new Map();
    (livres || []).forEach((l) => {
      const key = l.categorie || "-";
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return (categories || []).map((c) => ({
      ...c,
      totalLivres: counts.get(c.nom) || 0
    }));
  }, [categories, livres]);

  const kpis = useMemo(() => {
    const totalCategories = categoriesEnrichies.length;
    const totalLivres = categoriesEnrichies.reduce((sum, c) => sum + (c.totalLivres || 0), 0);
    const vides = categoriesEnrichies.filter((c) => (c.totalLivres || 0) === 0).length;
    return { totalCategories, totalLivres, vides };
  }, [categoriesEnrichies]);

  const kpiCards = useMemo(() => ([
    {
      key: "total",
      label: "Total categories",
      value: kpis.totalCategories,
      icon: "bi-grid-3x3-gap",
      tone: "bleu"
    },
    {
      key: "livres",
      label: "Livres classes",
      value: kpis.totalLivres,
      icon: "bi-journal-bookmark",
      tone: "vert"
    },
    {
      key: "vides",
      label: "Categories vides",
      value: kpis.vides,
      icon: "bi-inbox",
      tone: "orange"
    }
  ]), [kpis]);

  const listeFiltree = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return categoriesEnrichies;
    return categoriesEnrichies.filter((c) => (c.nom || "").toLowerCase().includes(q));
  }, [categoriesEnrichies, recherche]);

  const filtresActifs = useMemo(() => {
    const items = [];
    if (recherche.trim()) items.push({ label: "Recherche", value: recherche.trim() });
    return items;
  }, [recherche]);

  function resetForm() {
    setEditionId(null);
    setNom("");
    setErreur("");
  }

  async function ouvrirEdition(c) {
    setEditionId(c.id);
    setNom(c.nom || "");
    setErreur("");
    setFormOpen(true);
  }

  async function sauvegarder(e) {
    e.preventDefault();
    const propre = nom.trim();
    if (!propre) {
      setErreur("Nom obligatoire");
      return;
    }
    try {
      if (editionId != null) {
        await api.updateCategorie(editionId, { nom: propre });
        const fresh = await api.getCategories();
        setCategories(fresh);
        push("Categorie modifiee.", "success");
      } else {
        await api.createCategorie({ nom: propre });
        const fresh = await api.getCategories();
        setCategories(fresh);
        push("Categorie ajoutee.", "success");
      }
      resetForm();
      setFormOpen(false);
    } catch (err) {
      setErreur(err.message || "Erreur.");
      push(err.message || "Erreur.", "error");
    }
  }

  async function supprimer(c) {
    const ok = window.confirm(`Supprimer "${c.nom}" ?`);
    if (!ok) return;
    try {
      await api.deleteCategorie(c.id);
      const fresh = await api.getCategories();
      setCategories(fresh);
      push("Categorie supprimee.", "warn");
    } catch (err) {
      push(err.message || "Suppression impossible.", "error");
    }
  }

  function reinitialiserFiltres() {
    setRecherche("");
  }

  function reinitialiserDonnees() {
    const ok = window.confirm("Reinitialiser la liste des categories ?");
    if (!ok) return;
    resetCategories();
    push("Donnees categories reinitialisees.", "warn");
  }

  return (
    <div className="cat-page">
      <div className="cat-hero">
        <div className="cat-hero-main">
          <div className="cat-eyebrow">Bibliotheque numerique</div>
          <h2 className="cat-titre">Categories</h2>
          <div className="cat-sous-titre">
            Organisez votre catalogue avec une structure claire et facile a maintenir.
          </div>
        </div>
        <div className="cat-hero-actions">
          <button
            type="button"
            className="cat-btn-principal"
            onClick={() => {
              resetForm();
              setFormOpen(true);
            }}
          >
            <i className="bi bi-plus-circle" />
            <span>Nouvelle categorie</span>
          </button>
        </div>
      </div>

      <div className="cat-kpis">
        {kpiCards.map((card) => (
          <div key={card.key} className={`cat-kpi cat-kpi-${card.tone}`}>
            <div>
              <div className="cat-kpi-label">{card.label}</div>
              <div className="cat-kpi-value">{card.value}</div>
            </div>
            <div className="cat-kpi-icon">
              <i className={`bi ${card.icon}`} />
            </div>
          </div>
        ))}
      </div>

      <CollapsibleCard
        title={editionId != null ? "Modifier une categorie" : "Ajouter une categorie"}
        subtitle="Nom unique requis"
        open={formOpen}
        onToggle={() => {
          if (formOpen) resetForm();
          setFormOpen((v) => !v);
        }}
        actionOpenLabel="Ouvrir"
        actionCloseLabel="Fermer"
        className="cat-form"
        buttonClassName="btn-secondaire"
      >
        <form className="cat-form-grid" onSubmit={sauvegarder}>
          <div className="cat-champ">
            <label>Nom</label>
            <input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Ex: Informatique"
            />
            {erreur ? <div className="cat-erreur">{erreur}</div> : null}
          </div>
          <div className="cat-actions">
            <button type="button" className="btn-secondaire" onClick={resetForm}>Annuler</button>
            <button type="submit" className="btn-principal">
              {editionId != null ? "Enregistrer" : "Ajouter"}
            </button>
          </div>
        </form>
      </CollapsibleCard>

      <FiltersBar
        title="Filtres actifs"
        resultsLabel="Resultats"
        count={listeFiltree.length}
        total={categoriesEnrichies.length}
        filters={filtresActifs}
        onReset={reinitialiserFiltres}
        onResetData={reinitialiserDonnees}
        resetDataLabel="Reinitialiser categories"
      />

      <div className="cat-filtres">
        <div className="cat-recherche">
          <i className="bi bi-search" />
          <input
            type="text"
            placeholder="Rechercher une categorie"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
      </div>

      <div className="cat-table-bloc">
        <table className="cat-table">
          <thead>
            <tr>
              <th>Categorie</th>
              <th>Livres</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {listeFiltree.length === 0 ? (
              <tr>
                <td colSpan={3} className="cat-vide">
                  <EmptyState
                    icon="bi-bookmark"
                    title="Aucune categorie"
                    description="Creez une categorie pour organiser vos livres."
                    actionLabel="Ajouter une categorie"
                    onAction={() => setFormOpen(true)}
                  />
                </td>
              </tr>
            ) : (
              listeFiltree.map((c) => (
                <tr key={c.id}>
                  <td className="cat-nom-cell">
                    <span className="cat-dot" />
                    <span className="cat-nom">{c.nom}</span>
                  </td>
                  <td className="cat-nombre">
                    <span
                      className={`cat-badge ${
                        c.totalLivres === 0
                          ? "cat-badge-zero"
                          : c.totalLivres >= 10
                            ? "cat-badge-fort"
                            : "cat-badge-moyen"
                      }`}
                    >
                      {c.totalLivres}
                    </span>
                  </td>
                  <td>
                    <div className="cat-actions-ligne">
                      <button className="btn-icone action-edit" type="button" onClick={() => ouvrirEdition(c)} title="Modifier">
                        <i className="bi bi-pencil" />
                      </button>
                      <button className="btn-icone danger" type="button" onClick={() => supprimer(c)} title="Supprimer">
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
