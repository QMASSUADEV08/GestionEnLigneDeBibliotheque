import { useEffect, useMemo, useRef, useState } from "react";
import "../styles/reservations.css";
import { Link, useSearchParams } from "react-router-dom";
import CollapsibleCard from "../components/CollapsibleCard";
import FiltersBar from "../components/FiltersBar";
import EmptyState from "../components/EmptyState";
import ActionModal from "../components/ActionModal";
import { useDataStore } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { getReservationLabel } from "../utils/status";
import { api } from "../services/api";
import { formatDateFR } from "../utils/date";
import { DEFAULT_AVATAR_ICON, avatarSrc } from "../utils/avatar";
import { DEFAULT_BOOK_COVER_ICON, coverSrc } from "../utils/bookCover";

function dateISO(dateObj = new Date()) {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
  const dd = String(dateObj.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function ReservationsGestion() {
  const [searchParams, setSearchParams] = useSearchParams();
  const prefillDoneRef = useRef(false);
  const [formOuvert, setFormOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState("Toutes");
  const [statut, setStatut] = useState("tous");
  const [tri, setTri] = useState("recent");

  const {
    reservations: reservationsStore,
    utilisateurs: utilisateursStore,
    livres: livresStore,
    settings: settingsStore,
    demoMode
  } = useDataStore();
  const { data: liste, setData: setListe, reset: resetReservations } = reservationsStore;
  const { data: utilisateurs } = utilisateursStore;
  const { data: livres } = livresStore;
  const { data: settings } = settingsStore;
  const [chargement, setChargement] = useState(true);

  const [form, setForm] = useState({
    nom: "",
    email: "",
    livre: "",
    categorie: "Toutes"
  });
  const [erreurs, setErreurs] = useState({});
  const [actionMenuId, setActionMenuId] = useState(null);
  const [dialog, setDialog] = useState({ open: false, title: "", message: "", tone: "warn" });

  const categories = useMemo(() => {
    const set = new Set((livres || []).map((l) => l.categorie).filter(Boolean));
    return ["Toutes", ...Array.from(set)];
  }, [livres]);
  const utilisateursSuggestions = useMemo(
    () =>
      (utilisateurs || [])
        .map((u) => ({
          nom: (u.nom || "").trim(),
          email: (u.email || "").trim()
        }))
        .filter((u) => u.nom || u.email),
    [utilisateurs]
  );
  const livresSuggestions = useMemo(() => {
    const categorieActive = (form.categorie || "Toutes").trim().toLowerCase();
    return (livres || [])
      .filter((l) => {
        if (categorieActive === "toutes") return true;
        return (l.categorie || "").trim().toLowerCase() === categorieActive;
      })
      .map((l) => ({
        titre: (l.titre || "").trim(),
        categorie: (l.categorie || "").trim()
      }))
      .filter((l) => l.titre);
  }, [livres, form.categorie]);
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
  const { push } = useToast();

  function openDialog(message, tone = "warn", title = "Action impossible") {
    setDialog({ open: true, title, message, tone });
  }

  useEffect(() => {
    const t = setTimeout(() => setChargement(false), 300);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (prefillDoneRef.current) return;

    const userIdParam = searchParams.get("userId");
    const emailParam = searchParams.get("email");
    const livreIdParam = searchParams.get("livreId");
    const livreParam = searchParams.get("livre");
    const hasPrefill = Boolean(userIdParam || emailParam || livreIdParam || livreParam);
    if (!hasPrefill) {
      prefillDoneRef.current = true;
      return;
    }

    let user = null;
    if (userIdParam) {
      user = (utilisateurs || []).find((u) => String(u.id) === String(userIdParam)) || null;
    } else if (emailParam) {
      user = (utilisateurs || []).find((u) => (u.email || "").toLowerCase() === String(emailParam).toLowerCase()) || null;
    }

    let livrePrefill = null;
    if (livreIdParam) {
      livrePrefill = (livres || []).find((l) => String(l.id) === String(livreIdParam)) || null;
    } else if (livreParam) {
      livrePrefill = (livres || []).find((l) => (l.titre || "").toLowerCase() === String(livreParam).toLowerCase()) || null;
    }

    if ((userIdParam || emailParam) && !user) return;
    if ((livreIdParam || livreParam) && !livrePrefill) return;

    queueMicrotask(() => {
      setForm((prev) => ({
        ...prev,
        nom: user?.nom || prev.nom,
        email: user?.email || prev.email,
        livre: livrePrefill?.titre || prev.livre,
        categorie: livrePrefill?.categorie || prev.categorie
      }));
      setFormOuvert(true);
    });
    prefillDoneRef.current = true;

    const next = new URLSearchParams(searchParams);
    ["userId", "email", "livreId", "livre"].forEach((k) => next.delete(k));
    setSearchParams(next, { replace: true });
  }, [searchParams, utilisateurs, livres, setSearchParams]);

  const listeFiltree = useMemo(() => {
    let resultat = [...liste];
    const q = recherche.trim().toLowerCase();

    if (q) {
      resultat = resultat.filter((r) => {
        const nom = (r.utilisateur?.nom || "").toLowerCase();
        const email = (r.utilisateur?.email || "").toLowerCase();
        const livre = (r.livre?.titre || "").toLowerCase();
        return nom.includes(q) || email.includes(q) || livre.includes(q) || String(r.id).toLowerCase().includes(q);
      });
    }

    if (categorie !== "Toutes") {
      resultat = resultat.filter((r) => r.livre?.categorie === categorie);
    }

    if (statut !== "tous") {
      resultat = resultat.filter((r) => r.statut === statut);
    }

    if (tri === "recent") {
      resultat.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    } else if (tri === "ancien") {
      resultat.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    }

    return resultat;
  }, [liste, recherche, categorie, statut, tri]);

  const filtresActifs = useMemo(() => {
    const triLabels = {
      recent: "Date (récent)",
      ancien: "Date (ancien)"
    };
    const items = [];
    if (recherche.trim()) items.push({ label: "Recherche", value: recherche.trim() });
    if (categorie !== "Toutes") items.push({ label: "Catégorie", value: categorie });
    if (statut !== "tous") items.push({ label: "Statut", value: statutLabel(statut) });
    if (tri !== "recent") items.push({ label: "Tri", value: triLabels[tri] || tri });
    return items;
  }, [recherche, categorie, statut, tri]);

  function statutLabel(s) {
    return getReservationLabel(s);
  }

  function badgeClasse(s) {
    if (s === "active") return "bleu";
    if (s === "notifiee") return "vert";
    if (s === "confirmee") return "bleu";
    if (s === "expiree") return "orange";
    if (s === "terminee") return "gris";
    if (s === "annulee") return "gris";
    return "gris";
  }

  function utilisateurIdFromRow(r) {
    return r.utilisateur?.id || utilisateurByEmail.get((r.utilisateur?.email || "").toLowerCase()) || null;
  }

  function livreIdFromRow(r) {
    return r.livre?.id || livreByTitre.get((r.livre?.titre || "").toLowerCase()) || null;
  }

  function updateStatut(id, nouveau) {
    setListe((prev) =>
      prev.map((r) => (r.id === id ? { ...r, statut: nouveau } : r))
    );
    push(`Statut mis à jour : ${getReservationLabel(nouveau)}.`, "info");
  }

  async function notifierReservation(id) {
    try {
      await api.updateReservationStatut(id, { statut: "notifiee" });
      const fresh = await api.getReservations();
      setListe(fresh);
      updateStatut(id, "notifiee");
    } catch (err) {
      const msg = err.message || "Erreur de mise a jour.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  async function terminerReservation(id) {
    const ok = window.confirm("Marquer cette réservation comme retirée ?");
    if (!ok) return;
    try {
      await api.updateReservationStatut(id, { statut: "terminee" });
      const fresh = await api.getReservations();
      setListe(fresh);
      updateStatut(id, "terminee");
    } catch (err) {
      const msg = err.message || "Erreur de mise a jour.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  async function expirerReservation(id) {
    const ok = window.confirm("Marquer cette réservation comme expirée ?");
    if (!ok) return;
    try {
      await api.updateReservationStatut(id, { statut: "expiree" });
      const fresh = await api.getReservations();
      setListe(fresh);
      updateStatut(id, "expiree");
    } catch (err) {
      const msg = err.message || "Erreur de mise a jour.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  async function supprimerReservation(id) {
    const ok = window.confirm("Supprimer cette réservation ?");
    if (!ok) return;
    try {
      await api.deleteReservation(id);
      const fresh = await api.getReservations();
      setListe(fresh);
      push("Réservation supprimée.", "warn");
    } catch (err) {
      const msg = err.message || "Erreur de suppression.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  function validerForm() {
    const e = {};
    if (!form.nom.trim()) e.nom = "Nom obligatoire";
    if (!form.email.trim()) e.email = "Email obligatoire";
    if (!form.livre.trim()) e.livre = "Livre obligatoire";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email invalide";
    const emailNormalise = form.email.trim().toLowerCase();
    if (
      emailNormalise &&
      !utilisateurs.some((u) => (u.email || "").toLowerCase() === emailNormalise)
    ) {
      e.email = "Utilisateur introuvable. Créez d'abord le compte.";
    }
    const livreNormalise = form.livre.trim().toLowerCase();
    if (
      livreNormalise &&
      !livres.some((l) => (l.titre || "").toLowerCase() === livreNormalise)
    ) {
      e.livre = "Livre introuvable.";
    }
    if (livreNormalise) {
      const livreChoisi = livres.find((l) => (l.titre || "").toLowerCase() === livreNormalise);
      const stockDispo = Number(livreChoisi?.stockDisponible ?? livreChoisi?.stock_disponible ?? 0);
      if (stockDispo > 0) {
        e.livre = "Livre disponible: utilisez une demande d'emprunt.";
      }
    }
    if (emailNormalise) {
      const maxRes = Number(settings?.systeme?.reservations?.maxReservationsActivesParUtilisateur || 0);
      const interdireDouble = Boolean(settings?.systeme?.reservations?.interdireDoubleReservationMemeLivre);
      const actives = liste.filter(
        (x) =>
          (x.utilisateur?.email || "").toLowerCase() === emailNormalise &&
          (x.statut === "active" || x.statut === "notifiee")
      );
      if (maxRes > 0 && actives.length >= maxRes) {
        e.email = `Limite de réservations atteinte (${maxRes}).`;
      }
      if (interdireDouble && form.livre.trim()) {
        const titre = form.livre.trim().toLowerCase();
        const deja = actives.some((x) => (x.livre?.titre || "").toLowerCase() === titre);
        if (deja) e.livre = "Réservation déjà active pour ce livre.";
      }
    }
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  function handleNomChange(value) {
    const nom = value;
    const match = (utilisateurs || []).find(
      (u) => (u.nom || "").trim().toLowerCase() === nom.trim().toLowerCase()
    );
    setForm((p) => ({
      ...p,
      nom,
      email: match?.email || p.email
    }));
  }

  function handleEmailChange(value) {
    const email = value;
    const match = (utilisateurs || []).find(
      (u) => (u.email || "").trim().toLowerCase() === email.trim().toLowerCase()
    );
    setForm((p) => ({
      ...p,
      email,
      nom: match?.nom || p.nom
    }));
  }

  function handleLivreChange(value) {
    const livre = value;
    const match = (livres || []).find(
      (l) => (l.titre || "").trim().toLowerCase() === livre.trim().toLowerCase()
    );
    setForm((p) => ({
      ...p,
      livre,
      categorie: match?.categorie || p.categorie
    }));
  }

  function handleCategorieChange(value) {
    setForm((p) => {
      const livreCourant = p.livre.trim().toLowerCase();
      const livreToujoursValide =
        !livreCourant ||
        (livres || []).some((l) => {
          const memeTitre = (l.titre || "").trim().toLowerCase() === livreCourant;
          if (!memeTitre) return false;
          if ((value || "Toutes") === "Toutes") return true;
          return (l.categorie || "").trim().toLowerCase() === value.trim().toLowerCase();
        });
      return {
        ...p,
        categorie: value,
        livre: livreToujoursValide ? p.livre : ""
      };
    });
  }

  async function creerReservation(e) {
    e.preventDefault();
    if (!validerForm()) return;

    const date = dateISO(new Date());

    try {
      await api.createReservation({
        email: form.email.trim(),
        livre: form.livre.trim(),
        date_reservation: date,
        statut: "active",
        file_attente: 1,
        expiration: null
      });
      const fresh = await api.getReservations();
      setListe(fresh);
    } catch (err) {
      const msg = err.message || "Erreur de creation.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
      return;
    }
    setForm({ nom: "", email: "", livre: "", categorie: "Toutes" });
    setErreurs({});
    setFormOuvert(false);
    push("Réservation créée avec succès.", "success");
  }

  function reinitialiserFiltres() {
    setRecherche("");
    setCategorie("Toutes");
    setStatut("tous");
    setTri("recent");
  }

  async function reinitialiserDonnees() {
    const ok = window.confirm("Réinitialiser la liste des réservations ?");
    if (!ok) return;
    if (demoMode) {
      resetReservations();
      push("Données réservations réinitialisées (démo).", "warn");
      return;
    }
    try {
      const fresh = await api.getReservations();
      setListe(fresh);
      push("Données réservations rechargées.", "info");
    } catch (err) {
      const msg = err.message || "Erreur de rechargement.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  function exporterExcel() {
    const lignes = [
      ["ID", "Utilisateur", "Email", "Livre", "Catégorie", "Date", "File", "Expiration", "Statut"]
    ];

    listeFiltree.forEach((r) => {
      lignes.push([
        r.id,
        r.utilisateur?.nom || "",
        r.utilisateur?.email || "",
        r.livre?.titre || "",
        r.livre?.categorie || "",
        formatDateFR(r.date),
        String(r.file ?? ""),
        formatDateFR(r.expiration),
        statutLabel(r.statut)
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
    a.download = `reservations_${date}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    push("Export Excel prêt.", "success");
  }

  function exporterPDF() {
    const date = new Date().toISOString().slice(0, 10);
    const lignes = listeFiltree
      .map(
        (r) => `
          <tr>
            <td>${r.id}</td>
            <td>${r.utilisateur?.nom || ""}</td>
            <td>${r.utilisateur?.email || ""}</td>
            <td>${r.livre?.titre || ""}</td>
            <td>${r.livre?.categorie || ""}</td>
            <td>${formatDateFR(r.date)}</td>
            <td style="text-align:center;">${r.file ?? ""}</td>
            <td>${formatDateFR(r.expiration)}</td>
            <td>${statutLabel(r.statut)}</td>
          </tr>
        `
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>Réservations - ${date}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
            h2 { margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; font-size: 12px; }
            th { background: #f9fafb; text-align: left; }
          </style>
        </head>
        <body>
          <h2>Liste des réservations (${date})</h2>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Utilisateur</th>
                <th>Email</th>
                <th>Livre</th>
                <th>Catégorie</th>
                <th>Date</th>
                <th>File</th>
                <th>Expiration</th>
                <th>Statut</th>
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
    <div className="res">
      <ActionModal
        open={dialog.open}
        title={dialog.title}
        message={dialog.message}
        tone={dialog.tone}
        onClose={() => setDialog({ open: false, title: "", message: "", tone: "warn" })}
      />
      <div className="res-entete">
        <div>
          <h2 className="res-titre">Gestion des réservations</h2>
          <div className="res-sous-titre">Filtrer, suivre et traiter les réservations</div>
        </div>

        <div className="res-entete-actions">
          <div className="res-export">
            <button type="button" className="res-btn res-btn-secondaire" onClick={exporterExcel} title="Exporter en CSV">
              <i className="bi bi-download" />
              <span>Exporter</span>
            </button>
            <div className="res-export-actions">
              <button type="button" onClick={exporterExcel}>Excel (CSV)</button>
              <button type="button" onClick={exporterPDF}>PDF</button>
            </div>
          </div>
          <Link to="/reservations" className="res-btn res-btn-secondaire">
            <i className="bi bi-arrow-left" />
            <span>Retour</span>
          </Link>
        </div>
      </div>

      <CollapsibleCard
        title="Créer une réservation"
        subtitle="Créer une réservation pour un utilisateur"
        open={formOuvert}
        onToggle={() => setFormOuvert((v) => !v)}
        actionOpenLabel="Ouvrir"
        actionCloseLabel="Fermer"
        className="res-form"
        buttonClassName="res-btn res-btn-secondaire"
      >
        <form className="res-form-grille" onSubmit={creerReservation}>
          <div className="res-champ">
            <label>Nom utilisateur</label>
            <input
              className="res-input"
              value={form.nom}
              onChange={(e) => handleNomChange(e.target.value)}
              placeholder="Ex: Aminata Traoré"
              list="res-users-nom"
            />
            <datalist id="res-users-nom">
              {utilisateursSuggestions.map((u) => (
                <option key={`nom-${u.email || u.nom}`} value={u.nom}>
                  {u.email}
                </option>
              ))}
            </datalist>
            {erreurs.nom ? <div className="res-erreur">{erreurs.nom}</div> : null}
          </div>

          <div className="res-champ">
            <label>Email</label>
            <input
              className="res-input"
              value={form.email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder="Ex: aminata@email.com"
              list="res-users-email"
            />
            <datalist id="res-users-email">
              {utilisateursSuggestions.map((u) => (
                <option key={`email-${u.email || u.nom}`} value={u.email}>
                  {u.nom}
                </option>
              ))}
            </datalist>
            <div className="res-aide">
              L'utilisateur doit exister.
              {settings?.systeme?.reservations?.maxReservationsActivesParUtilisateur
                ? ` Max ${settings.systeme.reservations.maxReservationsActivesParUtilisateur} réservations actives.`
                : ""}
              {settings?.systeme?.reservations?.interdireDoubleReservationMemeLivre
                ? " Pas de double réservation."
                : ""}
            </div>
            {erreurs.email ? <div className="res-erreur">{erreurs.email}</div> : null}
          </div>

          <div className="res-champ">
            <label>Livre</label>
            <input
              className="res-input"
              value={form.livre}
              onChange={(e) => handleLivreChange(e.target.value)}
              placeholder="Ex: Clean Code"
              list="res-livres"
            />
            <datalist id="res-livres">
              {livresSuggestions.map((l) => (
                <option key={`livre-${l.titre}`} value={l.titre}>
                  {l.categorie}
                </option>
              ))}
            </datalist>
            {erreurs.livre ? <div className="res-erreur">{erreurs.livre}</div> : null}
          </div>

          <div className="res-champ">
            <label>Catégorie</label>
            <select
              className="res-select"
              value={form.categorie}
              onChange={(e) => handleCategorieChange(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="res-form-actions">
            <button type="submit" className="res-btn res-btn-principal">Créer</button>
          </div>
        </form>
      </CollapsibleCard>

      <FiltersBar
        title="Filtres actifs"
        resultsLabel="Résultats"
        count={listeFiltree.length}
        total={liste.length}
        filters={filtresActifs}
        onReset={reinitialiserFiltres}
        onResetData={reinitialiserDonnees}
        resetDataLabel="Réinitialiser réservations"
      />

      <div className="res-bloc res-filtres">
        <div className="res-recherche">
          <i className="bi bi-search" />
          <input
            type="text"
            placeholder="Rechercher (id, nom, email, livre...)"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>

        <select className="res-select" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select className="res-select" value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="tous">Tous</option>
          <option value="active">Actives</option>
          <option value="notifiee">Notifiées</option>
          <option value="confirmee">Confirmées</option>
          <option value="expiree">Expirées</option>
          <option value="terminee">Terminées</option>
          <option value="annulee">Annulées</option>
        </select>

        <select className="res-select" value={tri} onChange={(e) => setTri(e.target.value)}>
          <option value="recent">Date (récent)</option>
          <option value="ancien">Date (ancien)</option>
        </select>
      </div>

      <div className="res-table-bloc">
        <table className="res-table">
          <thead>
            <tr>
              <th>Réservation</th>
              <th>Utilisateur</th>
              <th>Livre</th>
              <th>Statut</th>
              <th>File</th>
              <th>Expiration</th>
              <th>Actions</th>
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
                  <td><div className="skeleton-cell" /></td>
                </tr>
              ))
            ) : listeFiltree.length === 0 ? (
              <tr>
                <td colSpan={7} className="res-vide">
                  <EmptyState
                    icon="bi-calendar2-check"
                    title="Aucune réservation trouvée"
                    description="Aucune réservation ne correspond aux filtres actuels."
                    actionLabel="Réinitialiser les filtres"
                    onAction={reinitialiserFiltres}
                  />
                </td>
              </tr>
            ) : (
              listeFiltree.map((r) => (
                <tr key={r.id}>
                  <td className="res-td">
                    <div className="res-cell-nom">{r.id}</div>
                    <div className="res-cell-mini">{formatDateFR(r.date)}</div>
                  </td>
                  <td>
                    <div className="res-cell-utilisateur">
                      <img
                        src={avatarSrc(r.utilisateur.photo)}
                        alt={r.utilisateur.nom}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = DEFAULT_AVATAR_ICON;
                        }}
                      />
                      <div>
                        <div className="res-cell-nom">
                          {utilisateurIdFromRow(r) ? (
                            <Link className="res-link" to={`/utilisateurs/${utilisateurIdFromRow(r)}`}>
                              {r.utilisateur.nom}
                            </Link>
                          ) : (
                            r.utilisateur.nom
                          )}
                        </div>
                        <div className="res-cell-mini">{r.utilisateur.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="res-cell-livre">
                      <img
                        src={coverSrc(r.livre.image)}
                        alt={r.livre.titre}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = DEFAULT_BOOK_COVER_ICON;
                        }}
                      />
                      <div>
                        <div className="res-cell-nom">
                          {livreIdFromRow(r) ? (
                            <Link className="res-link" to={`/livres/${livreIdFromRow(r)}`}>
                              {r.livre.titre}
                            </Link>
                          ) : (
                            r.livre.titre
                          )}
                        </div>
                        <div className="res-cell-mini">
                          {r.livre.categorie ? (
                            <Link className="res-link res-link-mini" to="/categories">
                              {r.livre.categorie}
                            </Link>
                          ) : (
                            r.livre.categorie
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`res-badge res-badge-${badgeClasse(r.statut)}`}>
                      {statutLabel(r.statut)}
                    </span>
                  </td>
                  <td className="res-td">{r.file}</td>
                  <td className="res-td">{r.expiration ? formatDateFR(r.expiration) : "—"}</td>
                  <td>
                    <div className="res-actions">
                      <div className="res-actions-wrap">
                        <button
                          className="res-menu-btn"
                          type="button"
                          onClick={() => setActionMenuId((prev) => (prev === r.id ? null : r.id))}
                          title="Actions"
                        >
                          <i className="bi bi-three-dots-vertical" />
                        </button>
                        {actionMenuId === r.id ? (
                          <div className="res-menu-actions">
                            <button
                              type="button"
                              disabled={r.statut === "notifiee" || r.statut === "terminee" || r.statut === "expiree"}
                              onClick={() => {
                                setActionMenuId(null);
                                notifierReservation(r.id);
                              }}
                            >
                              <i className="bi bi-bell" />
                              Notifier
                            </button>
                            <button
                              type="button"
                              disabled={r.statut === "terminee"}
                              onClick={() => {
                                setActionMenuId(null);
                                terminerReservation(r.id);
                              }}
                            >
                              <i className="bi bi-check2-circle" />
                              Marquer retirée
                            </button>
                            <button
                              type="button"
                              disabled={r.statut !== "notifiee"}
                              onClick={() => {
                                setActionMenuId(null);
                                expirerReservation(r.id);
                              }}
                            >
                              <i className="bi bi-hourglass-split" />
                              Expirer
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionMenuId(null);
                                supprimerReservation(r.id);
                              }}
                            >
                              <i className="bi bi-trash3" />
                              Supprimer
                            </button>
                          </div>
                        ) : null}
                      </div>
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

