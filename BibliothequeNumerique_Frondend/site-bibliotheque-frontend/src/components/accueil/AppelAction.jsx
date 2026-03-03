import '../../styles/components/accueil/AppelAction.css'
import { Lien } from '../../routeur'

export const AppelAction = () => {
  return (
    <section className="cta reveal">
      <div>
        <h2>Accedez aux ressources UIYA d aujourd hui.</h2>
        <p>
          Creez un compte pour reserver vos ouvrages et beneficier d un tableau de
          bord personnalise.
        </p>
      </div>
      <div className="cta__actions">
        <Lien to="/inscription" className="btn btn--primary">
          Commencer maintenant
        </Lien>
        <Lien to="/livres" className="btn btn--ghost">
          Voir le catalogue
        </Lien>
      </div>
    </section>
  )
}




