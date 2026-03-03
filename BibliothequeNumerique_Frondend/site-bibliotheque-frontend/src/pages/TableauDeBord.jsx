import '../styles/pages/TableauDeBord.css'
import { useMemo, useEffect, useState } from 'react'
import { utiliserAuth } from '../context/ContexteAuth'
import { utiliserRouteur, Lien } from '../routeur'
import { BarreLaterale } from '../components/tableau-bord/BarreLaterale'
import { CartesTableau } from '../components/tableau-bord/CartesTableau'
import { DemandesTableau } from '../components/tableau-bord/DemandesTableau'
import { NotificationsTableau } from '../components/tableau-bord/NotificationsTableau'

export const TableauDeBord = () => {
  const { utilisateur, demandes, notifications, demanderProlongation } = utiliserAuth()
  const { naviguer } = utiliserRouteur()
  const [sectionActive, setSectionActive] = useState('overview')
  const [messageAction, setMessageAction] = useState('')

  const demandesEmprunt = useMemo(() => demandes.filter((item) => item.type === 'Emprunt'), [demandes])
  const demandesReservation = useMemo(
    () => demandes.filter((item) => item.type === 'Reservation'),
    [demandes]
  )
  const notificationsRecentes = useMemo(() => notifications.slice(0, 6), [notifications])
  const demandesRecentes = useMemo(() => demandes.slice(0, 5), [demandes])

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

  const gererProlongation = (demandeId) => {
    const ok = demanderProlongation(demandeId)
    if (ok) {
      setMessageAction('Demande de prolongation envoyee.')
      setTimeout(() => setMessageAction(''), 2200)
    }
  }

  return (
    <main className="dashboard">
      <BarreLaterale
        utilisateur={utilisateur}
        sectionActive={sectionActive}
        onChangerSection={setSectionActive}
      />
      <div className="dashboard__content">
        <div className="dashboard__top">
          <div>
            <h1>Tableau de bord</h1>
            <p>Bienvenue {utilisateur.name}, suivez vos activites de lecture en temps reel.</p>
          </div>
          <div className="dashboard__quick-actions">
            <Lien to="/livres" className="btn btn--primary">
              Demande d'emprunt
            </Lien>
            <Lien to="/livres" className="btn btn--ghost">
              Reservation
            </Lien>
          </div>
        </div>

        {messageAction ? <p className="dashboard__notice">{messageAction}</p> : null}

        {sectionActive === 'overview' ? (
          <>
            <CartesTableau demandes={demandes} notifications={notifications} />
            <DemandesTableau
              titre="Dernieres demandes"
              demandes={demandesRecentes}
              messageVide="Vous n'avez pas encore de demande."
            />
            <NotificationsTableau
              titre="Dernieres notifications"
              notifications={notificationsRecentes}
              messageVide="Aucune notification recente."
            />
          </>
        ) : null}

        {sectionActive === 'emprunts' ? (
          <DemandesTableau
            titre="Mes emprunts"
            demandes={demandesEmprunt}
            afficherProlongation
            onDemanderProlongation={gererProlongation}
            messageVide="Aucun emprunt enregistre."
          />
        ) : null}

        {sectionActive === 'reservations' ? (
          <DemandesTableau
            titre="Mes reservations"
            demandes={demandesReservation}
            messageVide="Aucune reservation enregistree."
          />
        ) : null}

        {sectionActive === 'notifications' ? (
          <NotificationsTableau
            titre="Toutes mes notifications"
            notifications={notifications}
            messageVide="Aucune notification pour le moment."
          />
        ) : null}
      </div>
    </main>
  )
}
