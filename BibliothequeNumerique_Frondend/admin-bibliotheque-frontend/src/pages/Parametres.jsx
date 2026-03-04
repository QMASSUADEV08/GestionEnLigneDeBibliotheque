import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mockParametres } from "../services/mockData";
import "../styles/parametres.css";
import { resetAllData } from "../services/resetAllData";
import { useToast } from "../context/ToastContext";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useDataStore } from "../context/DataContext";
import { useLocation, useNavigate } from "react-router-dom";

const DEFAULT_NOTIFICATION_TEMPLATES = {
  empruntDemandeSujet: "Demande d emprunt enregistree",
  empruntDemandeMessage: "Votre demande d emprunt est enregistree. Code de retrait: {code_retrait}.",
  empruntAnnuleSujet: "Demande d emprunt annulee",
  empruntAnnuleMessage: "Votre demande d emprunt a ete annulee. Code de retrait: {code_retrait}.",
  empruntValideSujet: "Emprunt valide",
  empruntValideMessage: "Votre emprunt est valide. Code de retrait: {code_retrait}. Retour prevu: {retour_prevu}.",
  retourConfirmeSujet: "Retour confirme",
  retourConfirmeMessage: "Le retour de votre emprunt a ete confirme.",
  reservationCreeeSujet: "Reservation enregistree",
  reservationCreeeMessage: "Votre reservation est enregistree.",
  reservationDisponibleSujet: "Livre disponible",
  reservationDisponibleMessage: "Votre reservation est disponible.",
  reservationConfirmeeSujet: "Reservation confirmee",
  reservationConfirmeeMessage: "Votre reservation est confirmee.",
  reservationAnnuleeSujet: "Reservation annulee",
  reservationAnnuleeMessage: "Votre reservation a ete annulee.",
  reservationExpireeSujet: "Reservation expiree",
  reservationExpireeMessage: "Votre reservation a expire.",
  rappelAvantRetourJ3Sujet: "Rappel retour J-3",
  rappelAvantRetourJ3Message: "Bonjour {nom}, votre retour du livre \"{titre}\" est prevu dans 3 jours ({retour_prevu}). Vous pouvez encore demander un prolongement avant la date limite.",
  rappelAvantRetourSujet: "Rappel retour",
  rappelAvantRetourMessage: "Bonjour {nom}, votre retour du livre \"{titre}\" est prevu demain ({retour_prevu}).",
  rappelJourRetourSujet: "Rappel retour aujourd'hui",
  rappelJourRetourMessage: "Bonjour {nom}, votre retour du livre \"{titre}\" est prevu aujourd'hui ({retour_prevu}).",
  rappelRetardJ1Sujet: "Penalite retard J+1",
  rappelRetardJ1Message: "Bonjour {nom}, votre emprunt \"{titre}\" est en retard de {jours_retard} jour. Des penalites peuvent s'appliquer. Retour prevu: {retour_prevu}.",
  reservationRappelExpirationSujet: "Rappel reservation - expiration proche",
  reservationRappelExpirationMessage: "Bonjour {nom}, votre reservation du livre \"{titre}\" expire le {expiration}."
};
const DEFAULT_MAIL_CONFIG = {
  enabled: false,
  driver: "smtp",
  from: "no-reply@bibliotheque.local",
  from_name: "Bibliotheque Numerique",
  fallback_mail_function: false,
  host: "",
  port: 587,
  encryption: "tls",
  username: "",
  password: ""
};

const REMINDER_TEMPLATE_FIELDS = [
  {
    key: "empruntDemande",
    titre: "Demande d'emprunt creee",
    sujet: "empruntDemandeSujet",
    message: "empruntDemandeMessage",
    icone: "bi-bookmark-check"
  },
  {
    key: "empruntAnnule",
    titre: "Demande d'emprunt annulee",
    sujet: "empruntAnnuleSujet",
    message: "empruntAnnuleMessage",
    icone: "bi-x-circle"
  },
  {
    key: "empruntValide",
    titre: "Emprunt valide",
    sujet: "empruntValideSujet",
    message: "empruntValideMessage",
    icone: "bi-patch-check"
  },
  {
    key: "retourConfirme",
    titre: "Retour confirme",
    sujet: "retourConfirmeSujet",
    message: "retourConfirmeMessage",
    icone: "bi-arrow-counterclockwise"
  },
  {
    key: "reservationCreee",
    titre: "Reservation creee",
    sujet: "reservationCreeeSujet",
    message: "reservationCreeeMessage",
    icone: "bi-calendar-plus"
  },
  {
    key: "reservationDisponible",
    titre: "Reservation disponible",
    sujet: "reservationDisponibleSujet",
    message: "reservationDisponibleMessage",
    icone: "bi-bell"
  },
  {
    key: "reservationConfirmee",
    titre: "Reservation confirmee",
    sujet: "reservationConfirmeeSujet",
    message: "reservationConfirmeeMessage",
    icone: "bi-check2-circle"
  },
  {
    key: "reservationAnnulee",
    titre: "Reservation annulee",
    sujet: "reservationAnnuleeSujet",
    message: "reservationAnnuleeMessage",
    icone: "bi-slash-circle"
  },
  {
    key: "rappelAvantRetourJ3",
    titre: "Rappel 3 jours avant retour",
    sujet: "rappelAvantRetourJ3Sujet",
    message: "rappelAvantRetourJ3Message",
    icone: "bi-3-circle"
  },
  {
    key: "rappelAvantRetour",
    titre: "Rappel 24h avant retour",
    sujet: "rappelAvantRetourSujet",
    message: "rappelAvantRetourMessage",
    icone: "bi-clock-history"
  },
  {
    key: "rappelJourRetour",
    titre: "Rappel le jour du retour",
    sujet: "rappelJourRetourSujet",
    message: "rappelJourRetourMessage",
    icone: "bi-calendar-check"
  },
  {
    key: "rappelRetardJ1",
    titre: "Penalite retard J+1",
    sujet: "rappelRetardJ1Sujet",
    message: "rappelRetardJ1Message",
    icone: "bi-1-circle"
  },
  {
    key: "reservationRappelExpiration",
    titre: "Reservation expiration (J-1)",
    sujet: "reservationRappelExpirationSujet",
    message: "reservationRappelExpirationMessage",
    icone: "bi-alarm"
  },
  {
    key: "reservationExpiree",
    titre: "Reservation expiree",
    sujet: "reservationExpireeSujet",
    message: "reservationExpireeMessage",
    icone: "bi-hourglass-split"
  }
];
const SIMPLE_TEMPLATE_KEYS = [
  "reservationDisponible",
  "reservationConfirmee",
  "reservationAnnulee",
  "empruntDemande",
  "empruntAnnule",
  "empruntValide",
  "rappelAvantRetourJ3",
  "rappelAvantRetour",
  "rappelRetardJ1"
];

