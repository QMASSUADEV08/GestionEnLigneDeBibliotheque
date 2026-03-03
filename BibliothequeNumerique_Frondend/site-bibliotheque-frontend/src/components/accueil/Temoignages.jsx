import '../../styles/components/accueil/Temoignages.css'
import { EnteteSection } from '../commun/EnteteSection'

const temoignages = [
  {
    nom: 'Fatou K.',
    role: 'Etudiante en management',
    texte: 'Le catalogue est clair et le processus demprunt est ultra rapide.'
  },
  {
    nom: 'Serge A.',
    role: 'Chercheur',
    texte: 'Une experience premium. Les ouvrages sont faciles a reserver.'
  },
  {
    nom: 'Joelle M.',
    role: 'Responsable bibliotheque',
    texte: 'Le code unique simplifie la verification des emprunts.'
  }
]

export const Temoignages = () => {
  return (
    <section className="section temoignages-section">
      <EnteteSection
        sourcil="Temoignages"
        titre="Ils utilisent deja la bibliotheque UIYA"
        description="Une experience appreciee par les etudiants et le personnel."
        variante="signature"
        animer
      />
      <div className="grid grid--three temoignages-grid">
        {temoignages.map((item, index) => (
          <article key={item.nom} className="testimonial reveal">
            <span className="testimonial__quote" aria-hidden="true">
              "
            </span>
            <p>{item.texte}</p>
            <div>
              <span className="testimonial__index">{`0${index + 1}`}</span>
              <strong>{item.nom}</strong>
              <span>{item.role}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}




