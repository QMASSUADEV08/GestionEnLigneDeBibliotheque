import '../styles/pages/Authentification.css'
import { useEffect, useState } from 'react'
import { CarteAuth } from '../components/authentification/CarteAuth'
import { utiliserAuth } from '../context/ContexteAuth'
import { utiliserRouteur } from '../routeur'

export const Authentification = ({ mode }) => {
  const { utilisateur, connexion, inscription } = utiliserAuth()
  const { naviguer } = utiliserRouteur()
  const [modeActif, setModeActif] = useState(mode === 'signup' ? 'signup' : 'login')

  const gererEnvoi = (donnees) => {
    if (modeActif === 'signup') {
      inscription(donnees)
    } else {
      connexion(donnees)
    }
    naviguer('/')
  }

  useEffect(() => {
    if (utilisateur) naviguer('/')
  }, [utilisateur, naviguer])

  useEffect(() => {
    setModeActif(mode === 'signup' ? 'signup' : 'login')
  }, [mode])

  return (
    <main className="auth auth--single">
      <CarteAuth
        className="auth-card--fullpage"
        mode={modeActif}
        onSwitchMode={setModeActif}
        onSubmit={gererEnvoi}
      />
    </main>
  )
}




