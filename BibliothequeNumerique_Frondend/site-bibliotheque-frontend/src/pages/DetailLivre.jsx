import '../styles/pages/DetailLivre.css'
import '../styles/components/commun/Cartes.css'
import { useMemo, useState } from 'react'
import { utiliserCatalogue } from '../context/ContexteCatalogue'
import { Lien } from '../routeur'
import { utiliserAuth } from '../context/ContexteAuth'
import { EnteteSection } from '../components/commun/EnteteSection'

export const DetailLivre = ({ id }) => {
  const { utilisateur, demandes, creerDemande } = utiliserAuth()
  const { livres, chargement } = utiliserCatalogue()
  const [confirmation, setConfirmation] = useState('')

  const livre = useMemo(
    () => livres.find((item) => String(item.id) === String(id)),
    [id, livres]
  )

  if (chargement) {
    return (
      <main className="section">
        <h2>Chargement du livre...</h2>
      </main>
    )
  }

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
  const demandeEmpruntEnCours = (demandes || []).some((item) => {
    if (item?.type !== 'Emprunt') return false
    const statut = String(item?.statutBackend || '').toLowerCase()
    if (!['en_attente', 'en_attente_livraison', 'en_livraison', 'actif', 'retard', 'prolonge', 'demande_prolongation'].includes(statut)) {
      return false
    }
    if (Number.isFinite(Number(item?.livreId)) && Number.isFinite(Number(livre?.id))) {
      return Number(item.livreId) === Number(livre.id)
    }
    return String(item?.titre || '').trim().toLowerCase() === String(livre?.titre || '').trim().toLowerCase()
  })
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
    creerDemande({ book: livre, type })
      .then((demande) => {
        setConfirmation(`Votre demande est enregistree. Code: ${demande?.code || 'N/A'}`)
      })
      .catch((error) => {
        setConfirmation(error?.message || 'Impossible de creer la demande.')
      })
  }

  const gererEmprunt = () => {
    if (!utilisateur) {
      setConfirmation('Veuillez vous connecter pour emprunter ce livre.')
      return
    }
    if (demandeEmpruntEnCours) {
      setConfirmation('Une demande est deja en cours de traitement pour ce livre.')
      return
    }
    const ok = window.confirm(`Confirmer votre demande d'emprunt pour "${livre.titre}" ?`)
    if (!ok) return
    gererDemande('Emprunt')
  }

  const imageLivre =
    typeof livre.couvertureImage === 'string' && livre.couvertureImage.trim()
      ? livre.couvertureImage
      : ''
  const fallbackCover = livre?.couverture && typeof livre.couverture === 'object' ? livre.couverture : null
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
          {imageLivre ? (
            <img src={imageLivre} alt={`Couverture du livre ${livre.titre}`} className="book-detail__cover-image" />
          ) : (
            <div
              className="book-detail__cover-image book-detail__cover-image--fallback"
              style={{
                background: `linear-gradient(145deg, ${fallbackCover?.de || '#1f2a44'}, ${fallbackCover?.vers || '#8b1f2f'})`
              }}
              aria-label={`Couverture du livre ${livre.titre}`}
            />
          )}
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
              {typeof item.couvertureImage === 'string' && item.couvertureImage.trim() ? (
                <img
                  src={item.couvertureImage}
                  alt={`Couverture du livre ${item.titre}`}
                />
              ) : (
                <div
                  className="related-card__cover-fallback"
                  style={{
                    background: `linear-gradient(145deg, ${item?.couverture?.de || '#1f2a44'}, ${item?.couverture?.vers || '#8b1f2f'})`
                  }}
                  aria-label={`Couverture du livre ${item.titre}`}
                />
              )}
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
