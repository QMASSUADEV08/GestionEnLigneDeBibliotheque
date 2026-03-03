import '../../styles/components/mise-en-page/PiedDePage.css'
import logo from '../../assets/logo-uiya-b.png'
import { Lien } from '../../routeur'

export const PiedDePage = () => {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <img src={logo} alt="UIYA" />
          <p>
            Bibliotheque numerique UIYA. Une experience premium pour decouvrir,
            reserver et emprunter vos ressources academiques.
          </p>
        </div>

        <div className="footer__links">
          <div>
            <h4>Bibliotheque</h4>
            <Lien to="/livres">Catalogue</Lien>
            <Lien to="/">Actualites</Lien>
            <Lien to="/">Evenements</Lien>
          </div>
          <div>
            <h4>Acces</h4>
            <Lien to="/connexion">Connexion</Lien>
            <Lien to="/inscription">Inscription</Lien>
            <Lien to="/tableau-de-bord">Tableau de bord</Lien>
          </div>
          <div>
            <h4>Contact</h4>
            <span>Yamoussoukro, CI</span>
            <span>contact@uiya.edu</span>
            <span>+225 01 23 45 67 89</span>
          </div>
        </div>
      </div>
      <div className="footer__bottom">
        <span>© 2026 UIYA Bibliotheque. Tous droits reserves.</span>
        <span>Concu pour une experience premium.</span>
      </div>
    </footer>
  )
}




