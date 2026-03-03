import '../styles/pages/TableauDeBord.css'
import { useEffect } from 'react'
import { utiliserAuth } from '../context/ContexteAuth'
import { utiliserRouteur, Lien } from '../routeur'
import { BarreLaterale } from '../components/tableau-bord/BarreLaterale'
import { CartesTableau } from '../components/tableau-bord/CartesTableau'
import { DemandesTableau } from '../components/tableau-bord/DemandesTableau'
import { NotificationsTableau } from '../components/tableau-bord/NotificationsTableau'

export const TableauDeBord = () => {
  const { utilisateur, demandes, notifications } = utiliserAuth()
  const { naviguer } = utiliserRouteur()

  useEffect(() => {
    if (!utilisateur) naviguer('/connexion')
  }, [utilisateur, naviguer])

  if (!utilisateur) {
    return (
      <main className="section">
        <h2>Connexion requise</h2>
        <Lien to="/connexion" className="btn btn--primary">
          Se connecter
        </Lien>
      </main>
    )
  }

  return (
    <main className="dashboard">
      <BarreLaterale utilisateur={utilisateur} />
      <div className="dashboard__content">
        <h1>Tableau de bord</h1>
        <CartesTableau demandes={demandes} notifications={notifications} />
        <DemandesTableau demandes={demandes} />
        <NotificationsTableau notifications={notifications} />
      </div>
    </main>
  )
}




