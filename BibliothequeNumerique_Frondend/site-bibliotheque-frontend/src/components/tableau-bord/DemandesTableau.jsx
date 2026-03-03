import '../../styles/components/tableau-bord/DemandesTableau.css'

export const DemandesTableau = ({ demandes }) => {
  return (
    <div className="dashboard__panel reveal">
      <h3>Mes demandes</h3>
      {demandes.length === 0 ? (
        <p>Aucune demande enregistree.</p>
      ) : (
        <div className="table">
          <div className="table__row table__head">
            <span>Ouvrage</span>
            <span>Type</span>
            <span>Statut</span>
            <span>Code</span>
          </div>
          {demandes.map((item) => (
            <div key={item.id} className="table__row">
              <span>
                <strong>{item.titre}</strong>
                <small>{item.auteur}</small>
              </span>
              <span>{item.type}</span>
              <span>{item.statut}</span>
              <span className="code">{item.code}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}




