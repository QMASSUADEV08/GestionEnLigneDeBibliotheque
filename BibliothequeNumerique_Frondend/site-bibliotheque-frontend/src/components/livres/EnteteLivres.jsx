import '../../styles/components/livres/EnteteLivres.css'
import { useEffect, useState } from 'react'

export const EnteteLivres = ({ statistiques }) => {
  const slidesTexte = [
    {
      sourcil: 'Catalogue',
      titre: 'Tous les ouvrages disponibles',
      description:
        'Filtrez par categorie, langue, disponibilite ou mots-cles pour trouver votre prochain livre.'
    },
    {
      sourcil: 'Catalogue',
      titre: 'Nouveautes et references academiques',
      description:
        'Decouvrez les dernieres acquisitions UIYA et les livres essentiels de votre domaine.'
    },
    {
      sourcil: 'Catalogue',
      titre: 'Recherche rapide, reservation simple',
      description:
        'Trouvez un titre en quelques secondes et suivez la disponibilite en temps reel.'
    }
  ]
  const [indexTexte, setIndexTexte] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIndexTexte((precedent) => (precedent + 1) % slidesTexte.length)
    }, 4200)

    return () => clearInterval(timer)
  }, [slidesTexte.length])

  const texteActif = slidesTexte[indexTexte]
  const modeAnimation = indexTexte % 3

  const renduLettres = (texte) =>
    texte.split('').map((lettre, index) => (
      <span
        key={`lettre-${index}`}
        className={`livres-hero__title-char livres-hero__title-char--mode-${modeAnimation}`}
        style={{ animationDelay: `${0.06 + index * 0.028}s` }}
      >
        {lettre === ' ' ? '\u00A0' : lettre}
      </span>
    ))

  const renduMots = (texte) =>
    texte.split(' ').map((mot, index) => (
      <span
        key={`mot-${index}`}
        className={`livres-hero__desc-word livres-hero__desc-word--mode-${modeAnimation}`}
        style={{ animationDelay: `${0.28 + index * 0.06}s` }}
      >
        {mot}&nbsp;
      </span>
    ))

  return (
    <section className="section livres-hero">
      <div key={indexTexte} className={`livres-hero__header-switch livres-hero__header-switch--mode-${modeAnimation}`}>
        <span className="livres-hero__eyebrow">{texteActif.sourcil}</span>
        <h2>{renduLettres(texteActif.titre)}</h2>
        <p>{renduMots(texteActif.description)}</p>
        {statistiques ? (
          <div className="livres-hero__stats">
            <article className="livres-hero__stat-card">
              <span>Ouvrages</span>
              <strong>{statistiques.total}</strong>
            </article>
            <article className="livres-hero__stat-card">
              <span>Disponibles</span>
              <strong>{statistiques.disponibles}</strong>
            </article>
            <article className="livres-hero__stat-card">
              <span>Categories</span>
              <strong>{statistiques.categories}</strong>
            </article>
            <article className="livres-hero__stat-card">
              <span>Note moyenne</span>
              <strong>{statistiques.noteMoyenne}/5</strong>
            </article>
          </div>
        ) : null}
      </div>
    </section>
  )
}




