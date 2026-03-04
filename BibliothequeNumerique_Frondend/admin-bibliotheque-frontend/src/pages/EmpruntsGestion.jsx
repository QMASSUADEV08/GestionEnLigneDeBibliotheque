import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../styles/emprunts.css";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import CollapsibleCard from "../components/CollapsibleCard";
import FiltersBar from "../components/FiltersBar";
import EmptyState from "../components/EmptyState";
import ActionModal from "../components/ActionModal";
import { useDataStore } from "../context/DataContext";
import { useToast } from "../context/ToastContext";
import { getEmpruntLabel } from "../utils/status";
import { api } from "../services/api";
import { formatDateFR } from "../utils/date";
import { DEFAULT_AVATAR_ICON, avatarSrc } from "../utils/avatar";
import { DEFAULT_BOOK_COVER_ICON, coverSrc } from "../utils/bookCover";

const STATUTS_VALIDABLES = new Set(["en_attente", "en_attente_livraison"]);
const STATUTS_RELANCABLES = new Set(["actif", "retard", "prolonge"]);
const STATUTS_PROLONGEABLES = new Set(["actif", "retard", "demande_prolongation"]);
const STATUTS_RETOURNABLES = new Set(["actif", "retard", "prolonge"]);
const STATUTS_FICHE = new Set(["actif", "retard", "prolonge", "retourne"]);

