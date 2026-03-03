import '../../styles/components/accueil/Processus.css'
import { EnteteSection } from '../commun/EnteteSection'

const etapes = [
  {
    numero: '01',
    titre: 'Creez votre compte',
    texte: 'Inscription rapide pour acceder aux demandes demprunt.'
  },
  {
    numero: '02',
    titre: 'Trouvez votre livre',
    texte: 'Utilisez les filtres pour localiser rapidement l ouvrage ideal.'
  },
  {
    numero: '03',
    titre: 'Recevez votre code',
    texte: 'Un code unique valide votre emprunt a la bibliotheque.'
  }
]

export const Processus = () => {
  return (
    <section className="section process-section">
      <EnteteSection
        sourcil="Comment ca marche"
        titre="Un parcours simple, efficace et securise"
        description="Un experience guidee pour emprunter ou reserver sans effort."
        variante="signature"
        animer
      />
      <div className="process">
        {etapes.map((item) => (
          <article key={item.numero} className="process__step reveal">
            <span className="process__numero">{item.numero}</span>
            <h4>{item.titre}</h4>
            <p>{item.texte}</p>
          </article>
        ))}
      </div>
    </section>
  )
}




