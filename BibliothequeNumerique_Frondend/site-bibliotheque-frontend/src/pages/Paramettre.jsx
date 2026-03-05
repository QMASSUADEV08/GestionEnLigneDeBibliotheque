import '../styles/pages/Paramettre.css'
import { useEffect, useMemo, useState } from 'react'
import { utiliserAuth } from '../context/ContexteAuth'
import { utiliserDemoMode } from '../context/ContexteDemo'
import { utiliserRouteur } from '../routeur'

export const Paramettre = () => {
  const { utilisateur, mettreAJourUtilisateur, changerMotDePasse, chargement } = utiliserAuth()
  const { demoMode, basculerDemoMode } = utiliserDemoMode()
  const { naviguer } = utiliserRouteur()
  const [sectionActive, setSectionActive] = useState('profil')
  const [nom, setNom] = useState()
  const [email, setEmail] = useState()
  const [telephone, setTelephone] = useState()
  const [photo, setPhoto] = useState()
  const [message, setMessage] = useState('')
  const [ancienMotDePasse, setAncienMotDePasse] = useState('')
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState('')
  const [confirmationMotDePasse, setConfirmationMotDePasse] = useState('')

  useEffect(() => {
    if (!chargement && !utilisateur) {
      naviguer('/connexion')
    }
  }, [chargement, utilisateur, naviguer])

  const valeursForm = useMemo(() => {
    if (!utilisateur) {
      return { nom: '', email: '', telephone: '', photo: '' }
    }
    return {
      nom: nom ?? utilisateur.name ?? '',
      email: email ?? utilisateur.email ?? '',
      telephone: telephone ?? utilisateur.telephone ?? '',
      photo: photo ?? utilisateur.photo ?? ''
    }
  }, [utilisateur, nom, email, telephone, photo])

  if (chargement) {
    return (
      <main className="section">
        <h2>Chargement des paramettres...</h2>
      </main>
    )
  }

  if (!utilisateur) return null

  const gererPhoto = (event) => {
    const fichier = event.target.files?.[0]
    if (!fichier) return
    const lecteur = new FileReader()
    lecteur.onload = () => {
      setPhoto(typeof lecteur.result === 'string' ? lecteur.result : '')
    }
    lecteur.readAsDataURL(fichier)
  }

  const sauvegarder = async () => {
    try {
      await mettreAJourUtilisateur({
        name: valeursForm.nom,
        email: valeursForm.email,
        telephone: valeursForm.telephone,
        photo: valeursForm.photo
      })
      setMessage('Informations mises a jour avec succes.')
      setTimeout(() => setMessage(''), 2400)
    } catch (error) {
      setMessage(error?.message || 'Mise a jour impossible.')
      setTimeout(() => setMessage(''), 2800)
    }
  }

  const sauvegarderMotDePasse = async () => {
    if (!ancienMotDePasse || !nouveauMotDePasse || !confirmationMotDePasse) {
      setMessage('Veuillez renseigner les trois champs de mot de passe.')
      setTimeout(() => setMessage(''), 2800)
      return
    }
    if (nouveauMotDePasse !== confirmationMotDePasse) {
      setMessage('La confirmation du mot de passe ne correspond pas.')
      setTimeout(() => setMessage(''), 2800)
      return
    }
    try {
      await changerMotDePasse({
        ancien: ancienMotDePasse,
        nouveau: nouveauMotDePasse
      })
      setAncienMotDePasse('')
      setNouveauMotDePasse('')
      setConfirmationMotDePasse('')
      setMessage('Mot de passe modifie avec succes.')
      setTimeout(() => setMessage(''), 2400)
    } catch (error) {
      setMessage(error?.message || 'Changement de mot de passe impossible.')
      setTimeout(() => setMessage(''), 2800)
    }
  }

  return (
    <main className="dashboard settings-dashboard">
      <aside className="dashboard__panel settings-sidebar reveal">
        <h3>Navigation</h3>
        <button
          type="button"
          className={`settings-sidebar__item ${sectionActive === 'profil' ? 'is-active' : ''}`}
          onClick={() => setSectionActive('profil')}
        >
          Profil
        </button>
        <button
          type="button"
          className={`settings-sidebar__item ${sectionActive === 'preferences' ? 'is-active' : ''}`}
          onClick={() => setSectionActive('preferences')}
        >
          Preferences
        </button>
      </aside>

      <div className="dashboard__content">
        <div className="dashboard__top settings-page__header reveal">
          <div>
            <h1>Paramettre</h1>
            <p>Gerez vos preferences de compte et vos notifications.</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={sauvegarder}>
            Sauvegarder
          </button>
        </div>

        {message ? <p className="settings-message">{message}</p> : null}

        <section className="dashboard__panel settings-demo reveal">
          <h3>Mode demo</h3>
          <p>
            Activez ce mode pour charger beaucoup de donnees fictives (catalogue, emprunts,
            reservations, notifications), comme la partie admin.
          </p>
          <button type="button" className="btn btn--ghost" onClick={basculerDemoMode}>
            {demoMode ? 'Desactiver le mode demo' : 'Activer le mode demo'}
          </button>
        </section>

        <div className="settings-grid">
          <section className="dashboard__panel settings-card reveal">
            <h3>Profil</h3>
            <div className="settings-photo">
              {valeursForm.photo ? (
                <img src={valeursForm.photo} alt="Photo utilisateur" />
              ) : (
                <span>{(valeursForm.nom || 'U').slice(0, 1).toUpperCase()}</span>
              )}
              <label className="settings-upload">
                Ajouter une photo
                <input type="file" accept="image/*" onChange={gererPhoto} />
              </label>
            </div>
            <div className="settings-field">
              <label>Nom</label>
              <input type="text" value={valeursForm.nom} onChange={(e) => setNom(e.target.value)} />
            </div>
            <div className="settings-field">
              <label>Email</label>
              <input type="email" value={valeursForm.email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="settings-field">
              <label>Telephone</label>
              <input
                type="text"
                value={valeursForm.telephone}
                onChange={(e) => setTelephone(e.target.value)}
              />
            </div>
          </section>

          <section className="dashboard__panel settings-card reveal">
            <h3>Preferences</h3>
            <label className="settings-toggle">
              <input type="checkbox" defaultChecked />
              Recevoir les notifications d'emprunt
            </label>
            <label className="settings-toggle">
              <input type="checkbox" defaultChecked />
              Recevoir les alertes de reservation
            </label>
            <label className="settings-toggle">
              <input type="checkbox" />
              Resume hebdomadaire par email
            </label>
            <label className="settings-toggle">
              <input type="checkbox" defaultChecked />
              Activer les rappels de retour
            </label>
          </section>

          <section className="dashboard__panel settings-card reveal">
            <h3>Securite</h3>
            <div className="settings-field">
              <label>Ancien mot de passe</label>
              <input
                type="password"
                value={ancienMotDePasse}
                onChange={(e) => setAncienMotDePasse(e.target.value)}
              />
            </div>
            <div className="settings-field">
              <label>Nouveau mot de passe</label>
              <input
                type="password"
                value={nouveauMotDePasse}
                onChange={(e) => setNouveauMotDePasse(e.target.value)}
              />
            </div>
            <div className="settings-field">
              <label>Confirmer le nouveau mot de passe</label>
              <input
                type="password"
                value={confirmationMotDePasse}
                onChange={(e) => setConfirmationMotDePasse(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn--primary" onClick={sauvegarderMotDePasse}>
              Modifier le mot de passe
            </button>
          </section>
        </div>
      </div>
    </main>
  )
}
