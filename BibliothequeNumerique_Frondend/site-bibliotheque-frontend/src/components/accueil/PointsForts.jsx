import '../../styles/components/accueil/PointsForts.css'
import '../../styles/components/commun/Cartes.css'
import { EnteteSection } from '../commun/EnteteSection'
import { Lien } from '../../routeur'

const pointsForts = [
  {
    titre: 'Catalogue intelligent',
    texte: 'Des filtres avances et des suggestions contextuelles pour trouver la bonne ressource plus vite.',
    metrique: '< 20 sec',
    legende: 'Temps moyen de recherche'
  },
  {
    titre: 'Reservation en un clic',
    texte: 'Depuis votre espace, reservez un ouvrage en ligne et suivez son statut en temps reel.',
    metrique: '1 action',
    legende: 'Pour reserver un livre'
  },
  {
    titre: 'Code unique demprunt',
    texte: 'Un code personnel et securise est genere automatiquement pour valider le retrait au guichet.',
    metrique: '100% trace',
    legende: 'Suivi des operations'
  }
]

export const PointsForts = () => {
  return (
    <section className="section section--alt experience-uiya">
      <EnteteSection
        sourcil="Experience UIYA"
        titre="Une experience campus plus simple et plus rapide"
        description="Chaque interaction a ete pensee pour reduire les frictions, du premier clic jusqu au retrait du livre."
        variante="signature"
        animer
      />
      <div className="grid grid--three experience-uiya__grid">
        {pointsForts.map((item, index) => (
          <article key={item.titre} className="feature-card reveal">
            <span className="feature-card__index">{`0${index + 1}`}</span>
            <span className="feature-card__badge">{item.metrique}</span>
            <h4>{item.titre}</h4>
            <p>{item.texte}</p>
            <span className="feature-card__caption">{item.legende}</span>
          </article>
        ))}
      </div>
      <div className="experience-uiya__barre reveal">
        <div>
          <strong>Parcours utilisateur optimise</strong>
          <span>Recherche, reservation et retrait centralises dans la meme interface.</span>
        </div>
        <Lien to="/livres" className="btn btn--ghost">
          Voir le catalogue
        </Lien>
      </div>
      <div className="experience-uiya__hint reveal">
        {['Recherche guidee', 'Reservation instantanee', 'Suivi transparent'].map((etape) => (
          <span key={etape} className="experience-uiya__tag">
            {etape}
          </span>
        ))}
      </div>
    </section>
  )
}
