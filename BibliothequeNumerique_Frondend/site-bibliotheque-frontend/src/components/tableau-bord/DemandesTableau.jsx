import '../../styles/components/tableau-bord/DemandesTableau.css'

const formaterDate = (iso) => {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleDateString('fr-FR')
  } catch {
    return '-'
  }
}

const estEmpruntActif = (item) => {
  const statutBackend = String(item?.statutBackend || '').toLowerCase()
  const dateRetour = item?.dateRetourPrevue ? new Date(item.dateRetourPrevue) : null
  const aujourdhui = new Date()
  aujourdhui.setHours(0, 0, 0, 0)
  const dansDelai = dateRetour instanceof Date && !Number.isNaN(dateRetour.getTime()) ? dateRetour >= aujourdhui : true
  if (statutBackend) return statutBackend === 'actif' && dansDelai
  return String(item?.statut || '').toLowerCase() === 'validee' && dansDelai
}

const estDemandeAnnulable = (item) => {
  const statutBackend = String(item?.statutBackend || '').toLowerCase()
  if (item?.type === 'Emprunt') {
    if (statutBackend) return ['en_attente', 'en_attente_livraison'].includes(statutBackend)
    return String(item?.statut || '').toLowerCase() === 'en attente'
  }
  if (item?.type === 'Reservation') {
    if (statutBackend) return ['active', 'notifiee'].includes(statutBackend)
    return String(item?.statut || '').toLowerCase() === 'en attente'
  }
  return false
}

const estReservationConfirmable = (item) =>
  item?.type === 'Reservation' && String(item?.statutBackend || '').toLowerCase() === 'notifiee'

export const DemandesTableau = ({
  demandes,
  titre = 'Mes demandes',
  messageVide = 'Aucune demande enregistree.',
  afficherProlongation = false,
  onDemanderProlongation,
  afficherAnnulation = false,
  onAnnulerDemande,
  afficherConfirmation = false,
  onConfirmerDemande
}) => {
  const avecActions = afficherProlongation || afficherAnnulation || afficherConfirmation
  const classeStatut = (statut) => {
    if (statut === 'Validee') return 'is-valid'
    if (statut === 'Refusee') return 'is-refused'
    return 'is-pending'
  }

  return (
    <div className="dashboard__panel reveal">
      <h3>{titre}</h3>
      {demandes.length === 0 ? (
        <p className="dashboard__empty">{messageVide}</p>
      ) : (
        <div className="table">
          <div className={`table__row table__head ${avecActions ? 'table__row--with-actions' : ''}`}>
            <span>Ouvrage</span>
            <span>Type</span>
            <span>Statut</span>
            <span>Code</span>
            {avecActions ? <span>Action</span> : null}
          </div>
          {demandes.map((item) => {
            const peutProlonger =
              item.type === 'Emprunt' && estEmpruntActif(item) && !item.prolongationDemandee
            const peutAnnuler = estDemandeAnnulable(item)
            const peutConfirmer = estReservationConfirmable(item)
            const afficherActionProlongation = afficherProlongation && peutProlonger
            const afficherActionAnnulation = afficherAnnulation && peutAnnuler
            const afficherActionConfirmation = afficherConfirmation && peutConfirmer
            const aDesActions =
              afficherActionProlongation || afficherActionAnnulation || afficherActionConfirmation

            return (
              <div
                key={item.id}
                className={`table__row ${avecActions ? 'table__row--with-actions' : ''}`}
              >
                <span>
                  <strong>{item.titre}</strong>
                  <small>{item.auteur}</small>
                  {item.dateRetourPrevue ? <small>Retour prevu: {formaterDate(item.dateRetourPrevue)}</small> : null}
                </span>
                <span>{item.type}</span>
                <span className={`status-badge ${classeStatut(item.statut)}`}>{item.statut}</span>
                <span className="code">{item.code}</span>
                {aDesActions ? (
                  <span>
                    {afficherActionProlongation ? (
                      <button
                        type="button"
                        className="table__action"
                        onClick={() => onDemanderProlongation?.(item.id)}
                      >
                        Demander prolongement
                      </button>
                    ) : null}
                    {afficherActionAnnulation ? (
                      <button
                        type="button"
                        className="table__action table__action--danger"
                        onClick={() => onAnnulerDemande?.(item.id)}
                      >
                        Annuler
                      </button>
                    ) : null}
                    {afficherActionConfirmation ? (
                      <button
                        type="button"
                        className="table__action table__action--confirm"
                        onClick={() => onConfirmerDemande?.(item.id)}
                      >
                        Confirmer
                      </button>
                    ) : null}
                  </span>
                ) : avecActions ? (
                  <span className="table__action-placeholder">...</span>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
