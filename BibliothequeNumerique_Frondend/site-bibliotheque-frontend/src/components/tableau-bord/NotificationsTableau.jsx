import '../../styles/components/tableau-bord/NotificationsTableau.css'

export const NotificationsTableau = ({
  notifications,
  titre = 'Notifications recentes',
  messageVide = 'Aucune notification pour le moment.'
}) => {
  return (
    <div className="dashboard__panel reveal">
      <h3>{titre}</h3>
      {notifications.length === 0 ? (
        <p className="dashboard__empty">{messageVide}</p>
      ) : (
        <div className="notifications">
          {notifications.map((item, index) => (
            <div key={item.id} className="notification">
              <span className="notification__chip">Info {index + 1}</span>
              <strong>{item.titre}</strong>
              <p>{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}




