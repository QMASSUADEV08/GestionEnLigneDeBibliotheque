import '../../styles/components/authentification/CarteAuth.css'

export const CarteAuth = ({
  onSubmit,
  className = '',
  mode = 'login',
  onSwitchMode
}) => {
  const estInscription = mode === 'signup'

  const handleSubmit = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const nom = form.get('name')
    const email = form.get('email')
    const password = form.get('password')
    onSubmit({ name: nom, email, password })
  }

  return (
    <div className={`auth-card ${className}`.trim()}>
      <div className={`auth-login-shell ${estInscription ? 'is-signup' : 'is-login'}`}>
        <section className="auth-login-shell__left">
          <div className="auth-login-shell__brand">UIYA</div>
          <div key={mode} className="auth-login-shell__content">
            <h2>{estInscription ? 'Creer un compte' : 'Connexion'}</h2>
            <p className="auth-login-shell__subtitle">
              {estInscription
                ? 'Creez votre compte lecteur en quelques secondes.'
                : 'Accedez a votre espace bibliotheque.'}
            </p>
            <form onSubmit={handleSubmit}>
              {estInscription ? (
                <label>
                  Nom complet
                  <input name="name" type="text" required placeholder="Votre nom complet" />
                </label>
              ) : null}
              <label>
                Email institutionnel
                <input name="email" type="email" required placeholder="prenom.nom@uiya.edu" />
              </label>
              <label>
                Mot de passe
                <input
                  name="password"
                  type="password"
                  required
                  placeholder={estInscription ? 'Choisissez un mot de passe' : 'Votre mot de passe'}
                />
              </label>
              {!estInscription ? (
                <div className="auth-login-shell__options">
                  <label className="auth-login-shell__remember">
                    <input type="checkbox" name="remember" />
                    Se souvenir de moi
                  </label>
                  <button type="button" className="auth-login-shell__link">
                    Mot de passe oublie ?
                  </button>
                </div>
              ) : null}
              <button type="submit" className="btn btn--primary">
                {estInscription ? "S'inscrire" : 'Se connecter'}
              </button>
            </form>
            <div className="auth-card__footer">
              <span>{estInscription ? 'Deja un compte ?' : 'Pas encore de compte ?'}</span>
              <button
                type="button"
                className="auth-login-shell__link"
                onClick={() => onSwitchMode?.(estInscription ? 'login' : 'signup')}
              >
                {estInscription ? 'Se connecter' : 'Creer un compte'}
              </button>
            </div>
          </div>
        </section>
        <aside className="auth-login-shell__right">
          <div key={`${mode}-panel`} className="auth-login-shell__panel">
            <div className="auth-login-shell__panel-brand">Bibliotheque UIYA</div>
            <h3>Bienvenue !</h3>
            <p>
              {estInscription
                ? 'Connectez-vous pour suivre vos emprunts et vos reservations.'
                : 'Creez un compte pour reserver des livres et suivre vos lectures.'}
            </p>
            <div className="auth-login-shell__features">
              <span>Catalogue</span>
              <span>Emprunts</span>
              <span>Reservations</span>
              <span>Notifications</span>
            </div>
            <button
              type="button"
              className="auth-login-shell__panel-btn"
              onClick={() => onSwitchMode?.(estInscription ? 'login' : 'signup')}
            >
              {estInscription ? 'Se connecter' : "S'inscrire"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}




