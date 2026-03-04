import '../styles/pages/Authentification.css'
import { useEffect, useState } from 'react'
import { CarteAuth } from '../components/authentification/CarteAuth'
import { utiliserAuth } from '../context/ContexteAuth'
import { utiliserRouteur } from '../routeur'

export const Authentification = ({ mode }) => {
  const { utilisateur, connexion, inscription, deconnexion } = utiliserAuth()
  const { naviguer } = utiliserRouteur()
  const [modeActif, setModeActif] = useState(mode === 'signup' ? 'signup' : 'login')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  const gererEnvoi = async (donnees) => {
    setErreur('')
    setEnCours(true)
    try {
      if (modeActif === 'signup') {
        await inscription(donnees)
        await deconnexion()
        naviguer('/connexion')
        return
      } else {
        await connexion(donnees)
      }
      naviguer('/')
    } catch (error) {
      setErreur(error?.message || 'Connexion impossible')
    } finally {
      setEnCours(false)
    }
  }

  useEffect(() => {
    if (utilisateur && modeActif !== 'signup') naviguer('/')
  }, [utilisateur, modeActif, naviguer])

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
        erreur={erreur}
        enCours={enCours}
      />
    </main>
  )
}




