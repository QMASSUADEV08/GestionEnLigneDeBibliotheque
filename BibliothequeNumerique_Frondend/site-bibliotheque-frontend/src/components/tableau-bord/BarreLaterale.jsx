import '../../styles/components/tableau-bord/BarreLaterale.css'

const liens = [
  { label: 'Vue generale', key: 'overview' },
  { label: 'Emprunts', key: 'emprunts' },
  { label: 'Reservations', key: 'reservations' },
  { label: 'Notifications', key: 'notifications' }
]

export const BarreLaterale = ({ utilisateur, sectionActive, onChangerSection }) => {
  return (
    <aside className="dashboard__sidebar">
      <div className="dashboard__profile">
        {utilisateur.photo ? (
          <img src={utilisateur.photo} alt="Photo utilisateur" className="avatar avatar--image" />
        ) : (
          <span className="avatar">{utilisateur.name.slice(0, 1)}</span>
        )}
        <div>
          <strong>{utilisateur.name}</strong>
          <span>{utilisateur.email}</span>
        </div>
      </div>
      <nav>
        {liens.map((link) => (
          <button
            type="button"
            key={link.label}
            className={`dashboard__link ${sectionActive === link.key ? 'is-active' : ''}`}
            onClick={() => onChangerSection(link.key)}
          >
            {link.label}
          </button>
        ))}
      </nav>
    </aside>
  )
}




