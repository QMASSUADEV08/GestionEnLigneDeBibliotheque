import '../../styles/components/tableau-bord/NotificationsTableau.css'

export const NotificationsTableau = ({ notifications }) => {
  return (
    <div className="dashboard__panel reveal">
      <h3>Notifications recentes</h3>
      {notifications.length === 0 ? (
        <p>Aucune notification pour le moment.</p>
      ) : (
        <div className="notifications">
          {notifications.map((item) => (
            <div key={item.id} className="notification">
              <strong>{item.titre}</strong>
              <p>{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}




