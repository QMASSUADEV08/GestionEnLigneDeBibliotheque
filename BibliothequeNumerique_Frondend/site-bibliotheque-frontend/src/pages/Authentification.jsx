import '../styles/pages/Authentification.css'
import { useEffect } from 'react'
import { CarteAuth } from '../components/authentification/CarteAuth'
import { utiliserAuth } from '../context/ContexteAuth'
import { utiliserRouteur } from '../routeur'

export const Authentification = ({ mode }) => {
  const { utilisateur, connexion, inscription } = utiliserAuth()
  const { naviguer } = utiliserRouteur()

  useEffect(() => {
    if (utilisateur) naviguer('/tableau-de-bord')
  }, [utilisateur, naviguer])

  const estInscription = mode === 'signup'

  const gererEnvoi = (donnees) => {
    if (estInscription) {
      inscription(donnees)
    } else {
      connexion(donnees)
    }
    naviguer('/tableau-de-bord')
  }

  return (
    <main className="auth">
      <div className="auth__panel">
        <h1>{estInscription ? 'Creer un compte' : 'Connexion'}</h1>
        <p>
          {estInscription
            ? 'Accedez aux demandes demprunt et aux reservations en quelques minutes.'
            : 'Connectez-vous pour acceder a votre tableau de bord.'}
        </p>
      </div>
      <CarteAuth
        titre={estInscription ? 'Creer un compte' : 'Se connecter'}
        sousTitre={
          estInscription
            ? 'Vos informations seront verifiees par la bibliotheque.'
            : 'Bienvenue a la bibliotheque UIYA.'
        }
        onSubmit={gererEnvoi}
        labelBouton={estInscription ? 'Activer mon compte' : 'Acceder au tableau de bord'}
        textePied={estInscription ? 'Deja un compte ?' : 'Pas encore de compte ?'}
        lienPied={{
          to: estInscription ? '/connexion' : '/inscription',
          label: estInscription ? 'Se connecter' : 'Creer un compte'
        }}
      />
    </main>
  )
}




