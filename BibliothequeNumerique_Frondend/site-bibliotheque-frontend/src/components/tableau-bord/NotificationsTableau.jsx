import '../../styles/components/tableau-bord/NotificationsTableau.css'
import { useMemo, useState } from 'react'

const formaterDate = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const labelType = (type) => {
  if (!type) return 'Info'
  if (String(type).includes('retard')) return 'Retard'
  if (String(type).includes('reservation')) return 'Reservation'
  if (String(type).includes('emprunt')) return 'Emprunt'
  return 'Info'
}

export const NotificationsTableau = ({
  notifications,
  titre = 'Notifications recentes',
  messageVide = 'Aucune notification pour le moment.',
  afficherFiltres = false,
  onMarquerLue,
  onToutMarquerLues
}) => {
  const [filtreType, setFiltreType] = useState('tous')
  const [filtreLecture, setFiltreLecture] = useState('tous')
  const items = useMemo(() => {
    return notifications.filter((item) => {
      const type = labelType(item.type).toLowerCase()
      const okType = filtreType === 'tous' || type === filtreType
      const okLecture =
        filtreLecture === 'tous' ||
        (filtreLecture === 'lus' && item.lu) ||
        (filtreLecture === 'non-lus' && !item.lu)
      return okType && okLecture
    })
  }, [notifications, filtreType, filtreLecture])

  return (
    <div className="dashboard__panel">
      <div className="notifications-head">
        <h3>{titre}</h3>
        {onToutMarquerLues ? (
          <button type="button" className="table__action" onClick={onToutMarquerLues}>
            Tout marquer lu
          </button>
        ) : null}
      </div>
      {afficherFiltres ? (
        <div className="notifications-filtres">
          <select value={filtreType} onChange={(e) => setFiltreType(e.target.value)}>
            <option value="tous">Tous types</option>
            <option value="emprunt">Emprunt</option>
            <option value="reservation">Reservation</option>
            <option value="retard">Retard</option>
            <option value="info">Info</option>
          </select>
          <select value={filtreLecture} onChange={(e) => setFiltreLecture(e.target.value)}>
            <option value="tous">Tous</option>
            <option value="non-lus">Non lus</option>
            <option value="lus">Lus</option>
          </select>
        </div>
      ) : null}
      {items.length === 0 ? (
        <p className="dashboard__empty">{messageVide}</p>
      ) : (
        <div className="notifications">
          {items.map((item) => (
            <div key={item.id} className={`notification ${item.lu ? 'is-read' : 'is-unread'}`}>
              <span className="notification__chip">{labelType(item.type)}</span>
              <strong>{item.titre}</strong>
              <p>{item.message}</p>
              {item.creeLe ? <small>{formaterDate(item.creeLe)}</small> : null}
              {onMarquerLue && !item.lu ? (
                <button
                  type="button"
                  className="table__action"
                  onClick={() => {
                    if (filtreLecture === 'non-lus') setFiltreLecture('tous')
                    onMarquerLue(item.id)
                  }}
                >
                  Marquer comme lu
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}




