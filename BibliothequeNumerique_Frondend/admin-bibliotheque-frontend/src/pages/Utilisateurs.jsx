import { useEffect, useMemo, useState } from "react";
import { mockUtilisateurs } from "../services/mockData";
import { useNavigate } from "react-router-dom";
import "../styles/utilisateurs.css";
import CollapsibleCard from "../components/CollapsibleCard";
import FiltersBar from "../components/FiltersBar";
import EmptyState from "../components/EmptyState";
import { useDataStore } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { formatDateFR } from "../utils/date";
import { DEFAULT_AVATAR_ICON, avatarSrc } from "../utils/avatar";
import { api } from "../services/api";

export default function Utilisateurs() {
  const navigation = useNavigate();
  const [formOuvert, setFormOuvert] = useState(false);
  const [form, setForm] = useState({
    nom: "",
    genre: "Homme",
    email: "",
    role: "Lecteur",
    statut: "Actif",
    photo: ""
  });
  const [erreurs, setErreurs] = useState({});
  const [infoCreation, setInfoCreation] = useState("");
  const [actionFeedback, setActionFeedback] = useState({ type: "", text: "" });
  const [dialog, setDialog] = useState({ open: false, type: "warn", text: "" });
  const [actionState, setActionState] = useState({ type: null, id: null });

  const [recherche, setRecherche] = useState("");
  const [role, setRole] = useState("Tous");
  const [statut, setStatut] = useState("Tous");
  const [tri, setTri] = useState("recent");
  const [empruntsActifsSeulement, setEmpruntsActifsSeulement] = useState(false);

  const [page, setPage] = useState(1);
  const [parPage, setParPage] = useState(10);

  // pour demo UI (plus tard: backend)
  const { utilisateurs: utilisateursStore, demoMode } = useDataStore();
  const { data: liste, setData: setListe, reset: resetUtilisateurs } = utilisateursStore;
  const { push } = useToast();

  const stats = useMemo(() => {
    const total = liste.length;
    const actifs = liste.filter((u) => u.statut === "Actif").length;
    const bloques = liste.filter((u) => u.statut === "Bloqué").length;
    const maintenant = new Date();
    const nouveauxMois = liste.filter((u) => {
      if (!u.dateInscription) return false;
      const d = new Date(u.dateInscription);
      const diff = (maintenant - d) / (1000 * 60 * 60 * 24);
      return diff <= 30;
    }).length;
    return { total, actifs, bloques, nouveauxMois };
  }, [liste]);

  function normalizeUsers(list) {
    return (list || []).map((u) => ({
      id: u.id,
      nom: u.nom,
      genre: u.genre || "",
      email: u.email,
      role: u.role,
      statut: u.statut,
      photo: u.photo || "",
      empruntsActifs: Number(u.empruntsActifs ?? u.emprunts_actifs ?? 0),
      empruntsRetard: Number(u.empruntsRetard ?? u.emprunts_retard ?? 0),
      reservationsActives: Number(u.reservationsActives ?? u.reservations_actives ?? 0),
      dateInscription: u.dateInscription || (u.created_at ? u.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10))
    }));
  }

  useEffect(() => {
    if (liste.some((u) => u.created_at || u.password_hash)) {
      queueMicrotask(() => setListe(normalizeUsers(liste)));
    }
  }, [liste, setListe]);

  useEffect(() => {
    if (!actionFeedback.text) return;
    const t = setTimeout(() => setActionFeedback({ type: "", text: "" }), 3500);
    return () => clearTimeout(t);
  }, [actionFeedback]);

  useEffect(() => {
    if (!infoCreation) return;
    const t = setTimeout(() => setInfoCreation(""), 5000);
    return () => clearTimeout(t);
  }, [infoCreation]);
  const roles = mockUtilisateurs.roles;
  const statuts = mockUtilisateurs.statuts;

  const listeFiltre = useMemo(() => {
    let resultat = [...liste];

    // recherche nom/email
    const q = recherche.trim().toLowerCase();
    if (q) {
      resultat = resultat.filter((u) => {
        const nom = (u.nom || "").toLowerCase();
        const email = (u.email || "").toLowerCase();
        return nom.includes(q) || email.includes(q);
      });
    }

    // filtre rôle
    if (role !== "Tous") {
      resultat = resultat.filter((u) => u.role === role);
    }

    // filtre statut
    if (statut !== "Tous") {
      resultat = resultat.filter((u) => u.statut === statut);
    }

    // emprunts actifs seulement
    if (empruntsActifsSeulement) {
      resultat = resultat.filter((u) => (u.empruntsActifs || 0) > 0);
    }

    // tri
    if (tri === "recent") {
      resultat.sort((a, b) => new Date(b.dateInscription) - new Date(a.dateInscription));
    } else if (tri === "ancien") {
      resultat.sort((a, b) => new Date(a.dateInscription) - new Date(b.dateInscription));
    } else if (tri === "nomAZ") {
      resultat.sort((a, b) => (a.nom || "").localeCompare(b.nom || ""));
    } else if (tri === "nomZA") {
      resultat.sort((a, b) => (b.nom || "").localeCompare(a.nom || ""));
    }

    return resultat;
  }, [liste, recherche, role, statut, tri, empruntsActifsSeulement]);

  const filtresActifs = useMemo(() => {
    const triLabels = {
      recent: "Inscription (récent)",
      ancien: "Inscription (ancien)",
      nomAZ: "Nom A→Z",
      nomZA: "Nom Z→A"
    };
    const items = [];
    if (recherche.trim()) items.push({ label: "Recherche", value: recherche.trim() });
    if (role !== "Tous") items.push({ label: "Rôle", value: role });
    if (statut !== "Tous") items.push({ label: "Statut", value: statut });
    if (empruntsActifsSeulement) items.push({ label: "Emprunts", value: "Actifs seulement" });
    if (tri !== "recent") items.push({ label: "Tri", value: triLabels[tri] || tri });
    return items;
  }, [recherche, role, statut, tri, empruntsActifsSeulement]);

  const total = listeFiltre.length;
  const totalPages = Math.max(1, Math.ceil(total / parPage));
  const pageSafe = Math.min(page, totalPages);

  const debut = (pageSafe - 1) * parPage;
  const fin = debut + parPage;
  const itemsPage = listeFiltre.slice(debut, fin);

  function changerPage(nouvellePage) {
    const p = Math.min(Math.max(1, nouvellePage), totalPages);
    setPage(p);
  }

  async function basculerStatut(id) {
    const utilisateur = liste.find((u) => u.id === id);
    if (!utilisateur) {
      push("Utilisateur introuvable.", "warn");
      return;
    }
    const nouveauStatut = utilisateur.statut === "Actif" ? "Bloqué" : "Actif";
    setActionState({ type: "toggle_user", id });
    try {
      await api.updateUtilisateur(id, { ...utilisateur, statut: nouveauStatut });
      const fresh = await api.getUtilisateurs();
      setListe(normalizeUsers(fresh));
      setActionFeedback({ type: "", text: "" });
      push("Statut utilisateur mis à jour.", "info");
    } catch (err) {
      const msg = err.message || "Erreur de mise à jour.";
      setActionFeedback({ type: "error", text: msg });
      setDialog({ open: true, type: "error", text: msg });
      push(msg, "error");
    } finally {
      setActionState({ type: null, id: null });
    }
  }

  async function supprimerUtilisateur(id) {
    const utilisateur = liste.find((u) => u.id === id);
    if (!utilisateur) {
      push("Utilisateur introuvable.", "warn");
      return;
    }
    if (utilisateur && (utilisateur.empruntsActifs || 0) > 0) {
      const msg = `Suppression impossible : ${utilisateur.nom} a ${utilisateur.empruntsActifs} emprunt(s) en cours.`;
      setActionFeedback({ type: "warn", text: msg });
      setDialog({ open: true, type: "warn", text: msg });
      push(msg, "warn");
      return;
    }
    const ok = window.confirm("Confirmer la suppression de cet utilisateur ?");
    if (!ok) return;
    setActionState({ type: "delete_user", id });
    try {
      await api.deleteUtilisateur(id);
      const fresh = await api.getUtilisateurs();
      setListe(normalizeUsers(fresh));
      setActionFeedback({ type: "success", text: "Utilisateur supprime avec succes." });
      push("Utilisateur supprimé.", "warn");
    } catch (err) {
      const msg = err.message || "Erreur de suppression.";
      const level = err?.status === 409 ? "warn" : "error";
      setActionFeedback({ type: level, text: msg });
      setDialog({ open: true, type: level, text: msg });
      push(msg, level);
    } finally {
      setActionState({ type: null, id: null });
    }
  }

  function exporterExcel() {
    const lignes = [
      ["Nom", "Email", "Rôle", "Statut", "Emprunts actifs", "Réservations", "Inscription"]
    ];

    listeFiltre.forEach((u) => {
      lignes.push([
        u.nom,
        u.email,
        u.role,
        u.statut,
        String(u.empruntsActifs ?? 0),
        String(u.reservationsActives ?? 0),
        formatDateFR(u.dateInscription)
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
    a.download = `utilisateurs_${date}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    push("Export Excel prêt.", "success");
  }

  function exporterPDF() {
    const date = new Date().toISOString().slice(0, 10);
    const lignes = listeFiltre
      .map(
        (u) => `
          <tr>
            <td>${u.nom || ""}</td>
            <td>${u.email || ""}</td>
            <td>${u.role || ""}</td>
            <td>${u.statut || ""}</td>
            <td style="text-align:center;">${u.empruntsActifs ?? 0}</td>
            <td style="text-align:center;">${u.reservationsActives ?? 0}</td>
            <td>${formatDateFR(u.dateInscription)}</td>
          </tr>
        `
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>Utilisateurs - ${date}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
            h2 { margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; font-size: 12px; }
            th { background: #f9fafb; text-align: left; }
          </style>
        </head>
        <body>
          <h2>Liste des utilisateurs (${date})</h2>
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Emprunts actifs</th>
                <th>Réservations</th>
                <th>Inscription</th>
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

  function reinitialiserFiltres() {
    setRecherche("");
    setRole("Tous");
    setStatut("Tous");
    setTri("recent");
    setEmpruntsActifsSeulement(false);
    setPage(1);
    setParPage(10);
  }

  async function reinitialiserDonnees() {
    const ok = window.confirm("Réinitialiser la liste des utilisateurs ?");
    if (!ok) return;
    if (demoMode) {
      resetUtilisateurs();
      push("Données utilisateurs réinitialisées (démo).", "warn");
      return;
    }
    try {
      const fresh = await api.getUtilisateurs();
      setListe(normalizeUsers(fresh));
      push("Données utilisateurs rechargées.", "info");
    } catch (err) {
      push(err.message || "Erreur de rechargement.", "error");
    }
  }

  function genererMotDePasse() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    let res = "";
    for (let i = 0; i < 10; i += 1) {
      res += chars[Math.floor(Math.random() * chars.length)];
    }
    return res;
  }

  function validerForm() {
    const e = {};
    if (!form.nom.trim()) e.nom = "Le nom est obligatoire.";
    if (!form.genre.trim()) e.genre = "Le genre est obligatoire.";
    if (!form.email.trim()) e.email = "L'email est obligatoire.";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      e.email = "Email invalide.";
    }
    const emailNormalise = form.email.trim().toLowerCase();
    if (emailNormalise && liste.some((u) => (u.email || "").toLowerCase() === emailNormalise)) {
      e.email = "Email déjà utilisé.";
    }
    setErreurs(e);
    return Object.keys(e).length === 0;
  }

  function ouvrirForm() {
    setFormOuvert((o) => !o);
    if (!formOuvert) {
      setErreurs({});
      setInfoCreation("");
      setForm({
        nom: "",
        genre: "Homme",
        email: "",
        role: "Lecteur",
        statut: "Actif",
        photo: ""
      });
    }
  }

  function ouvrirFormCreation() {
    setErreurs({});
    setInfoCreation("");
    setForm({
      nom: "",
      genre: "Homme",
      email: "",
      role: "Lecteur",
      statut: "Actif",
      photo: ""
    });
    if (!formOuvert) {
      setFormOuvert(true);
    }
  }

  async function ajouterUtilisateur(e) {
    e.preventDefault();
    if (!validerForm()) return;
    setActionState({ type: "create_user", id: null });

    const mdpGenere = genererMotDePasse();
    const payload = {
      nom: form.nom.trim(),
      genre: form.genre,
      email: form.email.trim(),
      role: form.role,
      statut: form.statut,
      photo: form.photo.trim() || "",
      password: mdpGenere
    };

    try {
      const res = await api.createUtilisateur(payload);
      const fresh = await api.getUtilisateurs();
      setListe(normalizeUsers(fresh));
      const motDePasseFinal = res?.generated_password || mdpGenere;
      if (res?.mail_sent) {
        setInfoCreation(
          `Utilisateur créé. Code de connexion envoyé par email à ${form.email.trim()}. ` +
          `Code: ${motDePasseFinal}`
        );
        push("Utilisateur créé et email de bienvenue envoyé.", "success");
      } else {
        setInfoCreation(
          `Utilisateur créé. Envoi email échoué${res?.mail_error ? ` (${res.mail_error})` : ""}. ` +
          `Code de connexion: ${motDePasseFinal}`
        );
        push("Utilisateur créé, mais email non envoyé.", "warn");
      }
    } catch (err) {
      push(err.message || "Erreur de création.", "error");
      setActionState({ type: null, id: null });
      return;
    }
    setActionState({ type: null, id: null });
    setForm({
      nom: "",
      genre: "Homme",
      email: "",
      role: "Lecteur",
      statut: "Actif",
      photo: ""
    });
    setFormOuvert(false);
  }

  return (
    <div className="utilisateurs">

      {/* Entête page */}
      <div className="utilisateurs-entete utilisateurs-hero">
        <div className="utilisateurs-hero-main">
          <div className="utilisateurs-eyebrow">Bibliotheque numerique</div>
          <h2 className="utilisateurs-titre">Utilisateurs</h2>
          <div className="utilisateurs-resume">Suivi et gestion des comptes utilisateurs.</div>
        </div>

        <div className="utilisateurs-actions utilisateurs-hero-actions">
          <button type="button" className="u-btn u-btn-principal" onClick={ouvrirFormCreation}>
            <i className="bi bi-person-plus" />
            <span>Nouvel utilisateur</span>
          </button>
          <div className="u-export">
            <button type="button" className="u-btn u-btn-secondaire" onClick={exporterExcel} title="Exporter en CSV">
              <i className="bi bi-download" />
              <span>Exporter</span>
            </button>
            <div className="u-export-actions">
              <button type="button" onClick={exporterExcel}>Excel (CSV)</button>
              <button type="button" onClick={exporterPDF}>PDF</button>
            </div>
          </div>
        </div>
      </div>

      {actionFeedback.text ? (
        <div className={`u-info u-info-${actionFeedback.type || "warn"}`}>
          {actionFeedback.text}
        </div>
      ) : null}

      {/* Cartes statistiques */}
      <div className="u-cartes">
        <CarteStat
          couleur="bleu"
          titre="Total utilisateurs"
          valeur={stats.total}
          icone="bi-people"
        />
        <CarteStat
          couleur="vert"
          titre="Actifs"
          valeur={stats.actifs}
          icone="bi-check-circle"
        />
        <CarteStat
          couleur="rouge"
          titre="Bloqués"
          valeur={stats.bloques}
          icone="bi-slash-circle"
        />
        <CarteStat
          couleur="orange"
          titre="Nouveaux ce mois"
          valeur={stats.nouveauxMois}
          icone="bi-calendar2-week"
        />
      </div>

            {/* Formulaire ajout utilisateur */}
      <CollapsibleCard
        title="Ajouter un utilisateur"
        subtitle="Création rapide d'un compte lecteur ou admin"
        open={formOuvert}
        onToggle={ouvrirForm}
        actionOpenLabel="Ouvrir"
        actionCloseLabel="Fermer"
        className="u-form"
        buttonClassName="u-btn u-btn-secondaire"
      >
        <form onSubmit={ajouterUtilisateur} className="u-form-grille">
            <div className="u-champ">
              <label className="u-label">Nom complet</label>
              <input
                className="u-input"
                value={form.nom}
                onChange={(e) => setForm((p) => ({ ...p, nom: e.target.value }))}
                placeholder="Ex: Jean Dupont"
              />
              {erreurs.nom ? <div className="u-erreur">{erreurs.nom}</div> : null}
            </div>

            <div className="u-champ">
              <label className="u-label">Email</label>
              <input
                className="u-input"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="Ex: jean@mail.com"
              />
              {erreurs.email ? <div className="u-erreur">{erreurs.email}</div> : null}
            </div>

            <div className="u-champ">
              <label className="u-label">Genre</label>
              <select
                className="u-select"
                value={form.genre}
                onChange={(e) => setForm((p) => ({ ...p, genre: e.target.value }))}
              >
                <option value="Homme">Homme</option>
                <option value="Femme">Femme</option>
              </select>
              {erreurs.genre ? <div className="u-erreur">{erreurs.genre}</div> : null}
            </div>

            <div className="u-champ">
              <label className="u-label">Rôle</label>
              <select
                className="u-select"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              >
                {roles.filter((r) => r !== "Tous").map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="u-champ">
              <label className="u-label">Statut</label>
              <select
                className="u-select"
                value={form.statut}
                onChange={(e) => setForm((p) => ({ ...p, statut: e.target.value }))}
              >
                {statuts.filter((s) => s !== "Tous").map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="u-champ u-champ-large">
              <label className="u-label">Photo (optionnel)</label>
              <input
                className="u-input"
                value={form.photo}
                onChange={(e) => setForm((p) => ({ ...p, photo: e.target.value }))}
                placeholder="URL de la photo (optionnel)"
              />
            </div>

            <div className="u-form-actions">
              <button type="button" className="u-btn u-btn-secondaire" onClick={ouvrirForm}>
                Annuler
              </button>
              <button type="submit" className="u-btn u-btn-principal" disabled={actionState.type === "create_user"}>
                {actionState.type === "create_user" ? (
                  <>
                    <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                    <span>Création...</span>
                  </>
                ) : (
                  "Créer utilisateur"
                )}
              </button>
            </div>
                    </form>

          {infoCreation ? (
            <div className="u-info">{infoCreation}</div>
          ) : null}
      </CollapsibleCard>

      <FiltersBar
        title="Filtres actifs"
        resultsLabel="Résultats"
        count={listeFiltre.length}
        total={liste.length}
        filters={filtresActifs}
        onReset={reinitialiserFiltres}
        onResetData={reinitialiserDonnees}
        resetDataLabel="Réinitialiser utilisateurs"
      />

      {/* Filtres */}
      <div className="u-bloc u-filtres">
        <div className="u-filtres-ligne">
          <div className="u-champ">
            <label className="u-label">Recherche</label>
            <div className="u-input-icone">
              <i className="bi bi-search" />
              <input
                className="u-input"
                placeholder="Rechercher par nom ou email..."
                value={recherche}
                onChange={(e) => {
                  setRecherche(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="u-champ">
            <label className="u-label">Rôle</label>
            <select
              className="u-select"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
            >
              {roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="u-champ">
            <label className="u-label">Statut</label>
            <select
              className="u-select"
              value={statut}
              onChange={(e) => {
                setStatut(e.target.value);
                setPage(1);
              }}
            >
              {statuts.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="u-champ">
            <label className="u-label">Trier</label>
            <select
              className="u-select"
              value={tri}
              onChange={(e) => {
                setTri(e.target.value);
                setPage(1);
              }}
            >
              <option value="recent">Date (récent)</option>
              <option value="ancien">Date (ancien)</option>
              <option value="nomAZ">Nom (A → Z)</option>
              <option value="nomZA">Nom (Z → A)</option>
            </select>
          </div>

          <div className="u-champ u-champ-mini">
            <label className="u-label">Par page</label>
            <select
              className="u-select"
              value={parPage}
              onChange={(e) => {
                setParPage(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>

        <label className="u-checkbox">
          <input
            type="checkbox"
            checked={empruntsActifsSeulement}
            onChange={(e) => {
              setEmpruntsActifsSeulement(e.target.checked);
              setPage(1);
            }}
          />
          <span>Afficher emprunts actifs uniquement</span>
        </label>
      </div>

      {/* Tableau */}
      <div className="u-bloc">
        <div className="u-table-wrap">
          <table className="u-table">
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th className="u-txt-centre">Emprunts actifs</th>
                <th className="u-txt-centre">Réservations</th>
                <th>Inscription</th>
                <th className="u-txt-centre">Actions</th>
              </tr>
            </thead>
            <tbody>
              {itemsPage.length === 0 ? (
                <tr>
                  <td colSpan={7} className="u-vide">
                    <EmptyState
                      icon="bi-people"
                      title="Aucun utilisateur trouvé"
                      description="Aucun compte ne correspond aux filtres actuels."
                      actionLabel="Réinitialiser les filtres"
                      onAction={reinitialiserFiltres}
                    />
                  </td>
                </tr>
              ) : (
                itemsPage.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="u-user">
                        <img
                          className="u-user-photo"
                          src={avatarSrc(u.photo)}
                          alt={u.nom}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_AVATAR_ICON;
                          }}
                        />
                        <div className="u-user-info">
                          <div className="u-user-nom">{u.nom}</div>
                          <div className="u-user-email">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <BadgeRole role={u.role} />
                    </td>

                    <td>
                      <BadgeStatut statut={u.statut} />
                    </td>

                    <td className="u-txt-centre">{u.empruntsActifs}</td>
                    <td className="u-txt-centre">{u.reservationsActives}</td>

                    <td>{formatDateFR(u.dateInscription)}</td>

                    <td className="u-txt-centre">
                      <div className="u-actions">
                        <button
                          className="u-action u-action-view"
                          type="button"
                          title="Voir"
                          onClick={() => navigation(`/utilisateurs/${u.id}`)}
                        >
                          <i className="bi bi-eye" />
                        </button>

                        <button
                          className="u-action u-action-lock"
                          type="button"
                          title={u.statut === "Actif" ? "Bloquer" : "Débloquer"}
                          onClick={() => basculerStatut(u.id)}
                          disabled={actionState.type === "toggle_user" || actionState.type === "delete_user"}
                        >
                          {actionState.type === "toggle_user" && actionState.id === u.id ? (
                            <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                          ) : (
                            <i className={`bi ${u.statut === "Actif" ? "bi-lock" : "bi-unlock"}`} />
                          )}
                        </button>

                        <button
                          className="u-action u-action-danger"
                          type="button"
                          title="Supprimer"
                          onClick={() => supprimerUtilisateur(u.id)}
                          disabled={actionState.type === "toggle_user" || actionState.type === "delete_user"}
                        >
                          {actionState.type === "delete_user" && actionState.id === u.id ? (
                            <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                          ) : (
                            <i className="bi bi-trash" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="u-pagination">
          <div className="u-pagination-info">
            {total === 0
              ? "0 résultat"
              : `${debut + 1}-${Math.min(fin, total)} sur ${total}`}
          </div>

          <div className="u-pagination-boutons">
            <button className="u-page-btn" onClick={() => changerPage(1)} disabled={pageSafe === 1}>
              <i className="bi bi-chevron-double-left" />
            </button>
            <button className="u-page-btn" onClick={() => changerPage(pageSafe - 1)} disabled={pageSafe === 1}>
              <i className="bi bi-chevron-left" />
            </button>

            <span className="u-page-num">{pageSafe}</span>

            <button className="u-page-btn" onClick={() => changerPage(pageSafe + 1)} disabled={pageSafe === totalPages}>
              <i className="bi bi-chevron-right" />
            </button>
            <button className="u-page-btn" onClick={() => changerPage(totalPages)} disabled={pageSafe === totalPages}>
              <i className="bi bi-chevron-double-right" />
            </button>
          </div>
        </div>
      </div>

      {dialog.open ? (
        <div className="u-dialog-backdrop" role="dialog" aria-modal="true" aria-live="assertive">
          <div className={`u-dialog u-dialog-${dialog.type}`}>
            <div className="u-dialog-title">
              {dialog.type === "error" ? "Action impossible" : "Information"}
            </div>
            <div className="u-dialog-text">{dialog.text}</div>
            <div className="u-dialog-actions">
              <button
                type="button"
                className="u-btn u-btn-principal"
                onClick={() => setDialog({ open: false, type: "warn", text: "" })}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : null}

    </div>
  );
}

/* ===== composants UI ===== */

function CarteStat({ couleur, titre, valeur, icone }) {
  return (
    <div className={`u-carte u-carte-${couleur}`}>
      <div className="u-carte-gauche">
        <div className="u-carte-titre">{titre}</div>
        <div className="u-carte-valeur">{valeur}</div>
      </div>

      <div className="u-carte-icone">
        <i className={`bi ${icone}`} />
      </div>
    </div>
  );
}

function BadgeRole({ role }) {
  const classe = role === "Admin" ? "u-badge-role-admin" : "u-badge-role-lecteur";
  return <span className={`u-badge ${classe}`}>{role}</span>;
}

function BadgeStatut({ statut }) {
  const classe = statut === "Actif" ? "u-badge-statut-actif" : "u-badge-statut-bloque";
  return <span className={`u-badge ${classe}`}>{statut}</span>;
}
