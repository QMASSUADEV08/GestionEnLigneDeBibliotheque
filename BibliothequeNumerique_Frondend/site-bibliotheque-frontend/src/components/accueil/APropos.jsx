import '../../styles/components/accueil/APropos.css'
import illustrationLecture from '../../assets/undraw_book-lover_m9n3.svg'

export const APropos = () => {
  const animerLettreParLettre = (texte) => {
    const lettres = Array.from(texte)
    return (
      <span className="lettres" aria-label={texte}>
        {lettres.map((lettre, index) => (
          <span
            key={`${lettre}-${index}`}
            className="lettre"
            style={{ '--delai-lettre': `${index * 0.04}s` }}
            aria-hidden="true"
          >
            {lettre === ' ' ? '\u00A0' : lettre}
          </span>
        ))}
      </span>
    )
  }

  return (
    <section className="apropos-section">
      <div className="apropos__content reveal reveal-late">
        <span className="pill pill--light">A propos</span>
        <h2>Une bibliotheque numerique au service de la communaute UIYA</h2>
        <p>
          Notre mission est de rendre l information academique accessible, fluide et
          moderne. La bibliotheque UIYA accompagne les etudiants, enseignants et
          chercheurs avec des ressources fiables, des outils de recherche avances et
          un suivi personnalise des emprunts.
        </p>
        <div className="apropos__points">
          <div>
            <strong className="apropos__titre">
              {animerLettreParLettre('Accompagnement')}
            </strong>
            <span>
              {animerLettreParLettre(
                'Des bibliothecaires disponibles pour guider vos recherches.'
              )}
            </span>
          </div>
          <div>
            <strong className="apropos__titre">
              {animerLettreParLettre('Collections actualisees')}
            </strong>
            <span>
              {animerLettreParLettre('Des ouvrages recents et des references essentielles.')}
            </span>
          </div>
        </div>
      </div>
      <div className="apropos__illustration reveal reveal-late">
        <img src={illustrationLecture} alt="Illustration lecture" />
      </div>
    </section>
  )
}