function ensureNotificationConfig(input) {
  const base = input || {};
  return {
    activer: base.activer ?? mockParametres.notifications.activer,
    site: {
      ...mockParametres.notifications.site,
      ...(base.site || {})
    },
    email: {
      ...mockParametres.notifications.email,
      ...(base.email || {})
    },
    ...base,
    templates: {
      ...DEFAULT_NOTIFICATION_TEMPLATES,
      ...(base.templates || {})
    }
  };
}

function ensureMailConfig(input) {
  const base = input || {};
  return {
    ...DEFAULT_MAIL_CONFIG,
    ...base
  };
}

function emailValideSimple(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

export default function Parametres() {
  const onglets = useMemo(
    () => [
      { cle: "profil", libelle: "Profil admin", icone: "bi-person" },
      { cle: "securite", libelle: "Sécurité", icone: "bi-shield-lock" },
      { cle: "bibliotheque", libelle: "Bibliothèque", icone: "bi-sliders" },
      { cle: "reservations", libelle: "Réservations", icone: "bi-calendar-check" },
      { cle: "notifications", libelle: "Notifications", icone: "bi-bell" },
      { cle: "apparence", libelle: "Apparence", icone: "bi-palette" }
    ],
    []
  );

  const [ongletActif, setOngletActif] = useState("profil");

  const [admin, setAdmin] = useState({
    nom: "",
    email: "",
    role: "Admin",
    statut: "Actif",
    telephone: "",
    photo: ""
  });
  const [systeme, setSysteme] = useState(mockParametres.systeme);
  const [notifications, setNotifications] = useState(
    ensureNotificationConfig(mockParametres.notifications)
  );
  const [mailConfig, setMailConfig] = useState(
    ensureMailConfig(mockParametres.mail)
  );
  const [apparence, setApparence] = useState(mockParametres.apparence);
  const [mailTest, setMailTest] = useState({
    to: "",
    subject: "Test email - Bibliotheque Numerique",
    message: "Ceci est un test d'envoi email SMTP depuis Bibliotheque Numerique."
  });
  const [mailAdvancedOpen, setMailAdvancedOpen] = useState(false);
  const [mailTestState, setMailTestState] = useState({ running: false, last: null });
  const [templateOuvert, setTemplateOuvert] = useState(null);
  const [journalOuvert, setJournalOuvert] = useState(false);

  const [modePhoto, setModePhoto] = useState("url");
  const [photoFichier, setPhotoFichier] = useState(null);
  const [failedPhotoUrl, setFailedPhotoUrl] = useState("");

  const [motPasse, setMotPasse] = useState({
    ancien: "",
    nouveau: "",
    confirmation: ""
  });

  const [message, setMessage] = useState("");
  const [notifActionState, setNotifActionState] = useState({ running: false, last: null });
  const [listeNotifications, setListeNotifications] = useState([]);
  const [notifChargement, setNotifChargement] = useState(false);
  const [notifQuery, setNotifQuery] = useState("");
  const [notifStatut, setNotifStatut] = useState("tous");
  const [notifCanal, setNotifCanal] = useState("tous");
  const [notifLimit, setNotifLimit] = useState(20);
  const [notifErreursOnly, setNotifErreursOnly] = useState(false);
  const contenuRef = useRef(null);
  const notifTopRef = useRef(null);
  const { push } = useToast();
  const { logout, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { settings: settingsStore, demoMode, setDemoMode } = useDataStore();
  const { setData: setSettingsStore } = settingsStore;

  useEffect(() => {
    const p = new URLSearchParams(location.search || "");
    const onglet = p.get("onglet");
    if (!onglet) return;
    const existe = onglets.some((o) => o.cle === onglet);
    if (!existe) return;
    const timer = window.setTimeout(() => setOngletActif(onglet), 0);
    return () => window.clearTimeout(timer);
  }, [location.search, onglets]);

  const chargerJournalNotifications = useCallback((limit = notifLimit) => {
    if (demoMode) return;
    setNotifChargement(true);
    api.getNotifications({ limit })
      .then((res) => {
        setListeNotifications(Array.isArray(res) ? res : []);
      })
      .catch(() => {
        setListeNotifications([]);
      })
      .finally(() => setNotifChargement(false));
  }, [demoMode, notifLimit]);

  function ouvrirOnglet(cle) {
    setOngletActif(cle);
    if (cle === "notifications" && !demoMode) setNotifChargement(true);
    requestAnimationFrame(() => {
      const scroller = document.querySelector(".main-content");
      if (scroller && typeof scroller.scrollTo === "function") {
        scroller.scrollTo({ top: 0, behavior: "auto" });
      }
      window.scrollTo({ top: 0, behavior: "auto" });
      contenuRef.current?.scrollIntoView({ behavior: "auto", block: "start" });
    });
  }

  function afficherMessage(texte) {
    setMessage(texte);
    window.setTimeout(() => setMessage(""), 2500);
  }

  function setTemplateField(cle, valeur) {
    setNotifications((n) => ({
      ...n,
      templates: {
        ...(n.templates || {}),
        [cle]: valeur
      }
    }));
  }

  async function sauvegarderOnglet() {
    try {
      if (ongletActif === "profil") {
        const res = await api.updateProfile({
          nom: admin.nom,
          email: admin.email,
          telephone: admin.telephone || "",
          photo: admin.photo || ""
        });
        if (res?.user) {
          setAdmin((a) => ({ ...a, ...res.user }));
          setUser(res.user);
        }
      } else {
        await api.updateSettings({ systeme, notifications, mail: mailConfig, apparence });
        const fresh = await api.getSettings();
        setSettingsStore(fresh);
      }
      afficherMessage("Modifications enregistrées.");
      push("Paramètres enregistrés.", "success");
    } catch (err) {
      afficherMessage(err.message || "Erreur d'enregistrement.");
      push(err.message || "Erreur d'enregistrement.", "error");
    }
  }

  function gererChoixPhotoLocal(e) {
    const fichier = e.target.files?.[0] || null;
    setPhotoFichier(fichier);

    if (fichier) {
      const url = URL.createObjectURL(fichier);
      setAdmin((a) => ({ ...a, photo: url }));
    }
  }

  async function changerMotDePasse() {
    if (!motPasse.ancien || !motPasse.nouveau || !motPasse.confirmation) {
      afficherMessage("Veuillez remplir tous les champs du mot de passe.");
      return;
    }
    if (motPasse.nouveau !== motPasse.confirmation) {
      afficherMessage("La confirmation du mot de passe ne correspond pas.");
      return;
    }
    if (motPasse.nouveau.length < 6) {
      afficherMessage("Mot de passe trop court (min 6 caractères).");
      return;
    }

    try {
      await api.changePassword({ ancien: motPasse.ancien, nouveau: motPasse.nouveau });
      setMotPasse({ ancien: "", nouveau: "", confirmation: "" });
      afficherMessage("Mot de passe mis à jour.");
      push("Mot de passe mis à jour. Reconnexion requise.", "warn");
      logout();
      navigate("/connexion");
    } catch (err) {
      afficherMessage(err.message || "Erreur de mise à jour.");
      push(err.message || "Erreur de mise à jour.", "error");
    }
  }

  async function reinitialiserDonneesLocales() {
    const ok = window.confirm("Réinitialiser toutes les données locales ?");
    if (!ok) return;
    try {
      await api.resetAll();
    } catch {
      // ignore
    }
    const removed = resetAllData();
    push(`Données locales réinitialisées (${removed}).`, "warn");
    setTimeout(() => window.location.reload(), 400);
  }

  async function runNotificationsReminders() {
    try {
      setNotifActionState({ running: true, last: null });
      const res = await api.runNotificationReminders();
      setNotifActionState({ running: false, last: `Rappels générés (${res?.count ?? 0}).` });
      push("Rappels générés.", "success");
    } catch (err) {
      setNotifActionState({ running: false, last: "Erreur génération rappels." });
      push(err.message || "Erreur génération rappels.", "error");
    }
  }

  async function dispatchNotificationsNow() {
    try {
      setNotifActionState({ running: true, last: null });
      const res = await api.dispatchNotifications();
      setNotifActionState({
        running: false,
        last: `Envois: ${res?.sent ?? 0}, échecs: ${res?.failed ?? 0}.`
      });
      push("Notifications envoyées.", "success");
    } catch (err) {
      setNotifActionState({ running: false, last: "Erreur envoi notifications." });
      push(err.message || "Erreur envoi notifications.", "error");
    }
  }

  async function envoyerMailTest() {
    if (mailTestState.running) return;
    if (demoMode) {
      setMailTestState({ running: false, last: "Indisponible en mode démonstration." });
      push("Indisponible en mode démonstration.", "warn");
      return;
    }
    if (!mailValidation.ok) {
      const info = mailValidation.manquants.slice(0, 3).join(", ");
      const msg = `Configuration mail incomplète: ${info}.`;
      setMailTestState({ running: false, last: msg });
      push(msg, "warn");
      return;
    }
    setMailTestState({ running: true, last: "Test SMTP en cours..." });
    try {
      // Sauvegarde d'abord la configuration mail courante, puis exécute le test.
      await api.updateSettings({ mail: mailConfig });
      const res = await api.testAdminMail({
        to: mailTest.to.trim(),
        subject: mailTest.subject.trim(),
        message: mailTest.message.trim()
      });
      if (res?.mail_sent) {
        setMailTestState({ running: false, last: `Email de test envoyé à ${mailTest.to.trim()}.` });
        push("Email de test envoyé.", "success");
      } else {
        setMailTestState({ running: false, last: res?.mail_error || "Echec envoi email de test." });
        push(res?.mail_error || "Echec envoi email de test.", "error");
      }
    } catch (err) {
      setMailTestState({ running: false, last: err.message || "Echec envoi email de test." });
      push(err.message || "Echec envoi email de test.", "error");
    }
  }

  async function renvoyerNotification(id) {
    try {
      await api.resendNotification(id);
      push("Notification renvoyée.", "success");
      const fresh = await api.getNotifications({ limit: notifLimit });
      setListeNotifications(Array.isArray(fresh) ? fresh : []);
    } catch (err) {
      push(err.message || "Erreur renvoi notification.", "error");
    }
  }

  function exporterNotificationsCSV() {
    if (notificationsFiltrees.length === 0) return;
    const lignes = [
      ["ID", "Utilisateur", "Email", "Canal", "Sujet", "Statut", "Erreur"]
    ];
    notificationsFiltrees.forEach((n) => {
      lignes.push([
        n.id,
        n.user_nom || "",
        n.user_email || "",
        n.canal || "",
        n.sujet || "",
        n.statut || "",
        n.last_error || ""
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
    a.download = `notifications_${date}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    push("Export notifications prêt.", "success");
  }

  function exporterNotificationsPDF() {
    if (notificationsFiltrees.length === 0) return;
    const date = new Date().toISOString().slice(0, 10);
    const lignes = notificationsFiltrees
      .map(
        (n) => `
          <tr>
            <td>${n.id}</td>
            <td>${n.user_nom || ""}</td>
            <td>${n.user_email || ""}</td>
            <td>${n.canal || ""}</td>
            <td>${n.sujet || ""}</td>
            <td>${n.statut || ""}</td>
            <td>${n.last_error || ""}</td>
          </tr>
        `
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>Notifications - ${date}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #111827; }
            h2 { margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; font-size: 12px; }
            th { background: #f9fafb; text-align: left; }
          </style>
        </head>
        <body>
          <h2>Journal des notifications (${date})</h2>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Utilisateur</th>
                <th>Email</th>
                <th>Canal</th>
                <th>Sujet</th>
                <th>Statut</th>
                <th>Erreur</th>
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

  function basculerModeDemo(val) {
    const ok = window.confirm(
      val
        ? "Activer le mode démonstration ? (les données fictives seront affichées)"
        : "Désactiver le mode démonstration ? (retour aux données réelles)"
    );
    if (!ok) return;
    setDemoMode(val);
    push(val ? "Mode démonstration activé." : "Mode démonstration désactivé.", "info");
  }

  useEffect(() => {
    if (demoMode) {
      queueMicrotask(() => {
        setAdmin(mockParametres.admin);
        setSysteme(mockParametres.systeme);
        setNotifications(ensureNotificationConfig(mockParametres.notifications));
        setMailConfig(ensureMailConfig(mockParametres.mail));
        setApparence(mockParametres.apparence);
        setSettingsStore({
          systeme: mockParametres.systeme,
          notifications: ensureNotificationConfig(mockParametres.notifications),
          mail: ensureMailConfig(mockParametres.mail),
          apparence: mockParametres.apparence
        });
      });
      return;
    }
    api.getSettings().then((res) => {
      if (res?.systeme) setSysteme(res.systeme);
      if (res?.notifications) setNotifications(ensureNotificationConfig(res.notifications));
      if (res?.mail) setMailConfig(ensureMailConfig(res.mail));
      if (res?.apparence) setApparence(res.apparence);
      setSettingsStore({
        ...(res || {}),
        notifications: ensureNotificationConfig(res?.notifications || {}),
        mail: ensureMailConfig(res?.mail || {})
      });
    }).catch(() => {});
    api.me().then((res) => {
      if (res?.user) {
        setAdmin((a) => ({ ...a, ...res.user }));
        setUser(res.user);
        setMailTest((t) => ({
          ...t,
          to: t.to || res.user.email || ""
        }));
      }
    }).catch(() => {});
  }, [demoMode, setSettingsStore, setUser]);

  useEffect(() => {
    if (ongletActif !== "notifications" || demoMode || !journalOuvert) return;
    const timer = window.setTimeout(() => {
      chargerJournalNotifications(notifLimit);
      requestAnimationFrame(() => {
        notifTopRef.current?.scrollIntoView({ behavior: "auto", block: "start" });
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [ongletActif, demoMode, notifLimit, chargerJournalNotifications, journalOuvert]);

  useEffect(() => {
    if (ongletActif !== "notifications") return;
    const forceTop = () => {
      const scroller = document.querySelector(".main-content");
      if (scroller && typeof scroller.scrollTo === "function") {
        scroller.scrollTo({ top: 0, behavior: "auto" });
      }
      window.scrollTo({ top: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      notifTopRef.current?.scrollIntoView({ behavior: "auto", block: "start" });
    };
    const t1 = window.setTimeout(forceTop, 0);
    const t2 = window.setTimeout(forceTop, 90);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [ongletActif]);

  const notificationsFiltrees = (() => {
    let items = [...listeNotifications];
    const q = notifQuery.trim().toLowerCase();
    if (q) {
      items = items.filter((n) => {
        const sujet = (n.sujet || "").toLowerCase();
        const nom = (n.user_nom || "").toLowerCase();
        const email = (n.user_email || "").toLowerCase();
        return sujet.includes(q) || nom.includes(q) || email.includes(q) || String(n.id).includes(q);
      });
    }
    if (notifStatut !== "tous") {
      items = items.filter((n) => n.statut === notifStatut);
    }
    if (notifCanal !== "tous") {
      items = items.filter((n) => n.canal === notifCanal);
    }
    if (notifErreursOnly) {
      items = items.filter((n) => (n.last_error || "").trim() !== "");
    }
    return items;
  })();
  const templatesAffiches = useMemo(
    () => REMINDER_TEMPLATE_FIELDS.filter((item) => SIMPLE_TEMPLATE_KEYS.includes(item.key)),
    []
  );
  const mailValidation = useMemo(() => {
    const manquants = [];
    if (!mailConfig.enabled) manquants.push("Activer l'envoi email");
    if (!emailValideSimple(mailConfig.from)) manquants.push("Adresse expéditeur valide");
    if (!String(mailConfig.from_name || "").trim()) manquants.push("Nom expéditeur");
    if (!String(mailConfig.host || "").trim()) manquants.push("Serveur SMTP");
    if (!(Number(mailConfig.port) > 0)) manquants.push("Port SMTP");
    if (!String(mailConfig.username || "").trim()) manquants.push("Utilisateur SMTP");
    if (!String(mailConfig.password || "").trim()) manquants.push("Mot de passe SMTP");
    if (!emailValideSimple(mailTest.to)) manquants.push("Email destinataire valide");
    return { ok: manquants.length === 0, manquants };
  }, [mailConfig, mailTest.to]);

  return (
    <div className="parametres">
      <div className="parametres-entete">
        <div>
          <h2 className="parametres-titre">Paramètres</h2>
          <p className="parametres-sous-titre">
            Gérez votre compte et les règles du système.
          </p>
        </div>

        <div className="zone-actions">
          <button type="button" className="btn-premium btn-principal" onClick={sauvegarderOnglet}>
            <i className="bi bi-check2-circle" />
            Enregistrer
          </button>
        </div>
      </div>

      {message ? <div className="toast-sauvegarde">{message}</div> : null}

      <div className="parametres-grille">
        <div className="parametres-menu">
          {onglets.map((o) => (
            <button
              key={o.cle}
              type="button"
              className={`parametres-menu-item ${ongletActif === o.cle ? "actif" : ""}`}
              onClick={() => ouvrirOnglet(o.cle)}
            >
              <i className={`bi ${o.icone}`} />
              {o.libelle}
            </button>
          ))}
        </div>

        <div className="parametres-contenu" ref={contenuRef}>
          {ongletActif === "profil" && (
            <>
              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-person" /> Profil administrateur
                </h3>

                <div className="profil-bloc">
                  <div className="profil-identite">
                    {String(admin.photo || "").trim() && failedPhotoUrl !== String(admin.photo || "").trim() ? (
                      <img
                        className="profil-photo"
                        src={admin.photo}
                        alt={admin.nom}
                        onError={() => setFailedPhotoUrl(String(admin.photo || "").trim())}
                      />
                    ) : (
                      <div className="profil-photo profil-photo-placeholder" aria-hidden="true">
                        <i className="bi bi-person-fill" />
                      </div>
                    )}
                    <div>
                      <p className="profil-nom">{admin.nom}</p>
                      <p className="profil-role">{admin.role}</p>
                    </div>
                  </div>

                  <div className="zone-actions">
                    <button type="button" className="btn-premium" onClick={sauvegarderOnglet}>
                      <i className="bi bi-pencil-square" />
                      Appliquer
                    </button>
                  </div>
                </div>

                <div className="separateur" />

                <div className="ligne-champs">
                  <ChampTexte
                    label="Nom"
                    valeur={admin.nom}
                    onChange={(v) => setAdmin((a) => ({ ...a, nom: v }))}
                    placeholder="Nom complet"
                  />
                  <ChampTexte
                    label="Email"
                    valeur={admin.email}
                    onChange={(v) => setAdmin((a) => ({ ...a, email: v }))}
                    placeholder="ex: admin@email.com"
                    type="email"
                  />
                  <ChampTexte
                    label="Téléphone"
                    valeur={admin.telephone}
                    onChange={(v) => setAdmin((a) => ({ ...a, telephone: v }))}
                    placeholder="+225 ..."
                  />
                </div>

                <div className="separateur" />

                <div className="champ">
                  <label>Photo de profil</label>

                  <div className="mode-photo">
                    <button
                      type="button"
                      className={`pastille-mode ${modePhoto === "url" ? "actif" : ""}`}
                      onClick={() => setModePhoto("url")}
                    >
                      URL
                    </button>
                    <button
                      type="button"
                      className={`pastille-mode ${modePhoto === "local" ? "actif" : ""}`}
                      onClick={() => setModePhoto("local")}
                    >
                      Fichier local
                    </button>
                  </div>

                  {modePhoto === "url" ? (
                    <>
                      <input
                        type="url"
                        value={admin.photo}
                        onChange={(e) => setAdmin((a) => ({ ...a, photo: e.target.value }))}
                        placeholder="https://..."
                      />
                      <p className="aide">Collez une URL d'image (PNG/JPG).</p>
                    </>
                  ) : (
                    <>
                      <input type="file" accept="image/*" onChange={gererChoixPhotoLocal} />
                      <p className="aide">
                        Choisissez une image locale. (Prévisualisation fictive OK)
                      </p>
                      {photoFichier ? (
                        <p className="aide">
                          Fichier sélectionné : <strong>{photoFichier.name}</strong>
                        </p>
                      ) : null}
                    </>
                  )}
                </div>
              </div>

              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-shield-lock" /> Changer le mot de passe
                </h3>

                <div className="ligne-champs">
                  <ChampTexte
                    label="Ancien mot de passe"
                    valeur={motPasse.ancien}
                    onChange={(v) => setMotPasse((m) => ({ ...m, ancien: v }))}
                    type="password"
                    placeholder="********"
                  />
                  <div />
                  <ChampTexte
                    label="Nouveau mot de passe"
                    valeur={motPasse.nouveau}
                    onChange={(v) => setMotPasse((m) => ({ ...m, nouveau: v }))}
                    type="password"
                    placeholder="Min 6 caractères"
                  />
                  <ChampTexte
                    label="Confirmer"
                    valeur={motPasse.confirmation}
                    onChange={(v) => setMotPasse((m) => ({ ...m, confirmation: v }))}
                    type="password"
                    placeholder="Répétez le mot de passe"
                  />
                </div>

                <div style={{ marginTop: 12 }} className="zone-actions">
                  <button type="button" className="btn-premium btn-danger" onClick={changerMotDePasse}>
                    <i className="bi bi-arrow-repeat" />
                    Mettre à jour
                  </button>
                </div>
              </div>
            </>
          )}

          {ongletActif === "securite" && (
            <>
              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-shield-check" /> Sécurité
                </h3>

                <p className="aide">
                  déconnexion de tous les appareils.
                </p>

                <div className="switch-ligne" style={{ marginTop: 12 }}>
                  <div className="switch-texte">
                    <strong>Déconnexion de tous les appareils</strong>
                    <span>Action sensible</span>
                  </div>
                  <button
                    type="button"
                    className="btn-premium"
                    onClick={() => afficherMessage("Fonction à ajouter plus tard.")}
                  >
                    <i className="bi bi-box-arrow-right" />
                    Exécuter
                  </button>
                </div>
              </div>

              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-database" /> Données locales
                </h3>
                <p className="aide">
                  Réinitialise les données stockées dans le navigateur.
                </p>
                <div className="zone-actions" style={{ marginTop: 10 }}>
                  <button type="button" className="btn-premium btn-danger" onClick={reinitialiserDonneesLocales}>
                    <i className="bi bi-trash3" />
                    Réinitialiser
                  </button>
                </div>
              </div>
            </>
          )}

          {ongletActif === "bibliotheque" && (
            <div className="carte-premium">
              <h3 className="carte-titre">
                <i className="bi bi-sliders" /> Paramètres Bibliothèque (Emprunts)
              </h3>

              <div className="ligne-champs">
                <ChampNombre
                  label="Durée d'emprunt (jours)"
                  valeur={systeme.emprunts.dureeJours}
                  onChange={(v) => setSysteme((s) => ({ ...s, emprunts: { ...s.emprunts, dureeJours: v } }))}
                />
                <ChampNombre
                  label="Max emprunts par utilisateur"
                  valeur={systeme.emprunts.maxEmpruntsParUtilisateur}
                  onChange={(v) =>
                    setSysteme((s) => ({
                      ...s,
                      emprunts: { ...s.emprunts, maxEmpruntsParUtilisateur: v }
                    }))
                  }
                />
              </div>

              <div style={{ marginTop: 12 }} className="switch-ligne">
                <div className="switch-texte">
                  <strong>Prolongation autorisée</strong>
                  <span>Permet à l'utilisateur de prolonger un emprunt</span>
                </div>
                <Switch
                  actif={systeme.emprunts.prolongationAutorisee}
                  onChange={(val) =>
                    setSysteme((s) => ({
                      ...s,
                      emprunts: { ...s.emprunts, prolongationAutorisee: val }
                    }))
                  }
                />
              </div>

              <div className="ligne-champs" style={{ marginTop: 12 }}>
                <ChampNombre
                  label="Max prolongations"
                  valeur={systeme.emprunts.maxProlongations}
                  onChange={(v) =>
                    setSysteme((s) => ({
                      ...s,
                      emprunts: { ...s.emprunts, maxProlongations: v }
                    }))
                  }
                />
                <ChampNombre
                  label="Durée prolongation (jours)"
                  valeur={systeme.emprunts.dureeProlongationJours}
                  onChange={(v) =>
                    setSysteme((s) => ({
                      ...s,
                      emprunts: { ...s.emprunts, dureeProlongationJours: v }
                    }))
                  }
                />
              </div>

              <div style={{ marginTop: 12 }} className="switch-ligne">
                <div className="switch-texte">
                  <strong>Bloquer si retard</strong>
                  <span>Empêche un utilisateur en retard d'emprunter</span>
                </div>
                <Switch
                  actif={systeme.emprunts.bloquerSiRetard}
                  onChange={(val) =>
                    setSysteme((s) => ({
                      ...s,
                      emprunts: { ...s.emprunts, bloquerSiRetard: val }
                    }))
                  }
                />
              </div>

              <div className="separateur" />

              <h3 className="carte-titre" style={{ marginTop: 0 }}>
                <i className="bi bi-cash-coin" /> Pénalités (option)
              </h3>

              <div className="switch-ligne">
                <div className="switch-texte">
                  <strong>Activer pénalité</strong>
                  <span>Montant par jour de retard</span>
                </div>
                <Switch
                  actif={systeme.penalites.activerPenalite}
                  onChange={(val) =>
                    setSysteme((s) => ({
                      ...s,
                      penalites: { ...s.penalites, activerPenalite: val }
                    }))
                  }
                />
              </div>

              <div className="ligne-champs" style={{ marginTop: 12 }}>
                <ChampNombre
                  label="Montant par jour (FCFA)"
                  valeur={systeme.penalites.montantParJour}
                  onChange={(v) =>
                    setSysteme((s) => ({
                      ...s,
                      penalites: { ...s.penalites, montantParJour: v }
                    }))
                  }
                />
                <ChampNombre
                  label="Seuil blocage (jours de retard)"
                  valeur={systeme.penalites.seuilBlocageJoursRetard}
                  onChange={(v) =>
                    setSysteme((s) => ({
                      ...s,
                      penalites: { ...s.penalites, seuilBlocageJoursRetard: v }
                    }))
                  }
                />
              </div>
            </div>
          )}

          {ongletActif === "reservations" && (
            <div className="carte-premium">
              <h3 className="carte-titre">
                <i className="bi bi-calendar-check" /> Règles de Réservations
              </h3>

              <div className="ligne-champs">
                <ChampNombre
                  label="Délai de retrait après notification (heures)"
                  valeur={systeme.reservations.delaiRetraitHeures}
                  onChange={(v) =>
                    setSysteme((s) => ({
                      ...s,
                      reservations: { ...s.reservations, delaiRetraitHeures: v }
                    }))
                  }
                />
                <ChampNombre
                  label="Max réservations actives par utilisateur"
                  valeur={systeme.reservations.maxReservationsActivesParUtilisateur}
                  onChange={(v) =>
                    setSysteme((s) => ({
                      ...s,
                      reservations: { ...s.reservations, maxReservationsActivesParUtilisateur: v }
                    }))
                  }
                />
              </div>

              <div style={{ marginTop: 12 }} className="switch-ligne">
                <div className="switch-texte">
                  <strong>Interdire double réservation même livre</strong>
                  <span>Empêche de réserver 2 fois le même livre</span>
                </div>
                <Switch
                  actif={systeme.reservations.interdireDoubleReservationMemeLivre}
                  onChange={(val) =>
                    setSysteme((s) => ({
                      ...s,
                      reservations: {
                        ...s.reservations,
                        interdireDoubleReservationMemeLivre: val
                      }
                    }))
                  }
                />
              </div>

              <p className="aide" style={{ marginTop: 10 }}>
                Recommandé : <strong>48h</strong> pour le retrait après notification.
              </p>
            </div>
          )}

          {ongletActif === "notifications" && (
            <>
              <div className="carte-premium" ref={notifTopRef}>
                <h3 className="carte-titre">
                  <i className="bi bi-bell" /> Notifications
                </h3>

                <div className="switch-ligne">
                  <div className="switch-texte">
                    <strong>Activer les notifications</strong>
                    <span>Contrôle global (site + email)</span>
                  </div>
                  <Switch
                    actif={notifications.activer}
                    onChange={(val) => setNotifications((n) => ({ ...n, activer: val }))}
                  />
                </div>
              </div>

              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-rocket-takeoff" /> Actions admin (emails)
                </h3>
                <p className="aide">Version simple pour usage local (XAMPP): activez l'envoi puis testez avec une adresse mail.</p>
                <p className="aide" style={{ marginTop: 6 }}>
                  État SMTP: <strong>{mailValidation.ok ? "Configuration prête" : "Configuration incomplète"}</strong>
                </p>
                {!mailValidation.ok ? (
                  <p className="aide">Champs à compléter: {mailValidation.manquants.join(", ")}.</p>
                ) : null}
                <div className="separateur" />
                <div className="switch-ligne">
                  <div className="switch-texte">
                    <strong>Activer l'envoi email</strong>
                    <span>Active/désactive l'envoi SMTP global</span>
                  </div>
                  <Switch
                    actif={mailConfig.enabled}
                    onChange={(val) => setMailConfig((m) => ({ ...m, enabled: val }))}
                  />
                </div>
                <div className="ligne-champs" style={{ marginTop: 12 }}>
                  <ChampTexte
                    label="Adresse expéditeur"
                    valeur={mailConfig.from}
                    onChange={(v) => setMailConfig((m) => ({ ...m, from: v }))}
                    placeholder="no-reply@domaine.com"
                    type="email"
                  />
                  <ChampTexte
                    label="Nom expéditeur"
                    valeur={mailConfig.from_name}
                    onChange={(v) => setMailConfig((m) => ({ ...m, from_name: v }))}
                    placeholder="Bibliotheque Numerique"
                  />
                </div>
                <div className="separateur" />
                <div className="ligne-champs">
                  <ChampTexte
                    label="Email de test (destinataire)"
                    valeur={mailTest.to}
                    onChange={(v) => setMailTest((t) => ({ ...t, to: v }))}
                    placeholder="destinataire@email.com"
                    type="email"
                  />
                  <ChampTexte
                    label="Sujet"
                    valeur={mailTest.subject}
                    onChange={(v) => setMailTest((t) => ({ ...t, subject: v }))}
                    placeholder="Sujet"
                  />
                </div>
                <div className="champ">
                  <label>Message de test</label>
                  <textarea
                    className="p-textarea"
                    rows={3}
                    value={mailTest.message}
                    onChange={(e) => setMailTest((t) => ({ ...t, message: e.target.value }))}
                  />
                </div>
                <div className="zone-actions" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn-premium"
                    onClick={() => setMailAdvancedOpen((v) => !v)}
                  >
                    <i className={`bi ${mailAdvancedOpen ? "bi-chevron-up" : "bi-chevron-down"}`} />
                    {mailAdvancedOpen ? "Masquer SMTP avancé" : "Afficher SMTP avancé"}
                  </button>
                </div>
                {mailAdvancedOpen ? (
                  <>
                    <div className="ligne-champs" style={{ marginTop: 12 }}>
                      <ChampTexte
                        label="Serveur SMTP"
                        valeur={mailConfig.host}
                        onChange={(v) => setMailConfig((m) => ({ ...m, host: v }))}
                        placeholder="smtp.gmail.com"
                      />
                      <ChampNombre
                        label="Port SMTP"
                        valeur={Number(mailConfig.port || 0)}
                        onChange={(v) => setMailConfig((m) => ({ ...m, port: Number(v) }))}
                      />
                      <ChampSelect
                        label="Sécurité"
                        valeur={mailConfig.encryption}
                        options={["tls", "ssl"]}
                        onChange={(v) => setMailConfig((m) => ({ ...m, encryption: v }))}
                      />
                    </div>
                    <div className="ligne-champs" style={{ marginTop: 12 }}>
                      <ChampTexte
                        label="Utilisateur SMTP"
                        valeur={mailConfig.username}
                        onChange={(v) => setMailConfig((m) => ({ ...m, username: v }))}
                        placeholder="compte SMTP"
                      />
                      <ChampTexte
                        label="Mot de passe SMTP"
                        valeur={mailConfig.password}
                        onChange={(v) => setMailConfig((m) => ({ ...m, password: v }))}
                        placeholder="********"
                        type="password"
                      />
                    </div>
                  </>
                ) : null}
                <div className="zone-actions" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="btn-premium"
                    onClick={runNotificationsReminders}
                    disabled={notifActionState.running}
                  >
                    <i className="bi bi-bell" />
                    Générer les rappels
                  </button>
                  <button
                    type="button"
                    className="btn-premium btn-principal"
                    onClick={dispatchNotificationsNow}
                    disabled={notifActionState.running}
                  >
                    <i className="bi bi-send" />
                    Envoyer maintenant
                  </button>
                  <button
                    type="button"
                    className="btn-premium"
                    onClick={envoyerMailTest}
                    disabled={mailTestState.running || !mailValidation.ok}
                  >
                    <i className="bi bi-envelope-check" />
                    {mailTestState.running ? "Test en cours..." : "Tester SMTP"}
                  </button>
                </div>
                {notifActionState.last ? (
                  <p className="aide" style={{ marginTop: 8 }}>{notifActionState.last}</p>
                ) : null}
                {mailTestState.last ? (
                  <p className="aide" style={{ marginTop: 8 }}>{mailTestState.last}</p>
                ) : null}
                <p className="aide" style={{ marginTop: 8 }}>
                  En local XAMPP, configurez un vrai SMTP (Gmail/Outlook/Mailtrap). Le test sauvegarde automatiquement la configuration mail avant envoi.
                </p>
              </div>

              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-chat-left-text" /> Modeles de messages de notification
                </h3>
                <p className="aide">
                  Variables disponibles: <code>{"{nom}"}</code>, <code>{"{titre}"}</code>, <code>{"{retour_prevu}"}</code>, <code>{"{jours_retard}"}</code>, <code>{"{expiration}"}</code>, <code>{"{code_retrait}"}</code>.
                </p>
                <p className="aide">Affichage simplifie pour bibliothecaire (messages essentiels uniquement).</p>
                <div className="notif-templates">
                  {templatesAffiches.map((item) => (
                    <div key={item.key} className="notif-template-item">
                      <button
                        type="button"
                        className="notif-template-toggle"
                        onClick={() => setTemplateOuvert((prev) => (prev === item.key ? null : item.key))}
                      >
                        <div className="notif-template-head">
                          <div className="notif-template-title">
                            <i className={`bi ${item.icone}`} />
                            <span>{item.titre}</span>
                          </div>
                          <i className={`bi ${templateOuvert === item.key ? "bi-chevron-up" : "bi-chevron-down"}`} />
                        </div>
                      </button>
                      {templateOuvert === item.key ? (
                        <>
                          <div className="champ">
                            <label>Sujet</label>
                            <input
                              value={notifications.templates?.[item.sujet] || ""}
                              onChange={(e) => setTemplateField(item.sujet, e.target.value)}
                            />
                          </div>
                          <div className="champ">
                            <label>Message</label>
                            <textarea
                              className="p-textarea"
                              rows={3}
                              value={notifications.templates?.[item.message] || ""}
                              onChange={(e) => setTemplateField(item.message, e.target.value)}
                            />
                          </div>
                        </>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <div className="carte-premium">
                <button
                  type="button"
                  className="notif-template-toggle"
                  onClick={() => setJournalOuvert((v) => !v)}
                >
                  <div className="notif-template-head">
                    <h3 className="carte-titre" style={{ margin: 0 }}>
                      <i className="bi bi-archive" /> Journal des notifications
                    </h3>
                    <i className={`bi ${journalOuvert ? "bi-chevron-up" : "bi-chevron-down"}`} />
                  </div>
                </button>
                {journalOuvert ? (
                  demoMode ? (
                    <p className="aide">Indisponible en mode démo.</p>
                  ) : notifChargement ? (
                    <p className="aide">Chargement...</p>
                  ) : listeNotifications.length === 0 ? (
                    <p className="aide">Aucune notification enregistrée.</p>
                  ) : (
                    <>
                      <div className="notif-outils">
                        <input
                          type="text"
                          placeholder="Rechercher (sujet, nom, email...)"
                          value={notifQuery}
                          onChange={(e) => setNotifQuery(e.target.value)}
                        />
                        <select value={notifStatut} onChange={(e) => setNotifStatut(e.target.value)}>
                          <option value="tous">Tous statuts</option>
                          <option value="cree">Créée</option>
                          <option value="envoye">Envoyée</option>
                          <option value="echec">Échec</option>
                        </select>
                        <select value={notifCanal} onChange={(e) => setNotifCanal(e.target.value)}>
                          <option value="tous">Tous canaux</option>
                          <option value="email">Email</option>
                          <option value="site">Site</option>
                        </select>
                        <label className="notif-check">
                          <input
                            type="checkbox"
                            checked={notifErreursOnly}
                            onChange={(e) => setNotifErreursOnly(e.target.checked)}
                          />
                          Erreurs
                        </label>
                        <button type="button" className="btn-premium" onClick={() => setNotifLimit(20)}>
                          Actualiser
                        </button>
                        <button type="button" className="btn-premium" onClick={exporterNotificationsCSV}>
                          Export CSV
                        </button>
                        <button type="button" className="btn-premium" onClick={exporterNotificationsPDF}>
                          Export PDF
                        </button>
                      </div>
                      <div className="liste-notifs">
                        {notificationsFiltrees.map((n) => (
                          <div key={n.id} className="ligne-notif">
                            <div className="notif-titre">{n.sujet}</div>
                            <div className="notif-meta">
                              {n.user_nom || "Utilisateur"} • {n.canal} • {n.statut}
                            </div>
                            <span className={`notif-badge notif-${n.statut}`}>{n.statut}</span>
                            {n.last_error ? (
                              <div className="notif-erreur">
                                {n.last_error}
                              </div>
                            ) : null}
                            {n.statut === "echec" ? (
                              <button
                                type="button"
                                className="btn-premium btn-mini"
                                onClick={() => renvoyerNotification(n.id)}
                              >
                                Renvoyer
                              </button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                      <div className="zone-actions" style={{ marginTop: 10 }}>
                        <button type="button" className="btn-premium" onClick={() => setNotifLimit((v) => v + 20)}>
                          Charger plus
                        </button>
                      </div>
                    </>
                  )
                ) : (
                  <p className="aide">Cliquez pour afficher le journal.</p>
                )}
              </div>

              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-window" /> Notifications sur le site
                </h3>

                <div className="liste-choix">
                  <Choix
                    libelle="Livre disponible après réservation (48h)"
                    coche={notifications.site.livreDisponibleApresReservation}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        site: { ...n.site, livreDisponibleApresReservation: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Rappel 24h avant retour"
                    coche={notifications.site.rappelAvantRetour24h}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        site: { ...n.site, rappelAvantRetour24h: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Alerte retard d'emprunt"
                    coche={notifications.site.alerteRetardEmprunt}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        site: { ...n.site, alerteRetardEmprunt: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Confirmation d'emprunt"
                    coche={notifications.site.confirmationEmprunt}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        site: { ...n.site, confirmationEmprunt: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Confirmation de retour"
                    coche={notifications.site.confirmationRetour}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        site: { ...n.site, confirmationRetour: val }
                      }))
                    }
                  />
                </div>
              </div>

              <div className="carte-premium">
                <h3 className="carte-titre">
                  <i className="bi bi-envelope" /> Notifications par email
                </h3>

                <div className="liste-choix">
                  <Choix
                    libelle="Livre disponible après réservation (48h)"
                    coche={notifications.email.livreDisponibleApresReservation}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        email: { ...n.email, livreDisponibleApresReservation: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Rappel 24h avant retour"
                    coche={notifications.email.rappelAvantRetour24h}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        email: { ...n.email, rappelAvantRetour24h: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Alerte retard d'emprunt"
                    coche={notifications.email.alerteRetardEmprunt}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        email: { ...n.email, alerteRetardEmprunt: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Confirmation d'emprunt"
                    coche={notifications.email.confirmationEmprunt}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        email: { ...n.email, confirmationEmprunt: val }
                      }))
                    }
                  />
                  <Choix
                    libelle="Confirmation de retour"
                    coche={notifications.email.confirmationRetour}
                    desactive={!notifications.activer}
                    onChange={(val) =>
                      setNotifications((n) => ({
                        ...n,
                        email: { ...n.email, confirmationRetour: val }
                      }))
                    }
                  />
                </div>

                <p className="aide" style={{ marginTop: 10 }}>
                  Les rappels utilisent les canaux Email et Site selon les options ci-dessus.
                </p>
              </div>
            </>
          )}

          {ongletActif === "apparence" && (
            <div className="carte-premium">
              <h3 className="carte-titre">
                <i className="bi bi-palette" /> Apparence & Interface
              </h3>

              <div className="ligne-champs">
                <ChampSelect
                  label="Langue"
                  valeur={apparence.langue}
                  options={["Français"]}
                  onChange={(v) => setApparence((a) => ({ ...a, langue: v }))}
                />
                <ChampSelect
                  label="Format de date"
                  valeur={apparence.formatDate}
                  options={["JJ/MM/AAAA", "AAAA-MM-JJ"]}
                  onChange={(v) => setApparence((a) => ({ ...a, formatDate: v }))}
                />
                <ChampNombre
                  label="Lignes par page"
                  valeur={apparence.lignesParPage}
                  onChange={(v) => setApparence((a) => ({ ...a, lignesParPage: v }))}
                />
                <ChampSelect
                  label="Thème"
                  valeur={apparence.theme}
                  options={["Clair"]}
                  onChange={(v) => setApparence((a) => ({ ...a, theme: v }))}
                />
              </div>

              <p className="aide" style={{ marginTop: 10 }}>
                (apres on va ajouter mode sombre)
              </p>

              <div className="switch-ligne" style={{ marginTop: 14 }}>
                <div className="switch-texte">
                  <strong>Mode démonstration</strong>
                  <span>Affiche des données fictives pour les présentations.</span>
                </div>
                <Switch actif={demoMode} onChange={basculerModeDemo} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ChampTexte({ label, valeur, onChange, placeholder = "", type = "text" }) {
  return (
    <div className="champ">
      <label>{label}</label>
      <input
        type={type}
        value={valeur}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function ChampNombre({ label, valeur, onChange }) {
  return (
    <div className="champ">
      <label>{label}</label>
      <input
        type="number"
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function ChampSelect({ label, valeur, options, onChange }) {
  return (
    <div className="champ">
      <label>{label}</label>
      <select value={valeur} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

function Switch({ actif, onChange }) {
  return (
    <button
      type="button"
      className={`switch-bouton ${actif ? "actif" : ""}`}
      onClick={() => onChange(!actif)}
      aria-pressed={actif}
    >
      <span className="rond" />
    </button>
  );
}

function Choix({ libelle, coche, onChange, desactive = false }) {
  return (
    <label className="choix" style={{ opacity: desactive ? 0.55 : 1 }}>
      <input
        type="checkbox"
        checked={coche}
        disabled={desactive}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="libelle">{libelle}</span>
    </label>
  );
}








