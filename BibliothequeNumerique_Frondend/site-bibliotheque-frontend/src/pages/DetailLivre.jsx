import '../styles/pages/DetailLivre.css'
import '../styles/components/commun/Cartes.css'
import { useMemo, useState } from 'react'
import { livres } from '../data/livres'
import { Lien } from '../routeur'
import { utiliserAuth } from '../context/ContexteAuth'
import { EnteteSection } from '../components/commun/EnteteSection'

export const DetailLivre = ({ id }) => {
  const { utilisateur, creerDemande } = utiliserAuth()
  const [confirmation, setConfirmation] = useState('')

  const livre = useMemo(() => livres.find((item) => item.id === id), [id])

  if (!livre) {
    return (
      <main className="section">
        <h2>Livre introuvable.</h2>
        <Lien to="/livres" className="btn btn--primary">
          Retour au catalogue
        </Lien>
      </main>
    )
  }

  const recommandes = livres.filter(
    (item) => item.categorie === livre.categorie && item.id !== livre.id
  )
  const avisLecteurs = [
    {
      id: `${livre.id}-avis-1`,
      nom: 'Awa K.',
      filiere: 'Licence',
      note: 5,
      date: '12 fev. 2026',
      commentaire:
        `Tres utile pour comprendre les bases en ${livre.categorie.toLowerCase()}. Les exemples sont clairs et faciles a reutiliser.`
    },
    {
      id: `${livre.id}-avis-2`,
      nom: 'Moussa T.',
      filiere: 'Master',
      note: 4,
      date: '03 janv. 2026',
      commentaire:
        'Bon ouvrage pour preparer les exposés et structurer les references dans un travail de recherche.'
    },
    {
      id: `${livre.id}-avis-3`,
      nom: 'Nadine B.',
      filiere: 'Doctorat',
      note: 4,
      date: '21 dec. 2025',
      commentaire:
        'Je recommande ce livre pour la synthese des notions. Il complete bien les cours magistraux.'
    }
  ]

  const gererDemande = (type) => {
    const demande = creerDemande({ book: livre, type })
    setConfirmation(`Votre demande est enregistree. Code: ${demande.code}`)
  }

  const gererEmprunt = () => {
    if (!utilisateur) {
      setConfirmation('Veuillez vous connecter pour emprunter ce livre.')
      return
    }
    gererDemande('Emprunt')
  }

  const imageLivre = livre.couvertureImage || `https://picsum.photos/seed/${livre.id}/460/690`
  const exemplairesDisponibles =
    typeof livre.exemplairesDisponibles === 'number'
      ? livre.exemplairesDisponibles
      : livre.statut === 'Disponible'
        ? 3
        : 0
  const dureeEmpruntJours =
    typeof livre.dureeEmpruntJours === 'number' && livre.dureeEmpruntJours > 0
      ? livre.dureeEmpruntJours
      : 14
  const classeCategorie = `book-detail__category--${(livre.categorie || '')
    .toLowerCase()
    .replace(/&/g, 'et')
    .replace(/\s+/g, '-')}`

  return (
    <main>
      <section className="section book-detail">
        <div className="book-detail__cover reveal">
          <Lien to="/livres" className="book-detail__back">
            Retour
          </Lien>
          <img src={imageLivre} alt={`Couverture du livre ${livre.titre}`} className="book-detail__cover-image" />
        </div>
        <div className="book-detail__info reveal">
          <div className="book-detail__badges">
            <span className="pill">{livre.statut}</span>
            <span className={`book-detail__category ${classeCategorie}`}>{livre.categorie}</span>
          </div>
          <h1>{livre.titre}</h1>
          <p className="book-detail__author">{livre.auteur}</p>
          <p>{livre.description}</p>
          <div className="book-detail__meta">
            <div>
              <span>Exemplaires disponibles</span>
              <strong>{exemplairesDisponibles}</strong>
            </div>
            <div>
              <span>Duree d emprunt</span>
              <strong>{dureeEmpruntJours} jours</strong>
            </div>
            <div>
              <span>Pages</span>
              <strong>{livre.pages}</strong>
            </div>
            <div>
              <span>Langue</span>
              <strong>{livre.langue}</strong>
            </div>
            <div>
              <span>Publication</span>
              <strong>{livre.annee}</strong>
            </div>
            <div>
              <span>ISBN</span>
              <strong>{livre.isbn}</strong>
            </div>
          </div>

          {utilisateur ? (
            <div className="book-detail__actions">
              <button type="button" className="btn btn--primary" onClick={gererEmprunt}>
                Demander un emprunt
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => gererDemande('Reservation')}>
                Reserver ce livre
              </button>
            </div>
          ) : (
            <div className="book-detail__actions">
              <button type="button" className="btn btn--primary" onClick={gererEmprunt}>
                Emprunter
              </button>
            </div>
          )}

          {confirmation && <p className="confirmation">{confirmation}</p>}
        </div>
      </section>

      <section className="section section--alt">
        <EnteteSection
          sourcil="avis lecteurs"
          titre="Avis des lecteurs"
          description="Retours d etudiants ayant deja consulte cet ouvrage."
          variante="signature"
          animer
        />
        <div className="book-reviews">
          {avisLecteurs.map((avis) => (
            <article key={avis.id} className="book-review-card reveal">
              <div className="book-review-card__head">
                <div className="book-review-card__identity">
                  <span className="book-review-card__avatar">{avis.nom.charAt(0)}</span>
                  <div>
                    <h4>{avis.nom}</h4>
                    <span>{avis.filiere}</span>
                  </div>
                </div>
                <div className="book-review-card__meta">
                  <strong>{'★'.repeat(avis.note)}{'☆'.repeat(5 - avis.note)}</strong>
                  <span>{avis.date}</span>
                </div>
              </div>
              <p className="book-review-card__text">{avis.commentaire}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <EnteteSection
          sourcil="Autres recommandations"
          titre="Dans la meme categorie"
          description="Continuez votre exploration avec ces ouvrages."
          variante="signature"
          animer
        />
        <div className="grid grid--three">
          {recommandes.slice(0, 3).map((item) => (
            <Lien key={item.id} to={`/livres/${item.id}`} className="related-card reveal">
              <img
                src={item.couvertureImage || `https://picsum.photos/seed/${item.id}/180/260`}
                alt={`Couverture du livre ${item.titre}`}
              />
              <div>
                <h4>{item.titre}</h4>
                <span>{item.auteur}</span>
              </div>
            </Lien>
          ))}
        </div>
      </section>
    </main>
  )
}




