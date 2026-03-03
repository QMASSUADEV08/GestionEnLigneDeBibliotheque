import '../../styles/components/tableau-bord/CartesTableau.css'

export const CartesTableau = ({ demandes, notifications }) => {
  const enAttente = demandes.filter((item) => item.statut === 'En attente').length

  return (
    <div className="dashboard__cards">
      <div className="dashboard-card reveal">
        <h4>Demandes en cours</h4>
        <strong>{enAttente}</strong>
        <span>Emprunts ou reservations</span>
      </div>
      <div className="dashboard-card reveal">
        <h4>Notifications</h4>
        <strong>{notifications.length}</strong>
        <span>Mises a jour recentes</span>
      </div>
      <div className="dashboard-card reveal">
        <h4>Code actif</h4>
        <strong>{demandes[0]?.code || '—'}</strong>
        <span>Presentez le code en bibliotheque</span>
      </div>
    </div>
  )
}




