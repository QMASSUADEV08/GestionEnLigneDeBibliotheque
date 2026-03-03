import '../../styles/components/tableau-bord/CartesTableau.css'

export const CartesTableau = ({ demandes, notifications }) => {
  const enAttente = demandes.filter((item) => item.statut === 'En attente').length
  const derniereDemande = demandes[0]
  const cartes = [
    {
      titre: 'Demandes en cours',
      valeur: enAttente,
      description: 'Emprunts ou reservations',
      variante: 'pending'
    },
    {
      titre: 'Notifications',
      valeur: notifications.length,
      description: 'Mises a jour recentes',
      variante: 'notif'
    },
    {
      titre: 'Code actif',
      valeur: derniereDemande?.code || '—',
      description: 'Presentez ce code en bibliotheque',
      variante: 'code'
    }
  ]

  return (
    <div className="dashboard__cards">
      {cartes.map((carte) => (
        <article key={carte.titre} className={`dashboard-card dashboard-card--${carte.variante} reveal`}>
          <h4>{carte.titre}</h4>
          <strong>{carte.valeur}</strong>
          <span>{carte.description}</span>
        </article>
      ))}
    </div>
  )
}
