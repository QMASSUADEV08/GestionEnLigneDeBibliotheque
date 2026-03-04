import { useEffect, useMemo, useRef, useState } from "react";
import { mockLivres } from "../services/mockData";
import { Link, useNavigate } from "react-router-dom";
import "../styles/livres.css";
import CollapsibleCard from "../components/CollapsibleCard";
import FiltersBar from "../components/FiltersBar";
import EmptyState from "../components/EmptyState";
import ActionModal from "../components/ActionModal";
import { useDataStore } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { api } from "../services/api";
import { formatDateFR } from "../utils/date";
import { DEFAULT_BOOK_COVER_ICON, coverSrc } from "../utils/bookCover";

function dateDuJourISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function clampNombre(n, min, max) {
  const x = Number.isFinite(n) ? n : min;
  return Math.max(min, Math.min(max, x));
}

export default function Livres() {
  const seuilAlerteStock = mockLivres.seuilAlerteStock ?? 3;
  const navigation = useNavigate();

  const {
    livres: livresStore,
    categories: categoriesStore,
    emprunts: empruntsStore,
    reservations: reservationsStore,
    demoMode
  } = useDataStore();
  const { data: livres, setData: setLivres, reset: resetLivres } = livresStore;
  const { data: categoriesData, setData: setCategories } = categoriesStore;
  const { data: emprunts } = empruntsStore;
  const { data: reservations } = reservationsStore;

  // UI
  const [recherche, setRecherche] = useState("");
  const [filtreCategorie, setFiltreCategorie] = useState("Toutes");
  const [filtreDispo, setFiltreDispo] = useState("Tous");
  const [filtreStockFaible, setFiltreStockFaible] = useState("Tous");
  const [tri, setTri] = useState("dateDesc");

  // Pagination
  const [parPage, setParPage] = useState(10);
  const [page, setPage] = useState(1);

  // Formulaire en écroulement
  const [formOuvert, setFormOuvert] = useState(false);
  const zoneFormRef = useRef(null);
  const [editionId, setEditionId] = useState(null);

  const [formAjouter, setFormAjouter] = useState({
    titre: "",
    auteur: "",
    categorie: "",
    dureeEmpruntJours: "14",
    isbn: "",
    description: "",
    quantiteEntree: "",
    modeImage: "url",     // "url" | "local"
    imageUrl: "",
    imageFichier: null,   // File
    imageApercu: ""       // string
  });

  const [erreursAjouter, setErreursAjouter] = useState({});
  const { push } = useToast();
  const [chargement, setChargement] = useState(true);
  const [actionState, setActionState] = useState({ type: null, id: null });
  const [dialog, setDialog] = useState({ open: false, title: "", message: "", tone: "warn" });

  function openDialog(message, tone = "warn", title = "Action impossible") {
    setDialog({ open: true, title, message, tone });
  }

  useEffect(() => {
    const t = setTimeout(() => setChargement(false), 300);
    return () => clearTimeout(t);
  }, []);

  const categories = useMemo(() => {
    const fromStore = (categoriesData || [])
      .map((c) => c?.nom || "")
      .filter((c) => c.trim());
    if (fromStore.length) return fromStore;
    const derived = Array.from(
      new Set((livres || []).map((l) => l.categorie).filter((c) => c && String(c).trim()))
    );
    return derived;
  }, [categoriesData, livres]);
  const categorieCourante = formAjouter.categorie || categories[0] || "";

  // Statistiques
  const stats = useMemo(() => {
    const total = livres.length;
    const disponibles = livres.filter((l) => l.stockDisponible > 0).length;
    const indisponibles = total - disponibles;
    const stocksFaibles = livres.filter(
      (l) => l.stockDisponible > 0 && l.stockDisponible <= seuilAlerteStock
    ).length;

    return { total, disponibles, indisponibles, stocksFaibles };
  }, [livres, seuilAlerteStock]);

  function normalizeLivres(list) {
    return (list || []).map((l) => ({
      id: l.id,
      titre: l.titre,
      auteur: l.auteur,
      categorie: l.categorie,
      dureeEmpruntJours: l.dureeEmpruntJours ?? l.duree_emprunt_jours ?? 14,
      isbn: l.isbn || "",
      description: l.description || "",
      couverture: l.couverture || l.couverture || "",
      stockTotal: l.stockTotal ?? l.stock_total ?? 0,
      stockDisponible: l.stockDisponible ?? l.stock_disponible ?? 0,
      dateAjout: l.dateAjout || l.date_ajout || ""
    }));
  }

  useEffect(() => {
    if (livres.some((l) => l.stock_total || l.date_ajout)) {
      queueMicrotask(() => setLivres(normalizeLivres(livres)));
    }
  }, [livres, setLivres]);

  function statutLivre(livre) {
    if (livre.stockDisponible === 0) return { libelle: "Indisponible", type: "indispo" };
    if (livre.stockDisponible <= seuilAlerteStock) return { libelle: "Stock faible", type: "faible" };
    return { libelle: "Disponible", type: "dispo" };
  }

  const livresFiltres = useMemo(() => {
    const t = recherche.trim().toLowerCase();

    let resultat = livres.filter((l) => {
      const matchRecherche =
        t === "" ||
        l.titre.toLowerCase().includes(t) ||
        l.auteur.toLowerCase().includes(t) ||
        (l.isbn || "").toLowerCase().includes(t);

      const matchCategorie = filtreCategorie === "Toutes" || l.categorie === filtreCategorie;

      const estDispo = l.stockDisponible > 0;
      const matchDispo =
        filtreDispo === "Tous" ||
        (filtreDispo === "Disponibles" && estDispo) ||
        (filtreDispo === "Indisponibles" && !estDispo);

      const estStockFaible = l.stockDisponible > 0 && l.stockDisponible <= seuilAlerteStock;
      const matchFaible =
        filtreStockFaible === "Tous" ||
        (filtreStockFaible === "Oui" && estStockFaible) ||
        (filtreStockFaible === "Non" && !estStockFaible);

      return matchRecherche && matchCategorie && matchDispo && matchFaible;
    });

    resultat = [...resultat].sort((a, b) => {
      if (tri === "dateDesc") return (b.dateAjout || "").localeCompare(a.dateAjout || "");
      if (tri === "dateAsc") return (a.dateAjout || "").localeCompare(b.dateAjout || "");
      if (tri === "titreAsc") return a.titre.localeCompare(b.titre);
      if (tri === "titreDesc") return b.titre.localeCompare(a.titre);
      if (tri === "dispoAsc") return a.stockDisponible - b.stockDisponible;
      if (tri === "dispoDesc") return b.stockDisponible - a.stockDisponible;
      return 0;
    });

    return resultat;
  }, [
    livres,
    recherche,
    filtreCategorie,
    filtreDispo,
    filtreStockFaible,
    tri,
    seuilAlerteStock
  ]);

  const filtresActifs = useMemo(() => {
    const triLabels = {
      dateDesc: "Date (récent)",
      dateAsc: "Date (ancien)",
      titreAsc: "Titre A→Z",
      titreDesc: "Titre Z→A",
      dispoAsc: "Disponibilité (asc.)",
      dispoDesc: "Disponibilité (desc.)"
    };
    const items = [];
    if (recherche.trim()) items.push({ label: "Recherche", value: recherche.trim() });
    if (filtreCategorie !== "Toutes") items.push({ label: "Catégorie", value: filtreCategorie });
    if (filtreDispo !== "Tous") items.push({ label: "Disponibilité", value: filtreDispo });
    if (filtreStockFaible !== "Tous") items.push({ label: "Stock faible", value: filtreStockFaible });
    if (tri !== "dateDesc") items.push({ label: "Tri", value: triLabels[tri] || tri });
    return items;
  }, [recherche, filtreCategorie, filtreDispo, filtreStockFaible, tri]);

  const totalPages = Math.max(1, Math.ceil(livresFiltres.length / parPage));
  const pageSafe = clampNombre(page, 1, totalPages);
  const debut = (pageSafe - 1) * parPage;
  const fin = debut + parPage;
  const livresPage = livresFiltres.slice(debut, fin);

  // ===== FORMULAIRE (écroulement) =====
  function ouvrirOuFermerForm() {
    setFormOuvert((o) => {
      const prochain = !o;
      if (prochain && editionId == null) {
        reinitialiserForm();
      }
      if (!prochain) {
        setEditionId(null);
      }
      return prochain;
    });
    // petite aide UX: scroll vers le formulaire quand il s'ouvre
    setTimeout(() => {
      if (!formOuvert && zoneFormRef.current) {
        zoneFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 30);
  }

  function ouvrirFormCreation() {
    setEditionId(null);
    setErreursAjouter({});
    setFormAjouter((p) => ({
      ...p,
      titre: "",
      auteur: "",
      categorie: categories[0] || "",
      dureeEmpruntJours: "14",
      isbn: "",
      description: "",
      quantiteEntree: "",
      modeImage: "url",
      imageUrl: "",
      imageFichier: null,
      imageApercu: ""
    }));
    if (!formOuvert) {
      setFormOuvert(true);
      setTimeout(() => {
        if (zoneFormRef.current) {
          zoneFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 30);
    }
  }

  function reinitialiserForm() {
    setErreursAjouter({});
    setEditionId(null);
    setFormAjouter({
      titre: "",
      auteur: "",
      categorie: categories[0] || "",
      dureeEmpruntJours: "14",
      isbn: "",
      description: "",
      quantiteEntree: "",
      modeImage: "url",
      imageUrl: "",
      imageFichier: null,
      imageApercu: ""
    });
  }

  function changerModeImage(mode) {
    setFormAjouter((p) => ({
      ...p,
      modeImage: mode,
      imageUrl: "",
      imageFichier: null,
      imageApercu: ""
    }));
  }

  function changerImageUrl(url) {
    setFormAjouter((p) => ({
      ...p,
      imageUrl: url,
      imageApercu: url.trim()
    }));
  }

  function changerImageFichier(fichier) {
    if (!fichier) {
      setFormAjouter((p) => ({ ...p, imageFichier: null, imageApercu: "" }));
      return;
    }
    const lecteur = new FileReader();
    lecteur.onload = () => {
      setFormAjouter((p) => ({
        ...p,
        imageFichier: fichier,
        imageApercu: String(lecteur.result || "")
      }));
    };
    lecteur.onerror = () => {
      setFormAjouter((p) => ({ ...p, imageFichier: null, imageApercu: "" }));
      setErreursAjouter((p) => ({
        ...p,
        imageFichier: "Impossible de lire l'image locale."
      }));
    };
    lecteur.readAsDataURL(fichier);
  }

  function validerFormAjouter() {
    const e = {};
    if (!formAjouter.titre.trim()) e.titre = "Le titre est obligatoire.";
    if (!formAjouter.auteur.trim()) e.auteur = "L'auteur est obligatoire.";
    if (!categorieCourante.trim()) e.categorie = "La catégorie est obligatoire.";
    const duree = Number(formAjouter.dureeEmpruntJours);
    if (!Number.isFinite(duree) || duree < 1) {
      e.dureeEmpruntJours = "La durée d'emprunt doit être ≥ 1 jour.";
    }

    if (editionId == null) {
      const q = Number(formAjouter.quantiteEntree);
      if (!Number.isFinite(q) || q < 1) e.quantiteEntree = "Quantité entrée doit être ≥ 1.";
    }

    // Image URL (si mode URL et rempli, on peut vérifier un minimum)
    if (formAjouter.modeImage === "url" && formAjouter.imageUrl.trim()) {
      const u = formAjouter.imageUrl.trim();
      const ok = /^https?:\/\/.+/i.test(u);
      if (!ok) e.imageUrl = "URL invalide (doit commencer par http:// ou https://).";
    }

    setErreursAjouter(e);
    return Object.keys(e).length === 0;
  }

  async function ensureCategorie(nom) {
    const propre = String(nom || "").trim();
    if (!propre) return null;
    const existante = (categoriesData || []).find(
      (c) => (c.nom || "").toLowerCase() === propre.toLowerCase()
    );
    if (existante) return existante;
    try {
      const res = await api.createCategorie({ nom: propre });
      const nouvelle = { id: res.id, nom: propre };
      setCategories((prev) => [nouvelle, ...(prev || [])]);
      return nouvelle;
    } catch (err) {
      push(err.message || "Erreur de création catégorie.", "error");
      return null;
    }
  }

  async function ajouterLivre(e) {
    e.preventDefault();
    if (!validerFormAjouter()) return;

    if (editionId != null) {
      setActionState({ type: "save_livre", id: editionId });
      await ensureCategorie(categorieCourante);
      const couvertureFinale = formAjouter.imageApercu?.trim()
        ? formAjouter.imageApercu.trim()
        : "";

      try {
        await api.updateLivre(editionId, {
          titre: formAjouter.titre.trim(),
          auteur: formAjouter.auteur.trim(),
          categorie: categorieCourante.trim(),
          duree_emprunt_jours: Number(formAjouter.dureeEmpruntJours),
          isbn: formAjouter.isbn.trim(),
          description: formAjouter.description.trim(),
          couverture: couvertureFinale
        });
        const fresh = await api.getLivres();
        setLivres(normalizeLivres(fresh));
      } catch (err) {
        push(err.message || "Erreur de mise à jour.", "error");
        setActionState({ type: null, id: null });
        return;
      }
      setActionState({ type: null, id: null });
      reinitialiserForm();
      setFormOuvert(false);
      push("Livre modifié avec succès.", "success");
      return;
    }

    const quantiteEntree = Number(formAjouter.quantiteEntree);
    const couvertureFinale =
      formAjouter.imageApercu?.trim()
        ? formAjouter.imageApercu.trim()
        : "";

    await ensureCategorie(categorieCourante);

    // Règle stock:
    // On ne saisit PAS stockTotal, on saisit juste quantité entrée maintenant
    // À la création : stockTotal = quantiteEntree, stockDisponible = quantiteEntree
    const nouveauLivre = {
      titre: formAjouter.titre.trim(),
      auteur: formAjouter.auteur.trim(),
      categorie: categorieCourante.trim(),
      dureeEmpruntJours: Number(formAjouter.dureeEmpruntJours),
      isbn: formAjouter.isbn.trim(),
      couverture: couvertureFinale,
      description: formAjouter.description.trim(),
      stockTotal: quantiteEntree,
      stockDisponible: quantiteEntree,
      dateAjout: dateDuJourISO()
    };

    setActionState({ type: "save_livre", id: null });
    try {
      await api.createLivre({
        titre: nouveauLivre.titre,
        auteur: nouveauLivre.auteur,
        categorie: nouveauLivre.categorie,
        duree_emprunt_jours: nouveauLivre.dureeEmpruntJours,
        isbn: nouveauLivre.isbn,
        description: nouveauLivre.description,
        couverture: nouveauLivre.couverture,
        stock_total: nouveauLivre.stockTotal,
        stock_disponible: nouveauLivre.stockDisponible,
        date_ajout: nouveauLivre.dateAjout
      });
      const fresh = await api.getLivres();
      setLivres(normalizeLivres(fresh));
    } catch (err) {
      push(err.message || "Erreur d'ajout.", "error");
      setActionState({ type: null, id: null });
      return;
    }
    setActionState({ type: null, id: null });

    // UX: on ferme et reset
    reinitialiserForm();
    setFormOuvert(false);
    push("Livre ajouté avec succès.", "success");
  }

  function ouvrirFormEdition(livre) {
    setEditionId(livre.id);
    setErreursAjouter({});
    setFormAjouter({
      titre: livre.titre || "",
      auteur: livre.auteur || "",
      categorie: livre.categorie || (categories[0] || ""),
      dureeEmpruntJours: String(livre.dureeEmpruntJours ?? 14),
      isbn: livre.isbn || "",
      description: livre.description || "",
      quantiteEntree: "",
      modeImage: "url",
      imageUrl: livre.couverture || "",
      imageFichier: null,
      imageApercu: livre.couverture || ""
    });
    setFormOuvert(true);
    setTimeout(() => {
      if (zoneFormRef.current) {
        zoneFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 30);
  }

  async function supprimerLivre(livre) {
    if (!livre?.id) {
      const msg = "Livre introuvable.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    const titre = (livre.titre || "").toLowerCase();
    const empruntsActifs = (emprunts || []).filter(
      (e) => (e.livre?.titre || "").toLowerCase() === titre && e.statut !== "retourne"
    ).length;
    const reservationsActives = (reservations || []).filter(
      (r) =>
        (r.livre?.titre || "").toLowerCase() === titre &&
        (r.statut === "active" || r.statut === "notifiee")
    ).length;

    if (empruntsActifs > 0 || livre.stockDisponible < livre.stockTotal) {
      const msg = "Suppression impossible : des exemplaires sont en cours d'emprunt.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    if (reservationsActives > 0) {
      const msg = "Suppression impossible : des réservations sont en cours.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    const ok = window.confirm(`Supprimer "${livre.titre}" ?`);
    if (!ok) return;
    setActionState({ type: "delete_livre", id: livre.id });
    try {
      await api.deleteLivre(livre.id);
      const fresh = await api.getLivres();
      setLivres(normalizeLivres(fresh));
      push("Livre supprimé.", "warn");
    } catch (err) {
      const msg = err.message || "Erreur de suppression.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    } finally {
      setActionState({ type: null, id: null });
    }
  }

  function reinitialiserFiltres() {
    setRecherche("");
    setFiltreCategorie("Toutes");
    setFiltreDispo("Tous");
    setFiltreStockFaible("Tous");
    setTri("dateDesc");
    setParPage(10);
    setPage(1);
  }

  async function reinitialiserDonnees() {
    const ok = window.confirm("Réinitialiser la liste des livres ?");
    if (!ok) return;
    if (demoMode) {
      resetLivres();
      push("Données livres réinitialisées (démo).", "warn");
      return;
    }
    try {
      const fresh = await api.getLivres();
      setLivres(normalizeLivres(fresh));
      push("Données livres rechargées.", "info");
    } catch (err) {
      const msg = err.message || "Erreur de rechargement.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  function exporterExcel() {
    const lignes = [
      ["ID", "Titre", "Auteur", "Catégorie", "Durée emprunt (jours)", "ISBN", "Stock dispo", "Stock total", "Ajouté le"]
    ];

    livresFiltres.forEach((l) => {
      lignes.push([
        l.id,
        l.titre,
        l.auteur,
        l.categorie,
        String(l.dureeEmpruntJours ?? 14),
        l.isbn || "",
        String(l.stockDisponible ?? 0),
        String(l.stockTotal ?? 0),
        formatDateFR(l.dateAjout)
      ]);
    });

    const csv = lignes
      .map((ligne) =>
        ligne
          .map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `livres_${date}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    push("Export Excel prêt.", "success");
  }

  function exporterPDF() {
    const date = new Date().toISOString().slice(0, 10);
    const lignes = livresFiltres
      .map(
        (l) => `
          <tr>
            <td>${l.id}</td>
            <td>${l.titre || ""}</td>
            <td>${l.auteur || ""}</td>
            <td>${l.categorie || ""}</td>
            <td style="text-align:center;">${l.dureeEmpruntJours ?? 14}</td>
            <td>${l.isbn || ""}</td>
            <td style="text-align:center;">${l.stockDisponible ?? 0}</td>
            <td style="text-align:center;">${l.stockTotal ?? 0}</td>
            <td>${formatDateFR(l.dateAjout)}</td>
          </tr>
        `
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>Livres - ${date}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
            h2 { margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; font-size: 12px; }
            th { background: #f9fafb; text-align: left; }
          </style>
        </head>
        <body>
          <h2>Liste des livres (${date})</h2>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Titre</th>
                <th>Auteur</th>
                <th>Catégorie</th>
                <th>Durée</th>
                <th>ISBN</th>
                <th>Stock dispo</th>
                <th>Stock total</th>
                <th>Ajouté le</th>
              </tr>
            </thead>
            <tbody>
              ${lignes}
            </tbody>
          </table>
        </body>
      </html>
    `;

    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
    push("Export PDF prêt.", "success");
  }

  return (
    <div className="livres-page">
      <ActionModal
        open={dialog.open}
        title={dialog.title}
        message={dialog.message}
        tone={dialog.tone}
        onClose={() => setDialog({ open: false, title: "", message: "", tone: "warn" })}
      />

      {/* ===== En-tête ===== */}
      <div className="livres-entete livres-hero">
        <div className="livres-hero-main">
          <div className="livres-eyebrow">Bibliothèque numérique</div>
          <h2 className="livres-titre">Livres</h2>
          <div className="livres-resume">Gestion du catalogue et suivi des disponibilites.</div>
        </div>
        <div className="livres-actions livres-hero-actions">
          <button type="button" className="btn-principal" onClick={ouvrirFormCreation}>
            <i className="bi bi-plus-circle" />
            <span>Nouveau livre</span>
          </button>
          <div className="livres-export">
            <button type="button" className="btn-secondaire" onClick={exporterExcel} title="Exporter en CSV">
              <i className="bi bi-download" />
              <span>Exporter</span>
            </button>
            <div className="livres-export-actions">
              <button type="button" onClick={exporterExcel}>Excel (CSV)</button>
              <button type="button" onClick={exporterPDF}>PDF</button>
            </div>
          </div>
        </div>
      </div>

      {/* ===== Statistiques premium ===== */}
      <div className="stats-livres">
        <CarteStat
          couleur="bleu"
          icone="bi-collection"
          nom="Total livres"
          valeur={stats.total}
        />
        <CarteStat
          couleur="vert"
          icone="bi-check2-circle"
          nom="Disponibles"
          valeur={stats.disponibles}
        />
        <CarteStat
          couleur="rouge"
          icone="bi-x-circle"
          nom="Indisponibles"
          valeur={stats.indisponibles}
        />
        <CarteStat
          couleur="orange"
          icone="bi-exclamation-circle"
          nom="Stock faible"
          valeur={stats.stocksFaibles}
        />
      </div>

            {/* ===== Formulaire (écroulement) ===== */}
      <div ref={zoneFormRef}>
        <CollapsibleCard
          title={editionId != null ? "Modifier un livre" : "Ajouter un livre"}
          subtitle="Informations du livre, stock et visuel"
          open={formOuvert}
          onToggle={ouvrirOuFermerForm}
          actionOpenLabel="Ouvrir"
          actionCloseLabel="Fermer"
          className="livres-form"
          buttonClassName="btn-secondaire"
        >
          <form onSubmit={ajouterLivre} className="form-premium">

            <div className="form-grille">
              <div className="groupe">
                <label>Titre <span className="req">*</span></label>
                <input
                  value={formAjouter.titre}
                  onChange={(e) => setFormAjouter((p) => ({ ...p, titre: e.target.value }))}
                  type="text"
                  placeholder="Ex: React pour débutants"
                />
                {erreursAjouter.titre ? <div className="erreur">{erreursAjouter.titre}</div> : null}
              </div>

              <div className="groupe">
                <label>Auteur <span className="req">*</span></label>
                <input
                  value={formAjouter.auteur}
                  onChange={(e) => setFormAjouter((p) => ({ ...p, auteur: e.target.value }))}
                  type="text"
                  placeholder="Ex: John Doe"
                />
                {erreursAjouter.auteur ? <div className="erreur">{erreursAjouter.auteur}</div> : null}
              </div>

              <div className="groupe">
                <label>Catégorie <span className="req">*</span></label>
            {categories.length > 0 ? (
                  <select
                    value={categorieCourante}
                    onChange={(e) => setFormAjouter((p) => ({ ...p, categorie: e.target.value }))}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={formAjouter.categorie}
                    onChange={(e) => setFormAjouter((p) => ({ ...p, categorie: e.target.value }))}
                    type="text"
                    placeholder="Ex: Informatique"
                  />
                )}
                {erreursAjouter.categorie ? <div className="erreur">{erreursAjouter.categorie}</div> : null}
              </div>

              <div className="groupe">
                <label>ISBN</label>
                <input
                  value={formAjouter.isbn}
                  onChange={(e) => setFormAjouter((p) => ({ ...p, isbn: e.target.value }))}
                  type="text"
                  placeholder="(optionnel)"
                />
              </div>

              <div className="groupe">
                <label>Durée emprunt (jours) <span className="req">*</span></label>
                <input
                  value={formAjouter.dureeEmpruntJours}
                  onChange={(e) => setFormAjouter((p) => ({ ...p, dureeEmpruntJours: e.target.value }))}
                  type="number"
                  min="1"
                  placeholder="Ex: 14"
                />
                {erreursAjouter.dureeEmpruntJours ? <div className="erreur">{erreursAjouter.dureeEmpruntJours}</div> : null}
              </div>

              {editionId == null ? (
                <div className="groupe">
                  <label>Quantité entrée maintenant <span className="req">*</span></label>
                  <input
                    value={formAjouter.quantiteEntree}
                    onChange={(e) => setFormAjouter((p) => ({ ...p, quantiteEntree: e.target.value }))}
                    type="number"
                    min="1"
                    placeholder="Ex: 10"
                  />
                  {erreursAjouter.quantiteEntree ? <div className="erreur">{erreursAjouter.quantiteEntree}</div> : null}
                </div>
              ) : null}

              <div className="groupe">
                <label>Description</label>
                <textarea
                  value={formAjouter.description}
                  onChange={(e) => setFormAjouter((p) => ({ ...p, description: e.target.value }))}
                  rows="3"
                  placeholder="(optionnel)"
                />
              </div>
            </div>

            {/* Image premium : URL / Local */}
            <div className="bloc-image">
              <div className="bloc-image-entete">
                <div className="bloc-image-titre">Couverture</div>

                <div className="choix-image">
                  <button
                    type="button"
                    className={`choix-btn ${formAjouter.modeImage === "url" ? "actif" : ""}`}
                    onClick={() => changerModeImage("url")}
                  >
                    URL
                  </button>

                  <button
                    type="button"
                    className={`choix-btn ${formAjouter.modeImage === "local" ? "actif" : ""}`}
                    onClick={() => changerModeImage("local")}
                  >
                    Local
                  </button>
                </div>
              </div>

              <div className="bloc-image-corps">
                <div className="bloc-image-champ">
                  {formAjouter.modeImage === "url" ? (
                    <>
                      <input
                        type="text"
                        placeholder="https://..."
                        value={formAjouter.imageUrl}
                        onChange={(e) => changerImageUrl(e.target.value)}
                      />
                      {erreursAjouter.imageUrl ? <div className="erreur">{erreursAjouter.imageUrl}</div> : null}
                    </>
                  ) : (
                    <>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => changerImageFichier(e.target.files?.[0] || null)}
                      />
                      {erreursAjouter.imageFichier ? (
                        <div className="erreur">{erreursAjouter.imageFichier}</div>
                      ) : null}
                    </>
                  )}
                </div>

                <div className="apercu-image">
                  {formAjouter.imageApercu ? (
                    <img src={formAjouter.imageApercu} alt="Aperçu couverture" />
                  ) : (
                    <div className="apercu-vide">
                      <i className="bi bi-image" />
                      <div>Aperçu image</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn-secondaire" onClick={() => setFormOuvert(false)}>
                Annuler
              </button>
              <button type="submit" className="btn-principal" disabled={actionState.type === "save_livre"}>
                {actionState.type === "save_livre" ? (
                  <>
                    <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                    <span>{editionId != null ? "Enregistrement..." : "Ajout..."}</span>
                  </>
                ) : (
                  editionId != null ? "Enregistrer" : "Ajouter"
                )}
              </button>
            </div>
          </form>
        </CollapsibleCard>
      </div>

      <FiltersBar
        title="Filtres actifs"
        resultsLabel="Résultats"
        count={livresFiltres.length}
        total={livres.length}
        filters={filtresActifs}
        onReset={reinitialiserFiltres}
        onResetData={reinitialiserDonnees}
        resetDataLabel="Réinitialiser livres"
      />

      {/* ===== Filtres ===== */}
      <div className="livres-filtres">
        <div className="champ">
          <label>Recherche</label>
          <div className="input-icone">
            <i className="bi bi-search" />
              <input
                type="text"
                placeholder="Titre, auteur ou ISBN..."
                value={recherche}
                onChange={(ev) => {
                  setRecherche(ev.target.value);
                  setPage(1);
                }}
              />
          </div>
        </div>

        <div className="champ">
          <label>Catégorie</label>
          <select
            value={filtreCategorie}
            onChange={(ev) => {
              setFiltreCategorie(ev.target.value);
              setPage(1);
            }}
          >
            <option value="Toutes">Toutes</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="champ">
          <label>Disponibilité</label>
          <select
            value={filtreDispo}
            onChange={(ev) => {
              setFiltreDispo(ev.target.value);
              setPage(1);
            }}
          >
            <option value="Tous">Tous</option>
            <option value="Disponibles">Disponibles</option>
            <option value="Indisponibles">Indisponibles</option>
          </select>
        </div>

        <div className="champ">
          <label>Stock faible</label>
          <select
            value={filtreStockFaible}
            onChange={(ev) => {
              setFiltreStockFaible(ev.target.value);
              setPage(1);
            }}
          >
            <option value="Tous">Tous</option>
            <option value="Oui">Oui</option>
            <option value="Non">Non</option>
          </select>
        </div>

        <div className="champ">
          <label>Trier</label>
          <select
            value={tri}
            onChange={(ev) => {
              setTri(ev.target.value);
              setPage(1);
            }}
          >
            <option value="dateDesc">Date (récent)</option>
            <option value="dateAsc">Date (ancien)</option>
            <option value="titreAsc">Titre (A → Z)</option>
            <option value="titreDesc">Titre (Z → A)</option>
            <option value="dispoDesc">Disponible (↓)</option>
            <option value="dispoAsc">Disponible (↑)</option>
          </select>
        </div>
      </div>

      {/* ===== Table ===== */}
      <div className="bloc-table">
        <div className="table-wrapper">
          <table className="table-livres">
            <thead>
              <tr>
                <th>Livre</th>
                <th>Auteur</th>
                <th>Catégorie</th>
                <th>Stock</th>
                <th>Statut</th>
                <th className="col-actions">Actions</th>
              </tr>
            </thead>

          <tbody>
            {chargement ? (
              [...Array(5)].map((_, idx) => (
                <tr key={`sk-${idx}`} className="skeleton-row">
                  <td><div className="skeleton-cell lg" /></td>
                  <td><div className="skeleton-cell" /></td>
                  <td><div className="skeleton-cell" /></td>
                  <td><div className="skeleton-cell" /></td>
                  <td><div className="skeleton-cell" /></td>
                  <td><div className="skeleton-cell" /></td>
                </tr>
              ))
            ) : livresPage.length === 0 ? (
              <tr>
                <td colSpan={6} className="vide">
                  <EmptyState
                    icon="bi-book"
                    title="Aucun livre trouvé"
                    description="Aucun livre ne correspond aux filtres actuels."
                    actionLabel="Réinitialiser les filtres"
                    onAction={reinitialiserFiltres}
                  />
                </td>
              </tr>
            ) : (
                livresPage.map((l) => {
                  const statut = statutLivre(l);
                  return (
                    <tr key={l.id}>
                      <td>
                        <div className="livre-cellule">
                          <img
                            className="couverture"
                            src={coverSrc(l.couverture)}
                            alt={l.titre}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = DEFAULT_BOOK_COVER_ICON;
                            }}
                          />
                          <div>
                            <div className="livre-titre">
                              <Link className="livres-link" to={`/livres/${l.id}`}>
                                {l.titre}
                              </Link>
                            </div>
                            <div className="livre-isbn">Durée emprunt: {l.dureeEmpruntJours ?? 14} jour(s)</div>
                            <div className="livre-isbn">{l.isbn ? `ISBN : ${l.isbn}` : "ISBN : -"}</div>
                            <div className="livre-isbn">Ajouté le {formatDateFR(l.dateAjout) || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td>{l.auteur}</td>
                      <td>
                        <Link className="badge badge-categorie livres-link-badge" to="/categories">
                          {l.categorie}
                        </Link>
                      </td>
                      <td className="stock-cellule">
                        <div className="stock-nombre">{l.stockDisponible} <span>/ {l.stockTotal}</span></div>
                        <div className="stock-mini">Disponible / Total</div>
                      </td>
                      <td>
                        <span className={`badge badge-statut ${statut.type}`}>{statut.libelle}</span>
                      </td>
                      <td className="actions">
                        <button
                          className="btn-icone action-view"
                          type="button"
                          title="Voir"
                          onClick={() => navigation(`/livres/${l.id}`)}
                        >
                          <i className="bi bi-eye" />
                        </button>
                        <button
                          className="btn-icone action-edit"
                          type="button"
                          title="Modifier"
                          onClick={() => ouvrirFormEdition(l)}
                        >
                          <i className="bi bi-pencil" />
                        </button>
                        <button
                          className="btn-icone danger"
                          type="button"
                          title="Supprimer"
                          onClick={() => supprimerLivre(l)}
                          disabled={actionState.type === "delete_livre"}
                        >
                          {actionState.type === "delete_livre" && actionState.id === l.id ? (
                            <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                          ) : (
                            <i className="bi bi-trash" />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="pagination-zone">
          <div className="pagination-info">
            {livresFiltres.length === 0 ? "0" : `${debut + 1}-${Math.min(fin, livresFiltres.length)}`} sur {livresFiltres.length}
          </div>

          <div className="pagination-controls">
            <button
              className="btn-page"
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pageSafe === 1}
              title="Précédent"
            >
              <i className="bi bi-chevron-left" />
            </button>

            <div className="pagination-page">
              Page <strong>{pageSafe}</strong> / {totalPages}
            </div>

            <button
              className="btn-page"
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={pageSafe === totalPages}
              title="Suivant"
            >
              <i className="bi bi-chevron-right" />
            </button>

            <select
              value={parPage}
              onChange={(e) => {
                setParPage(Number(e.target.value));
                setPage(1);
              }}
              className="select-parpage"
            >
              <option value={7}>7 / page</option>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

function CarteStat({ couleur, icone, nom, valeur }) {
  return (
    <div className={`stats-carte ${couleur}`}>
      <div>
        <div className="stats-nom">{nom}</div>
        <div className="stats-valeur">{valeur}</div>
      </div>
      <div className="stats-icone">
        <i className={`bi ${icone}`} />
      </div>
    </div>
  );
}







