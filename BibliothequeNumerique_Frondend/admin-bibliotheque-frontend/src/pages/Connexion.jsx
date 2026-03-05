import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/connexion.css";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../services/api";

export default function Connexion() {
  const [inscriptionActive, setInscriptionActive] = useState(false);
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [nom, setNom] = useState("");
  const [emailInscription, setEmailInscription] = useState("");
  const [motDePasseInscription, setMotDePasseInscription] = useState("");
  const [motDePasseConfirm, setMotDePasseConfirm] = useState("");
  const [erreur, setErreur] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetInfo, setResetInfo] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuth, login } = useAuth();
  const { push } = useToast();

  useEffect(() => {
    if (isAuth) {
      const destination = location.state?.from?.pathname || "/";
      navigate(destination, { replace: true });
    }
  }, [isAuth, location.state, navigate]);

  async function connecter(e) {
    e.preventDefault();
    setErreur("");
    setResetInfo("");
    if (!email.trim() || !motDePasse.trim()) {
      setErreur("Veuillez saisir l'email et le mot de passe.");
      push("Email ou mot de passe manquant.", "warn");
      return;
    }
    try {
      const res = await api.login({ email: email.trim(), password: motDePasse.trim() });
      login(res.token, res.refresh_token, res.user);
      const destination = location.state?.from?.pathname || "/";
      navigate(destination, { replace: true });
      push("Connexion réussie.", "success");
    } catch (err) {
      setErreur(err.message || "Erreur de connexion.");
      push(err.message || "Erreur de connexion.", "error");
    }
  }

  async function inscrire(e) {
    e.preventDefault();
    setErreur("");
    setResetInfo("");
    if (!nom.trim() || !emailInscription.trim() || !motDePasseInscription.trim()) {
      setErreur("Veuillez remplir tous les champs obligatoires.");
      push("Champs obligatoires manquants.", "warn");
      return;
    }
    if (motDePasseInscription !== motDePasseConfirm) {
      setErreur("Les mots de passe ne correspondent pas.");
      push("Les mots de passe ne correspondent pas.", "error");
      return;
    }
    if (/\d/.test(nom.trim())) {
      setErreur("Le nom ne doit pas contenir de chiffres.");
      push("Le nom ne doit pas contenir de chiffres.", "warn");
      return;
    }
    try {
      const res = await api.register({
        nom: nom.trim(),
        email: emailInscription.trim(),
        password: motDePasseInscription.trim(),
        role: "Admin",
        statut: "Actif"
      });
      login(res.token, res.refresh_token, res.user);
      const destination = location.state?.from?.pathname || "/";
      navigate(destination, { replace: true });
      push("Compte créé avec succès.", "success");
    } catch (err) {
      setErreur(err.message || "Erreur d'inscription.");
      push(err.message || "Erreur d'inscription.", "error");
    }
  }

  async function demanderReset(e) {
    e?.preventDefault?.();
    setErreur("");
    setResetInfo("");
    if (!resetEmail.trim()) {
      setErreur("Veuillez saisir votre email.");
      push("Email manquant.", "warn");
      return;
    }
    try {
      const res = await api.requestPasswordReset({ email: resetEmail.trim() });
      const tokenMsg = res?.debug_token ? `Token: ${res.debug_token}` : "";
      setResetInfo(`Un lien a été envoyé si le compte existe. ${tokenMsg}`.trim());
      push("Demande envoyée.", "success");
    } catch (err) {
      setErreur(err.message || "Erreur de réinitialisation.");
      push(err.message || "Erreur de réinitialisation.", "error");
    }
  }

  async function reinitialiser(e) {
    e?.preventDefault?.();
    setErreur("");
    setResetInfo("");
    if (!resetToken.trim() || !resetPassword.trim()) {
      setErreur("Token et mot de passe requis.");
      push("Champs manquants.", "warn");
      return;
    }
    if (resetPassword !== resetConfirm) {
      setErreur("Les mots de passe ne correspondent pas.");
      push("Les mots de passe ne correspondent pas.", "error");
      return;
    }
    try {
      await api.resetPassword({ token: resetToken.trim(), password: resetPassword.trim() });
      setResetInfo("Mot de passe réinitialisé. Vous pouvez vous connecter.");
      setResetToken("");
      setResetPassword("");
      setResetConfirm("");
      push("Mot de passe mis à jour.", "success");
    } catch (err) {
      setErreur(err.message || "Erreur de réinitialisation.");
      push(err.message || "Erreur de réinitialisation.", "error");
    }
  }

  function ouvrirConnexionSociale(provider) {
    setErreur("");
    setResetInfo("");
    push(`Connexion ${provider} bientôt disponible.`, "info");
  }

  return (
    <div className="connexion-page">
      <div className={`conteneur ${inscriptionActive ? "actif" : ""}`}>
        {/* FORMULAIRE CONNEXION */}
        <form className="formulaire connexion" onSubmit={connecter}>
          <div className="brand-mini">Bibliothèque de l'UIYA</div>
          <h2>Connexion</h2>
          <div className="form-sous-titre">Accédez à votre espace de gestion.</div>

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Mot de passe"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />

          <div className="options">
            <label>
              <input type="checkbox" /> Se souvenir de moi
            </label>
            <span className="lien" onClick={() => setResetOpen((v) => !v)}>
              Mot de passe oublié ?
            </span>
          </div>

              {resetOpen ? (
                <div className="reset-box">
                  <div className="reset-form">
                    <label className="reset-title">Réinitialiser</label>
                    <input
                      type="email"
                      placeholder="Votre email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                    />
                    <button className="btn-reset" type="button" onClick={demanderReset}>Envoyer le lien</button>
                  </div>

                  <div className="reset-form">
                    <input
                      type="text"
                      placeholder="Token de réinitialisation"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                />
                <input
                  type="password"
                  placeholder="Nouveau mot de passe"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                />
                    <input
                      type="password"
                      placeholder="Confirmer le mot de passe"
                      value={resetConfirm}
                      onChange={(e) => setResetConfirm(e.target.value)}
                    />
                    <button className="btn-reset ghost" type="button" onClick={reinitialiser}>Valider</button>
                  </div>
                </div>
              ) : null}

          {erreur ? <div className="message-erreur">{erreur}</div> : null}
          {resetInfo ? <div className="message-info">{resetInfo}</div> : null}

          <button className="btn-principal" type="submit">Se connecter</button>
        </form>

        {/* FORMULAIRE INSCRIPTION */}
        <form className="formulaire inscription" onSubmit={inscrire}>
          <div className="brand-mini">Bibliothèque de l'UIYA</div>
          <h2>Créer un compte</h2>
          <div className="form-sous-titre">Créez votre accès administrateur.</div>

          <input
            type="text"
            placeholder="Nom complet"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
          <input
            type="email"
            placeholder="Email"
            value={emailInscription}
            onChange={(e) => setEmailInscription(e.target.value)}
          />
          <input
            type="password"
            placeholder="Mot de passe"
            value={motDePasseInscription}
            onChange={(e) => setMotDePasseInscription(e.target.value)}
          />
          <input
            type="password"
            placeholder="Confirmer mot de passe"
            value={motDePasseConfirm}
            onChange={(e) => setMotDePasseConfirm(e.target.value)}
          />

          {erreur ? <div className="message-erreur">{erreur}</div> : null}

          <button className="btn-principal" type="submit">S'inscrire</button>
          <div className="switch-auth">
            <span>Déjà inscrit ?</span>
            <button
              type="button"
              className="switch-auth-btn"
              onClick={() => setInscriptionActive(false)}
            >
              Retour à la connexion
            </button>
          </div>
          <div className="petit-texte">Utilisez votre email institutionnel pour un accès rapide.</div>

          <div className="social-zone">
            <div className="social-titre">Inscription rapide</div>
            <div className="social-actions">
              <button
                type="button"
                className="social-btn"
                title="Google"
                onClick={() => ouvrirConnexionSociale("Google")}
              >
                <i className="bi bi-google" />
              </button>
              <button
                type="button"
                className="social-btn"
                title="Facebook"
                onClick={() => ouvrirConnexionSociale("Facebook")}
              >
                <i className="bi bi-facebook" />
              </button>
            </div>
          </div>
        </form>

        {/* PANNEAU COULISSANT */}
        <div className="panneau">
          <div className="panneau-contenu">
            {inscriptionActive ? (
              <>
                <div className="panneau-marque">Bibliothèque de l'UIYA</div>
                <h2>Bienvenue !</h2>
                <p>Déjà inscrit ? Connectez-vous pour continuer votre gestion de la bibliothèque.</p>
                <div className="panneau-features">
                  <span><i className="bi bi-book" /> Catalogue</span>
                  <span><i className="bi bi-journal-check" /> Emprunts</span>
                  <span><i className="bi bi-calendar2-check" /> Réservations</span>
                  <span><i className="bi bi-bell" /> Notifications</span>
                </div>
                <button
                  className="btn-secondaire"
                  onClick={() => setInscriptionActive(false)}
                  type="button"
                >
                  Se connecter
                </button>
              </>
            ) : (
              <>
                <div className="panneau-marque">Bibliothèque de l'UIYA</div>
                <h2>Bienvenue !</h2>
                <p>Créez un compte pour gérer les livres, les emprunts et les réservations.</p>
                <div className="panneau-features">
                  <span><i className="bi bi-person-badge" /> Compte admin</span>
                  <span><i className="bi bi-shield-check" /> Accès sécurisé</span>
                  <span><i className="bi bi-gear" /> Paramètres</span>
                  <span><i className="bi bi-graph-up-arrow" /> Statistiques</span>
                </div>
                <button
                  className="btn-secondaire"
                  onClick={() => setInscriptionActive(true)}
                  type="button"
                >
                  S'inscrire
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
