import '../../styles/components/tableau-bord/BarreLaterale.css'
import { Lien } from '../../routeur'

const liens = [
  { label: 'Vue generale', href: '/tableau-de-bord' },
  { label: 'Emprunts', href: '/tableau-de-bord' },
  { label: 'Reservations', href: '/tableau-de-bord' },
  { label: 'Notifications', href: '/tableau-de-bord' }
]

export const BarreLaterale = ({ utilisateur }) => {
  return (
    <aside className="dashboard__sidebar">
      <div className="dashboard__profile">
        <span className="avatar">{utilisateur.name.slice(0, 1)}</span>
        <div>
          <strong>{utilisateur.name}</strong>
          <span>{utilisateur.email}</span>
        </div>
      </div>
      <nav>
        {liens.map((link) => (
          <Lien key={link.label} to={link.href} className="dashboard__link">
            {link.label}
          </Lien>
        ))}
      </nav>
    </aside>
  )
}