export default function EmpruntsGestion() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefillDoneRef = useRef(false);
  const [formOuvert, setFormOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState("Toutes");
  const [statut, setStatut] = useState("tous");
  const [tri, setTri] = useState("recent");

  const {
    emprunts: empruntsStore,
    utilisateurs: utilisateursStore,
    livres: livresStore,
    settings: settingsStore,
    demoMode
  } = useDataStore();
  const { data: liste, setData: setListe, reset: resetEmprunts } = empruntsStore;
  const { data: utilisateurs } = utilisateursStore;
  const { data: livres, setData: setLivres } = livresStore;
  const { data: settings } = settingsStore;
  const [chargement, setChargement] = useState(true);
  const [form, setForm] = useState({
    nom: "",
    email: "",
    livre: "",
    categorie: "Toutes",
    modeRetrait: "sur_place",
    adresseLivraison: "",
    telephoneLivraison: "",
    fenetreLivraison: ""
  });
  const [erreurs, setErreurs] = useState({});
  const [codeValidation, setCodeValidation] = useState("");
  const [notifAction, setNotifAction] = useState({ running: false, last: null });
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
      resultat.sort((a, b) => (b.dateEmprunt || "").localeCompare(a.dateEmprunt || ""));
    } else if (tri === "ancien") {
      resultat.sort((a, b) => (a.dateEmprunt || "").localeCompare(b.dateEmprunt || ""));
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
    return getEmpruntLabel(s);
  }

  function badgeClasse(s) {
    if (s === "en_attente" || s === "en_attente_livraison") return "orange";
    if (s === "demande_prolongation") return "orange";
    if (s === "en_livraison") return "bleu";
    if (s === "actif") return "bleu";
    if (s === "retard") return "rouge";
    if (s === "retourne") return "gris";
    if (s === "prolonge") return "vert";
    return "gris";
  }

  const refreshLoanAndBookData = useCallback(async () => {
    const [freshEmprunts, freshLivres] = await Promise.all([
      api.getEmprunts(),
      api.getLivres()
    ]);
    setListe(freshEmprunts);
    setLivres(freshLivres);
    return freshEmprunts;
  }, [setListe, setLivres]);

  useEffect(() => {
    if (demoMode) return undefined;
    const intervalId = window.setInterval(() => {
      refreshLoanAndBookData().catch(() => {});
    }, 15000);
    return () => window.clearInterval(intervalId);
  }, [demoMode, refreshLoanAndBookData]);

  function canValidateLoan(row) {
    return STATUTS_VALIDABLES.has(row?.statut);
  }

  function canRelancerLoan(row) {
    return STATUTS_RELANCABLES.has(row?.statut);
  }

  function canProlongLoan(row) {
    return STATUTS_PROLONGEABLES.has(row?.statut);
  }

  function canMarkReturnLoan(row) {
    return STATUTS_RETOURNABLES.has(row?.statut);
  }

  function canPrintLoanSlip(row) {
    return (
      STATUTS_FICHE.has(row?.statut) &&
      Boolean(row?.codeRetrait) &&
      Boolean(row?.dateEmprunt)
    );
  }

  function utilisateurIdFromRow(r) {
    return r.utilisateur?.id || utilisateurByEmail.get((r.utilisateur?.email || "").toLowerCase()) || null;
  }

  function livreIdFromRow(r) {
    return r.livre?.id || livreByTitre.get((r.livre?.titre || "").toLowerCase()) || null;
  }

  async function prolonger(row) {
    if (!canProlongLoan(row)) {
      const msg = "Action non autorisee pour ce statut.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    const ok = window.confirm("Prolonger cet emprunt ?");
    if (!ok) return;
    try {
      await api.updateEmpruntStatut(row.id, { statut: "prolonge" });
      await refreshLoanAndBookData();
      push("Emprunt prolongé.", "info");
    } catch (err) {
      const msg = err.message || "Erreur de mise a jour.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }



  function getRefusProlongationStatus(row) {
    const retourPrevu = row?.retourPrevu ? new Date(row.retourPrevu) : null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (retourPrevu instanceof Date && !Number.isNaN(retourPrevu.getTime()) && retourPrevu < today) {
      return "retard";
    }
    return "actif";
  }

  async function refuserProlongation(row) {
    if (row?.statut !== "demande_prolongation") {
      const msg = "Action reservee aux demandes de prolongation.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    const ok = window.confirm("Refuser cette demande de prolongation ?");
    if (!ok) return;
    try {
      const statutRefus = getRefusProlongationStatus(row);
      await api.updateEmpruntStatut(row.id, { statut: statutRefus });
      await refreshLoanAndBookData();
      push("Demande de prolongation refusee.", "info");
    } catch (err) {
      const msg = err.message || "Erreur de mise a jour.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  async function marquerRetour(row) {
    if (!canMarkReturnLoan(row)) {
      const msg = "Action non autorisee pour ce statut.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    const ok = window.confirm("Confirmer le retour de cet emprunt ?");
    if (!ok) return;
    try {
      await api.updateEmpruntStatut(row.id, { statut: "retourne" });
      await refreshLoanAndBookData();
      push("Emprunt marqué comme retourné.", "success");
    } catch (err) {
      const msg = err.message || "Erreur de mise a jour.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  async function relancer(row) {
    if (!canRelancerLoan(row)) {
      const msg = "Action non autorisee pour ce statut.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    try {
      const dateRelance = new Date().toISOString().slice(0, 10);
      await api.updateEmpruntStatut(row.id, { statut: "retard", force_notify: true, date_relance: dateRelance });
      await refreshLoanAndBookData();
      push("Relance retard envoyee au lecteur.", "warn");
    } catch (err) {
      const msg = err.message || "Erreur de mise a jour.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  function validerForm() {
    const e = {};
    if (!form.nom.trim()) e.nom = "Nom obligatoire";
    if (!form.email.trim()) e.email = "Email obligatoire";
    if (!form.livre.trim()) e.livre = "Livre obligatoire";
    if (form.modeRetrait === "livraison") {
      if (!form.adresseLivraison.trim()) e.adresseLivraison = "Adresse obligatoire";
      if (!form.telephoneLivraison.trim()) e.telephoneLivraison = "Téléphone obligatoire";
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email invalide";
    const emailNormalise = form.email.trim().toLowerCase();
    if (
      emailNormalise &&
      !utilisateurs.some((u) => (u.email || "").toLowerCase() === emailNormalise)
    ) {
      e.email = "Utilisateur introuvable. Créez d'abord le compte.";
    }
    const livreNormalise = form.livre.trim().toLowerCase();
    const livreSelectionne = (livres || []).find(
      (l) => (l.titre || "").toLowerCase() === livreNormalise
    );
    if (
      livreNormalise &&
      !livres.some((l) => (l.titre || "").toLowerCase() === livreNormalise)
    ) {
      e.livre = "Livre introuvable.";
    }
    if (livreSelectionne && Number(livreSelectionne.stockDisponible ?? livreSelectionne.stock_disponible ?? 0) <= 0) {
      e.livre = "Livre en rupture de stock. Faites une réservation.";
    }
    if (emailNormalise) {
      const maxEmprunts = Number(settings?.systeme?.emprunts?.maxEmpruntsParUtilisateur || 0);
      const bloquerSiRetard = Boolean(settings?.systeme?.emprunts?.bloquerSiRetard);
      const actifs = liste.filter(
        (x) =>
          (x.utilisateur?.email || "").toLowerCase() === emailNormalise &&
          x.statut !== "retourne"
      ).length;
      const retards = liste.filter(
        (x) =>
          (x.utilisateur?.email || "").toLowerCase() === emailNormalise &&
          x.statut === "retard"
      ).length;
      if (maxEmprunts > 0 && actifs >= maxEmprunts) {
        e.email = `Limite d'emprunts atteinte (${maxEmprunts}).`;
      }
      if (bloquerSiRetard && retards > 0) {
        e.email = "Utilisateur en retard : emprunt bloqué.";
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

  async function creerEmprunt(e) {
    e.preventDefault();
    if (!validerForm()) return;

    try {
      const res = await api.createEmprunt({
        email: form.email.trim(),
        livre: form.livre.trim(),
        statut: "en_attente",
        mode_retrait: form.modeRetrait,
        adresse_livraison: form.modeRetrait === "livraison" ? form.adresseLivraison.trim() : null,
        telephone_livraison: form.modeRetrait === "livraison" ? form.telephoneLivraison.trim() : null,
        fenetre_livraison: form.modeRetrait === "livraison" ? form.fenetreLivraison.trim() : null,
        retard_jours: 0
      });
      const fresh = await api.getEmprunts();
      setListe(fresh);
      if (res?.code_retrait) {
        push(`Code de retrait généré : ${res.code_retrait}`, "info");
      }
    } catch (err) {
      const msg = err.message || "Erreur de creation.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
      return;
    }
    setForm({
      nom: "",
      email: "",
      livre: "",
      categorie: "Toutes",
      modeRetrait: "sur_place",
      adresseLivraison: "",
      telephoneLivraison: "",
      fenetreLivraison: ""
    });
    setErreurs({});
    setFormOuvert(false);
    push("Emprunt créé avec succès.", "success");
  }

  function genererFicheSortie(emprunt) {
    if (!emprunt) return;
    const date = new Date().toISOString().slice(0, 10);
    const html = `
      <html>
        <head>
          <title>Fiche de sortie - ${emprunt.codeRetrait || emprunt.id}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111827; }
            h2 { margin: 0 0 10px; }
            .meta { margin: 0 0 18px; color: #6b7280; font-size: 13px; }
            .bloc { border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px; margin-bottom: 12px; }
            .ligne { display: grid; grid-template-columns: 180px 1fr; gap: 8px; padding: 4px 0; }
            .label { font-weight: 700; color: #374151; }
            .valeur { color: #111827; }
            .code { font-family: Consolas, monospace; font-size: 14px; font-weight: 700; }
          </style>
        </head>
        <body>
          <h2>Fiche de sortie d'emprunt</h2>
          <p class="meta">Date d'édition: ${date}</p>
          <div class="bloc">
            <div class="ligne"><div class="label">Code de retrait</div><div class="valeur code">${emprunt.codeRetrait || "—"}</div></div>
            <div class="ligne"><div class="label">Utilisateur</div><div class="valeur">${emprunt.utilisateur?.nom || "—"}</div></div>
            <div class="ligne"><div class="label">Email</div><div class="valeur">${emprunt.utilisateur?.email || "—"}</div></div>
            <div class="ligne"><div class="label">Livre</div><div class="valeur">${emprunt.livre?.titre || "—"}</div></div>
            <div class="ligne"><div class="label">Catégorie</div><div class="valeur">${emprunt.livre?.categorie || "—"}</div></div>
            <div class="ligne"><div class="label">Mode</div><div class="valeur">${emprunt.modeRetrait === "livraison" ? "Livraison" : "Sur place"}</div></div>
            <div class="ligne"><div class="label">Exemplaire</div><div class="valeur">${emprunt.exemplaireCode || "—"}</div></div>
            <div class="ligne"><div class="label">Date emprunt</div><div class="valeur">${formatDateFR(emprunt.dateEmprunt)}</div></div>
            <div class="ligne"><div class="label">Retour prévu</div><div class="valeur">${formatDateFR(emprunt.retourPrevu)}</div></div>
          </div>
        </body>
      </html>
    `;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  }

  async function validerParCode(code, options = {}) {
    const trimmed = (code || "").trim();
    const { openFiche = false } = options;
    if (!trimmed) {
      const msg = "Code requis.";
      push(msg, "warn");
      openDialog(msg, "warn");
      return;
    }
    try {
      const res = await api.validateEmpruntCode({ code: trimmed });
      const fresh = await refreshLoanAndBookData();
      if (trimmed === codeValidation.trim()) setCodeValidation("");
      if (openFiche && res?.id) {
        const row = fresh.find((x) => Number(x.id) === Number(res.id));
        if (row && canPrintLoanSlip(row)) {
          genererFicheSortie(row);
        }
      }
      if (res?.mail_sent) {
        push("Demande validée. Fiche de sortie générée et envoyée automatiquement par mail.", "success");
      } else {
        const detail = res?.mail_error ? ` (${res.mail_error})` : "";
        push(`Demande validée. Envoi mail échoué${detail}.`, "warn");
      }
    } catch (err) {
      const msg = err.message || "Erreur validation.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  async function validerCodeRetrait() {
    await validerParCode(codeValidation);
  }

  async function envoyerNotifications() {
    try {
      setNotifAction({ running: true, last: null });
      const res = await api.dispatchNotifications();
      setNotifAction({
        running: false,
        last: `Envois: ${res?.sent ?? 0}, échecs: ${res?.failed ?? 0}.`
      });
      push("Notifications envoyées.", "success");
    } catch (err) {
      setNotifAction({ running: false, last: "Erreur envoi notifications." });
      const msg = err.message || "Erreur envoi notifications.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  function reinitialiserFiltres() {
    setRecherche("");
    setCategorie("Toutes");
    setStatut("tous");
    setTri("recent");
  }

  async function reinitialiserDonnees() {
    const ok = window.confirm("Réinitialiser la liste des emprunts ?");
    if (!ok) return;
    if (demoMode) {
      resetEmprunts();
      push("Données emprunts réinitialisées (démo).", "warn");
      return;
    }
    try {
      await refreshLoanAndBookData();
      push("Données emprunts rechargées.", "info");
    } catch (err) {
      const msg = err.message || "Erreur de rechargement.";
      push(msg, "error");
      openDialog(msg, "error", "Erreur");
    }
  }

  function exporterExcel() {
    const lignes = [
      ["ID", "Utilisateur", "Email", "Livre", "Catégorie", "Code", "Mode", "Exemplaire", "Date emprunt", "Retour prévu", "Statut"]
    ];

    listeFiltree.forEach((r) => {
      lignes.push([
        r.id,
        r.utilisateur?.nom || "",
        r.utilisateur?.email || "",
        r.livre?.titre || "",
        r.livre?.categorie || "",
        r.codeRetrait || "",
        r.modeRetrait === "livraison" ? "Livraison" : "Sur place",
        r.exemplaireCode || "",
        formatDateFR(r.dateEmprunt),
        formatDateFR(r.retourPrevu),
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
    a.download = `emprunts_${date}.csv`;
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
            <td>${r.codeRetrait || ""}</td>
            <td>${r.modeRetrait === "livraison" ? "Livraison" : "Sur place"}</td>
            <td>${r.exemplaireCode || ""}</td>
            <td>${formatDateFR(r.dateEmprunt)}</td>
            <td>${formatDateFR(r.retourPrevu)}</td>
            <td>${statutLabel(r.statut)}</td>
          </tr>
        `
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>Emprunts - ${date}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
            h2 { margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; font-size: 12px; }
            th { background: #f9fafb; text-align: left; }
          </style>
        </head>
        <body>
          <h2>Liste des emprunts (${date})</h2>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Utilisateur</th>
                <th>Email</th>
                <th>Livre</th>
                <th>Catégorie</th>
                <th>Code</th>
                <th>Mode</th>
                <th>Exemplaire</th>
                <th>Date emprunt</th>
                <th>Retour prévu</th>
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
    <div className="emp">
      <ActionModal
        open={dialog.open}
        title={dialog.title}
        message={dialog.message}
        tone={dialog.tone}
        onClose={() => setDialog({ open: false, title: "", message: "", tone: "warn" })}
      />
      <div className="emp-entete">
        <div>
          <h2 className="emp-titre">Gestion des emprunts</h2>
          <div className="emp-sous-titre">Suivi, relances et retours</div>
        </div>

        <div className="emp-entete-actions">
          <button
            type="button"
            className="emp-btn emp-btn-secondaire"
            onClick={() => refreshLoanAndBookData().catch(() => {})}
            title="Recharger la liste des emprunts"
          >
            <i className="bi bi-arrow-clockwise" />
            <span>Actualiser</span>
          </button>
          <button
            type="button"
            className="emp-btn emp-btn-secondaire"
            onClick={() => navigate("/parametres?onglet=notifications")}
            title="Ouvrir la gestion des rappels et des types de messages"
          >
            <i className="bi bi-bell" />
            <span>Gérer rappels</span>
          </button>
          <button
            type="button"
            className="emp-btn emp-btn-principal"
            onClick={envoyerNotifications}
            disabled={notifAction.running}
            title="Envoyer les notifications en attente"
          >
            <i className="bi bi-send" />
            <span>Envoyer</span>
          </button>
          <div className="emp-export">
            <button type="button" className="emp-btn emp-btn-secondaire" onClick={exporterExcel} title="Exporter en CSV">
              <i className="bi bi-download" />
              <span>Exporter</span>
            </button>
            <div className="emp-export-actions">
              <button type="button" onClick={exporterExcel}>Excel (CSV)</button>
              <button type="button" onClick={exporterPDF}>PDF</button>
            </div>
          </div>
          <Link to="/emprunts" className="emp-btn emp-btn-secondaire">
            <i className="bi bi-arrow-left" />
            <span>Retour</span>
          </Link>
        </div>
      </div>

      {notifAction.last ? (
        <div className="emp-aide" style={{ marginTop: -6 }}>{notifAction.last}</div>
      ) : null}

      <CollapsibleCard
        title="Créer un emprunt"
        subtitle="Créer un emprunt pour un utilisateur"
        open={formOuvert}
        onToggle={() => setFormOuvert((v) => !v)}
        actionOpenLabel="Ouvrir"
        actionCloseLabel="Fermer"
        className="emp-form"
        buttonClassName="emp-btn emp-btn-secondaire"
      >
        <form className="emp-form-grille" onSubmit={creerEmprunt}>
          <div className="emp-champ">
            <label>Nom utilisateur</label>
            <input
              className="emp-input"
              value={form.nom}
              onChange={(e) => handleNomChange(e.target.value)}
              placeholder="Ex: Jean Dupont"
              list="emp-users-nom"
            />
            <datalist id="emp-users-nom">
              {utilisateursSuggestions.map((u) => (
                <option key={`nom-${u.email || u.nom}`} value={u.nom}>
                  {u.email}
                </option>
              ))}
            </datalist>
            {erreurs.nom ? <div className="emp-erreur">{erreurs.nom}</div> : null}
          </div>

          <div className="emp-champ">
            <label>Email</label>
            <input
              className="emp-input"
              value={form.email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder="Ex: jean@email.com"
              list="emp-users-email"
            />
            <datalist id="emp-users-email">
              {utilisateursSuggestions.map((u) => (
                <option key={`email-${u.email || u.nom}`} value={u.email}>
                  {u.nom}
                </option>
              ))}
            </datalist>
            <div className="emp-aide">
              L'utilisateur doit exister.
              {settings?.systeme?.emprunts?.maxEmpruntsParUtilisateur
                ? ` Max ${settings.systeme.emprunts.maxEmpruntsParUtilisateur} emprunts actifs.`
                : ""}
              {settings?.systeme?.emprunts?.bloquerSiRetard ? " Bloqué si retard." : ""}
            </div>
            {erreurs.email ? <div className="emp-erreur">{erreurs.email}</div> : null}
          </div>

          <div className="emp-champ">
            <label>Livre</label>
            <input
              className="emp-input"
              value={form.livre}
              onChange={(e) => handleLivreChange(e.target.value)}
              placeholder="Ex: Clean Code"
              list="emp-livres"
            />
            <datalist id="emp-livres">
              {livresSuggestions.map((l) => (
                <option key={`livre-${l.titre}`} value={l.titre}>
                  {l.categorie}
                </option>
              ))}
            </datalist>
            {erreurs.livre ? <div className="emp-erreur">{erreurs.livre}</div> : null}
          </div>

          <div className="emp-champ">
            <label>Catégorie</label>
            <select
              className="emp-select"
              value={form.categorie}
              onChange={(e) => handleCategorieChange(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="emp-champ">
            <label>Mode de retrait</label>
            <select
              className="emp-select"
              value={form.modeRetrait}
              onChange={(e) => setForm((p) => ({ ...p, modeRetrait: e.target.value }))}
            >
              <option value="sur_place">Sur place</option>
              <option value="livraison">Livraison</option>
            </select>
          </div>

          {form.modeRetrait === "livraison" ? (
            <>
              <div className="emp-champ">
                <label>Adresse de livraison</label>
                <input
                  className="emp-input"
                  value={form.adresseLivraison}
                  onChange={(e) => setForm((p) => ({ ...p, adresseLivraison: e.target.value }))}
                  placeholder="Adresse complète"
                />
                {erreurs.adresseLivraison ? <div className="emp-erreur">{erreurs.adresseLivraison}</div> : null}
              </div>
              <div className="emp-champ">
                <label>Téléphone</label>
                <input
                  className="emp-input"
                  value={form.telephoneLivraison}
                  onChange={(e) => setForm((p) => ({ ...p, telephoneLivraison: e.target.value }))}
                  placeholder="+225 ..."
                />
                {erreurs.telephoneLivraison ? <div className="emp-erreur">{erreurs.telephoneLivraison}</div> : null}
              </div>
              <div className="emp-champ">
                <label>Fenêtre de livraison</label>
                <input
                  className="emp-input"
                  value={form.fenetreLivraison}
                  onChange={(e) => setForm((p) => ({ ...p, fenetreLivraison: e.target.value }))}
                  placeholder="Ex: 14h-18h"
                />
              </div>
            </>
          ) : null}

          <div className="emp-form-actions">
            <button type="submit" className="emp-btn emp-btn-principal">Créer</button>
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
        resetDataLabel="Réinitialiser emprunts"
      />

      <div className="emp-bloc emp-filtres">
        <div className="emp-recherche">
          <i className="bi bi-search" />
          <input
            type="text"
            placeholder="Rechercher (id, nom, email, livre...)"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>

        <div className="emp-code-validate">
          <input
            type="text"
            placeholder="Code de retrait"
            value={codeValidation}
            onChange={(e) => setCodeValidation(e.target.value)}
          />
          <button type="button" className="emp-btn emp-btn-principal" onClick={validerCodeRetrait}>
            Valider
          </button>
        </div>

        <select className="emp-select" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select className="emp-select" value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="tous">Tous</option>
          <option value="en_attente">En attente</option>
          <option value="en_attente_livraison">Attente livraison</option>
          <option value="en_livraison">En livraison</option>
          <option value="actif">Actifs</option>
          <option value="demande_prolongation">Demandes prolongation</option>
          <option value="retard">En retard</option>
          <option value="retourne">Retournés</option>
          <option value="prolonge">Prolongés</option>
          <option value="annule">Annulés</option>
        </select>

        <select className="emp-select" value={tri} onChange={(e) => setTri(e.target.value)}>
          <option value="recent">Date (récent)</option>
          <option value="ancien">Date (ancien)</option>
        </select>
      </div>

      <div className="emp-table-bloc">
        <table className="emp-table">
          <thead>
            <tr>
              <th>Emprunt</th>
              <th>Utilisateur</th>
              <th>Livre</th>
              <th>Code</th>
              <th>Mode</th>
              <th>Exemplaire</th>
              <th>Statut</th>
              <th>Retour prévu</th>
              <th>Retard</th>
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
                  <td><div className="skeleton-cell" /></td>
                  <td><div className="skeleton-cell" /></td>
                  <td><div className="skeleton-cell" /></td>
                </tr>
              ))
            ) : listeFiltree.length === 0 ? (
              <tr>
                <td colSpan={10} className="emp-vide">
                  <EmptyState
                    icon="bi-journal-arrow-up"
                    title="Aucun emprunt trouvé"
                    description="Aucun emprunt ne correspond aux filtres actuels."
                    actionLabel="Réinitialiser les filtres"
                    onAction={reinitialiserFiltres}
                  />
                </td>
              </tr>
            ) : (
              listeFiltree.map((r) => (
                <tr key={r.id}>
                  <td className="emp-td">
                    <div className="emp-cell-nom">{r.id}</div>
                    <div className="emp-cell-mini">{formatDateFR(r.dateEmprunt)}</div>
                  </td>
                  <td>
                    <div className="emp-cell-utilisateur">
                      <img
                        src={avatarSrc(r.utilisateur?.photo)}
                        alt={r.utilisateur?.nom || "Utilisateur"}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = DEFAULT_AVATAR_ICON;
                        }}
                      />
                      <div>
                        <div className="emp-cell-nom">
                          {utilisateurIdFromRow(r) ? (
                            <Link className="emp-link" to={`/utilisateurs/${utilisateurIdFromRow(r)}`}>
                              {r.utilisateur.nom}
                            </Link>
                          ) : (
                            r.utilisateur?.nom || "Utilisateur"
                          )}
                        </div>
                        <div className="emp-cell-mini">{r.utilisateur?.email || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="emp-cell-livre">
                      <img
                        src={coverSrc(r.livre?.image)}
                        alt={r.livre?.titre || "Livre"}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = DEFAULT_BOOK_COVER_ICON;
                        }}
                      />
                      <div>
                        <div className="emp-cell-nom">
                          {livreIdFromRow(r) ? (
                            <Link className="emp-link" to={`/livres/${livreIdFromRow(r)}`}>
                              {r.livre.titre}
                            </Link>
                          ) : (
                            r.livre?.titre || "Livre"
                          )}
                        </div>
                        <div className="emp-cell-mini">
                          {r.livre?.categorie ? (
                            <Link className="emp-link emp-link-mini" to="/categories">
                              {r.livre?.categorie}
                            </Link>
                          ) : (
                            r.livre?.categorie || "—"
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="emp-td emp-code">{r.codeRetrait || "—"}</td>
                  <td className="emp-td">{r.modeRetrait === "livraison" ? "Livraison" : "Sur place"}</td>
                  <td className="emp-td emp-code">{r.exemplaireCode || "—"}</td>
                  <td>
                    <span className={`emp-badge emp-badge-${badgeClasse(r.statut)}`}>
                      {statutLabel(r.statut)}
                    </span>
                  </td>
                  <td className="emp-td">{formatDateFR(r.retourPrevu)}</td>
                  <td>
                    {r.retardJours > 0 ? (
                      <span className="emp-retard">{r.retardJours} j</span>
                    ) : (
                      <span className="emp-muted">—</span>
                    )}
                  </td>
                  <td>
                    <div className="emp-actions">
                      <div className="emp-actions-wrap">
                        <button
                          className="emp-menu-btn"
                          type="button"
                          onClick={() => setActionMenuId((prev) => (prev === r.id ? null : r.id))}
                          title="Actions"
                        >
                          <i className="bi bi-three-dots-vertical" />
                        </button>
                        {actionMenuId === r.id ? (
                          <div className="emp-menu-actions">
                            {(r.statut === "en_attente" || r.statut === "en_attente_livraison") ? (
                              <button
                                type="button"
                                disabled={!canValidateLoan(r) || !r.codeRetrait}
                                onClick={() => {
                                  setActionMenuId(null);
                                  validerParCode(r.codeRetrait || "", { openFiche: true });
                                }}
                              >
                                <i className="bi bi-check2-circle" />
                                Valider
                              </button>
                            ) : null}
                            <button
                              type="button"
                              disabled={!canRelancerLoan(r)}
                              onClick={() => {
                                setActionMenuId(null);
                                relancer(r);
                              }}
                            >
                              <i className="bi bi-bell" />
                              Relancer
                            </button>
                            <button
                              type="button"
                              disabled={!canProlongLoan(r)}
                              onClick={() => {
                                setActionMenuId(null);
                                prolonger(r);
                              }}
                            >
                              <i className="bi bi-clock-history" />
                              {r.statut === "demande_prolongation" ? "Accepter prolongation" : "Prolonger"}
                            </button>
                            {r.statut === "demande_prolongation" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setActionMenuId(null);
                                  refuserProlongation(r);
                                }}
                              >
                                <i className="bi bi-x-circle" />
                                Refuser prolongation
                              </button>
                            ) : null}
                            <button
                              type="button"
                              disabled={!canMarkReturnLoan(r)}
                              onClick={() => {
                                setActionMenuId(null);
                                marquerRetour(r);
                              }}
                            >
                              <i className="bi bi-arrow-return-left" />
                              Marquer retourné
                            </button>
                            <button
                              type="button"
                              disabled={!canPrintLoanSlip(r)}
                              onClick={() => {
                                setActionMenuId(null);
                                genererFicheSortie(r);
                              }}
                            >
                              <i className="bi bi-printer" />
                              Fiche sortie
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



