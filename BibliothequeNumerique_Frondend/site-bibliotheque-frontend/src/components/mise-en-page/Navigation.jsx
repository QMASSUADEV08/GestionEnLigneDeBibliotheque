import '../../styles/components/mise-en-page/Navigation.css'
import { Lien, useRouteur } from '../../routeur'
import { utiliserAuth } from '../../context/ContexteAuth'
import { useEffect, useRef, useState } from 'react'
import logo from '../../assets/logo-uiya.jpeg'

const liensNavigation = [
  { label: 'Accueil', to: '/' },
  { label: 'Livres', to: '/livres' },
  { label: 'Contact', to: '/#contact' }
]

export const Navigation = () => {
  const { utilisateur, deconnexion, notificationsNonLues } = utiliserAuth()
  const { chemin } = useRouteur()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [menuDashboardOuvert, setMenuDashboardOuvert] = useState(false)
  const [ancreActive, setAncreActive] = useState('')
  const menuRef = useRef(null)

  const lienEstActif = (to) => {
    if (to === '/#contact') return ancreActive === '/#contact'
    if (to === '/livres') return chemin.startsWith('/livres')
    if (to === '/') return chemin === '/' && ancreActive !== '/#contact'
    return chemin === to
  }

  useEffect(() => {
    const fermerMenu = (event) => {
      if (!menuRef.current) return
      if (!menuRef.current.contains(event.target)) {
        setMenuOuvert(false)
        setMenuDashboardOuvert(false)
      }
    }
    if (menuOuvert || menuDashboardOuvert) {
      document.addEventListener('click', fermerMenu)
    }
    return () => document.removeEventListener('click', fermerMenu)
  }, [menuOuvert, menuDashboardOuvert])

  return (
    <header className="nav">
      <div className="nav__inner" ref={menuRef}>
        <Lien to="/" className="nav__brand" onClick={() => setAncreActive('')}>
          <img src={logo} alt="UIYA Bibliotheque" />
          <div>
            <span>UIYA Bibliotheque</span>
          </div>
        </Lien>

        <button
          type="button"
          className="nav__toggle"
          onClick={() => setMenuOuvert((val) => !val)}
          aria-expanded={menuOuvert}
          aria-label="Ouvrir le menu"
        >
          <span />
          <span />
          <span />
        </button>

        <div className={`nav__menu ${menuOuvert ? 'is-open' : ''}`}>
          <nav className="nav__links">
            {liensNavigation.map((item) => (
              <Lien
                key={item.to}
                to={item.to}
                className={`nav__link ${item.label === 'Contact' ? 'nav__link--accent' : ''} ${lienEstActif(item.to) ? 'is-active' : ''}`}
                onClick={() => {
                  setMenuOuvert(false)
                  setAncreActive(item.to === '/#contact' ? '/#contact' : '')
                }}
              >
                {item.label}
              </Lien>
            ))}
          </nav>

          <div className="nav__actions">
            {utilisateur ? (
              <div className="nav__profile-menu">
                <button
                  type="button"
                  className="btn btn--ghost nav__profile-btn"
                  onClick={() => setMenuDashboardOuvert((v) => !v)}
                  aria-label="Ouvrir le menu utilisateur"
                >
                  {notificationsNonLues > 0 ? (
                    <span className="nav__notif-badge">
                      {notificationsNonLues > 99 ? '99+' : notificationsNonLues}
                    </span>
                  ) : null}
                  <span className="nav__person-icon" aria-hidden="true" />
                  <span>{menuDashboardOuvert ? '^' : 'v'}</span>
                </button>
                {menuDashboardOuvert ? (
                  <div className="nav__profile-dropdown">
                    <Lien to="/tableau-de-bord" onClick={() => setMenuDashboardOuvert(false)}>
                      Tableau de bord
                    </Lien>
                    <Lien to="/paramettre" onClick={() => setMenuDashboardOuvert(false)}>
                      Paramettre
                    </Lien>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDashboardOuvert(false)
                        deconnexion()
                      }}
                    >
                      Deconnexion
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <Lien to="/connexion" className="btn btn--ghost" onClick={() => setMenuOuvert(false)}>
                  Connexion
                </Lien>
                <Lien to="/inscription" className="btn btn--primary" onClick={() => setMenuOuvert(false)}>
                  Creer un compte
                </Lien>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
