import '../../styles/components/tableau-bord/DemandesTableau.css'

const formaterDate = (iso) => {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleDateString('fr-FR')
  } catch (error) {
    return '-'
  }
}

export const DemandesTableau = ({
  demandes,
  titre = 'Mes demandes',
  messageVide = 'Aucune demande enregistree.',
  afficherProlongation = false,
  onDemanderProlongation
}) => {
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
          <div className={`table__row table__head ${afficherProlongation ? 'table__row--with-actions' : ''}`}>
            <span>Ouvrage</span>
            <span>Type</span>
            <span>Statut</span>
            <span>Code</span>
            {afficherProlongation ? <span>Action</span> : null}
          </div>
          {demandes.map((item) => {
            const peutProlonger = item.type === 'Emprunt' && !item.prolongationDemandee

            return (
              <div
                key={item.id}
                className={`table__row ${afficherProlongation ? 'table__row--with-actions' : ''}`}
              >
                <span>
                  <strong>{item.titre}</strong>
                  <small>{item.auteur}</small>
                  {item.dateRetourPrevue ? <small>Retour prevu: {formaterDate(item.dateRetourPrevue)}</small> : null}
                </span>
                <span>{item.type}</span>
                <span className={`status-badge ${classeStatut(item.statut)}`}>{item.statut}</span>
                <span className="code">{item.code}</span>
                {afficherProlongation ? (
                  <span>
                    <button
                      type="button"
                      className="table__action"
                      disabled={!peutProlonger}
                      onClick={() => onDemanderProlongation?.(item.id)}
                    >
                      {item.prolongationDemandee ? 'Prolongation envoyee' : 'Demander prolongement'}
                    </button>
                  </span>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
