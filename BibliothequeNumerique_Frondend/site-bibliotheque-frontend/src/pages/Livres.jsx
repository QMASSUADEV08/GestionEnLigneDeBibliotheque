import '../styles/pages/Livres.css'
import { useMemo, useState } from 'react'
import { utiliserCatalogue } from '../context/ContexteCatalogue'
import { EnteteLivres } from '../components/livres/EnteteLivres'
import { BarreFiltres } from '../components/livres/BarreFiltres'
import { GrilleLivres } from '../components/livres/GrilleLivres'
import { Lien } from '../routeur'

export const Livres = () => {
  const { livres: tousLesLivres, categories, chargement, erreur } = utiliserCatalogue()
  const [recherche, setRecherche] = useState('')
  const [categorie, setCategorie] = useState('')
  const [statut, setStatut] = useState('')
  const [tri, setTri] = useState('pertinence')
  const [pageCourante, setPageCourante] = useState(1)
  const livresParPage = 15

  const statistiques = useMemo(() => {
    const disponibles = tousLesLivres.filter((livre) => livre.statut === 'Disponible').length
    const limites = tousLesLivres.filter((livre) => livre.statut === 'Limite').length
    const nbCategories = new Set(tousLesLivres.map((livre) => livre.categorie)).size
    const noteMoyenne = tousLesLivres.length
      ? tousLesLivres.reduce((total, livre) => total + (livre.note || 0), 0) / tousLesLivres.length
      : 0

    return {
      total: tousLesLivres.length,
      disponibles,
      limites,
      categories: nbCategories,
      noteMoyenne: noteMoyenne.toFixed(1)
    }
  }, [tousLesLivres])

  const livresFiltres = useMemo(() => {
    const filtres = tousLesLivres.filter((livre) => {
      const rechercheMin = recherche.toLowerCase()
      const correspondRecherche =
        livre.titre.toLowerCase().includes(rechercheMin) ||
        livre.auteur.toLowerCase().includes(rechercheMin) ||
        (livre.motsCles || []).some((tag) => tag.toLowerCase().includes(rechercheMin))
      const correspondCategorie = categorie ? livre.categorie === categorie : true
      const correspondStatut = statut ? livre.statut === statut : true
      return correspondRecherche && correspondCategorie && correspondStatut
    })

    if (tri === 'annee-desc') {
      return [...filtres].sort((a, b) => b.annee - a.annee)
    }
    if (tri === 'annee-asc') {
      return [...filtres].sort((a, b) => a.annee - b.annee)
    }
    if (tri === 'note-desc') {
      return [...filtres].sort((a, b) => (b.note || 0) - (a.note || 0))
    }
    if (tri === 'titre-asc') {
      return [...filtres].sort((a, b) => a.titre.localeCompare(b.titre))
    }
    if (tri === 'disponibilite') {
      return [...filtres].sort((a, b) => {
        if (a.statut === b.statut) return 0
        return a.statut === 'Disponible' ? -1 : 1
      })
    }
    return filtres
  }, [tousLesLivres, recherche, categorie, statut, tri])

  const filtresActifs = Boolean(recherche || categorie || statut)
  const totalPages = Math.max(1, Math.ceil(livresFiltres.length / livresParPage))
  const pageAffichee = Math.min(pageCourante, totalPages)
  const debut = (pageAffichee - 1) * livresParPage
  const livresAffiches = livresFiltres.slice(debut, debut + livresParPage)

  const pagesVisibles = useMemo(() => {
    const rayon = 2
    const start = Math.max(1, pageAffichee - rayon)
    const end = Math.min(totalPages, pageAffichee + rayon)
    const pages = []
    for (let i = start; i <= end; i += 1) pages.push(i)
    return pages
  }, [pageAffichee, totalPages])

  const appliquerRecherche = (value) => {
    setRecherche(value)
    setPageCourante(1)
  }

  const appliquerCategorie = (value) => {
    setCategorie(value)
    setPageCourante(1)
  }

  const appliquerStatut = (value) => {
    setStatut(value)
    setPageCourante(1)
  }

  const appliquerTri = (value) => {
    setTri(value)
    setPageCourante(1)
  }

  return (
    <main className="livres-page">
      <EnteteLivres statistiques={statistiques} />

      <section className="section section--alt">
        <div className="livres-catalogue-top reveal">
          <div className="livres-catalogue-top__meta">
            {filtresActifs ? (
              <p>Filtres actifs: les resultats affiches correspondent a vos criteres actuels.</p>
            ) : (
              <p>Affichage complet du catalogue. Utilisez les filtres pour cibler un domaine precis.</p>
            )}
          </div>
          <div className="livres-catalogue-top__sort">
            <label htmlFor="livres-tri">Trier par</label>
            <select id="livres-tri" value={tri} onChange={(event) => appliquerTri(event.target.value)}>
              <option value="pertinence">Pertinence</option>
              <option value="annee-desc">Plus recent</option>
              <option value="annee-asc">Plus ancien</option>
              <option value="note-desc">Mieux notes</option>
              <option value="titre-asc">Titre A-Z</option>
              <option value="disponibilite">Disponibilite</option>
            </select>
          </div>
        </div>

        <BarreFiltres
          recherche={recherche}
          setRecherche={appliquerRecherche}
          categorie={categorie}
          setCategorie={appliquerCategorie}
          statut={statut}
          setStatut={appliquerStatut}
          nbResultats={livresFiltres.length}
          categories={categories}
        />
        {chargement ? <p className="dashboard__empty">Chargement du catalogue...</p> : null}
        {!chargement && erreur ? <p className="dashboard__empty">{erreur}</p> : null}
        <GrilleLivres livres={livresAffiches} />
        {livresFiltres.length > livresParPage ? (
          <nav className="livres-pagination" aria-label="Pagination des livres">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setPageCourante((p) => Math.max(1, p - 1))}
              disabled={pageAffichee === 1}
            >
              Precedent
            </button>
            <div className="livres-pagination__pages">
              {pagesVisibles.map((page) => (
                <button
                  key={page}
                  type="button"
                  className={`livres-pagination__page ${page === pageAffichee ? 'is-active' : ''}`}
                  onClick={() => setPageCourante(page)}
                >
                  {page}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setPageCourante((p) => Math.min(totalPages, p + 1))}
              disabled={pageAffichee === totalPages}
            >
              Suivant
            </button>
          </nav>
        ) : null}
      </section>

      <section className="section livres-help">
        <div className="livres-help__card reveal">
          <div>
            <span className="livres-help__eyebrow">Besoin d accompagnement ?</span>
            <h3>Un bibliothecaire peut vous orienter vers les meilleurs ouvrages.</h3>
            <p>
              Demandez une recommandation personnalisee selon votre filiere, votre sujet de memoire
              ou votre niveau.
            </p>
          </div>
          <div className="livres-help__actions">
            <Lien to="/connexion" className="btn btn--primary">
              Demander une orientation
            </Lien>
            <Lien to="/tableau-de-bord" className="btn btn--ghost">
              Consulter mes demandes
            </Lien>
          </div>
        </div>
      </section>
    </main>
  )
}
