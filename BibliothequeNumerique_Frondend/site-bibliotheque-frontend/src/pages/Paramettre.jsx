import '../styles/pages/Paramettre.css'
import { useEffect, useState } from 'react'
import { utiliserAuth } from '../context/ContexteAuth'
import { utiliserRouteur } from '../routeur'

export const Paramettre = () => {
  const { utilisateur, mettreAJourUtilisateur } = utiliserAuth()
  const { naviguer } = utiliserRouteur()
  const [sectionActive, setSectionActive] = useState('profil')
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [telephone, setTelephone] = useState('')
  const [photo, setPhoto] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!utilisateur) {
      naviguer('/connexion')
      return
    }
    setNom(utilisateur.name || '')
    setEmail(utilisateur.email || '')
    setTelephone(utilisateur.telephone || '')
    setPhoto(utilisateur.photo || '')
  }, [utilisateur, naviguer])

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

  const sauvegarder = () => {
    mettreAJourUtilisateur({
      name: nom,
      email,
      telephone,
      photo
    })
    setMessage('Informations mises a jour avec succes.')
    setTimeout(() => setMessage(''), 2400)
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

        <div className="settings-grid">
          <section className="dashboard__panel settings-card reveal">
            <h3>Profil</h3>
            <div className="settings-photo">
              {photo ? (
                <img src={photo} alt="Photo utilisateur" />
              ) : (
                <span>{(nom || 'U').slice(0, 1).toUpperCase()}</span>
              )}
              <label className="settings-upload">
                Ajouter une photo
                <input type="file" accept="image/*" onChange={gererPhoto} />
              </label>
            </div>
            <div className="settings-field">
              <label>Nom</label>
              <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} />
            </div>
            <div className="settings-field">
              <label>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="settings-field">
              <label>Telephone</label>
              <input type="text" value={telephone} onChange={(e) => setTelephone(e.target.value)} />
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
        </div>
      </div>
    </main>
  )
}
