import '../../styles/components/accueil/Statistiques.css'
import { useEffect, useRef, useState } from 'react'
import { EnteteSection } from '../commun/EnteteSection'

const statistiques = [
  {
    id: 'ouvrages',
    libelle: 'Ouvrages disponibles',
    valeur: 380,
    format: (valeur) => `${valeur}+`,
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 4.5C5 3.12 6.12 2 7.5 2H20v18h-9.5C8.12 20 7 21.12 7 22.5V23H5v-1.5C5 20.12 6.12 19 7.5 19H18V4H7.5C6.67 4 6 4.67 6 5.5V17H5V4.5Z"
          fill="currentColor"
        />
      </svg>
    )
  },
  {
    id: 'domaines',
    libelle: 'Domaines academiques',
    valeur: 45,
    format: (valeur) => `${valeur}`,
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M4 5h7v6H4V5Zm9 0h7v4h-7V5ZM4 13h7v6H4v-6Zm9 4h7v2h-7v-2Z"
          fill="currentColor"
        />
      </svg>
    )
  },
  {
    id: 'reservations',
    libelle: 'Reservations traitees',
    valeur: 1200,
    format: (valeur) => `${valeur.toLocaleString('fr-FR')}+`,
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M7 2h10a2 2 0 0 1 2 2v16l-4-2-4 2-4-2-4 2V4a2 2 0 0 1 2-2Zm2 4v2h6V6H9Z"
          fill="currentColor"
        />
      </svg>
    )
  },
  {
    id: 'note',
    libelle: 'Evaluation moyenne',
    valeur: 4.9,
    format: (valeur) => `${valeur.toFixed(1).replace('.', ',')}/5`,
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="m12 3 2.47 5.01 5.53.8-4 3.9.95 5.52L12 15.9 7.05 18.23 8 12.71 4 8.81l5.53-.8L12 3Z"
          fill="currentColor"
        />
      </svg>
    )
  }
]

const utiliserCompteur = (valeurFinale, actif, duree = 1400) => {
  const [valeur, setValeur] = useState(0)

  useEffect(() => {
    if (!actif) return
    let debut = null
    let animationId = null

    const animer = (timestamp) => {
      if (!debut) debut = timestamp
      const progression = Math.min((timestamp - debut) / duree, 1)
      const courant = valeurFinale * progression
      setValeur(courant)
      if (progression < 1) {
        animationId = requestAnimationFrame(animer)
      }
    }

    animationId = requestAnimationFrame(animer)
    return () => cancelAnimationFrame(animationId)
  }, [valeurFinale, duree, actif])

  return valeur
}

const StatItem = ({ item }) => {
  const ref = useRef(null)
  const [actif, setActif] = useState(false)
  const valeur = utiliserCompteur(item.valeur, actif)

  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActif(true)
            observer.disconnect()
          }
        })
      },
      { threshold: 0.4 }
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="stats__item reveal">
      <div className="stats__header">
        <span className="stats__icon">{item.icone}</span>
        <strong>{item.format(valeur)}</strong>
      </div>
      <span className="stats__label">{item.libelle}</span>
    </div>
  )
}

export const Statistiques = () => {
  return (
    <section className="section stats-section">
      <EnteteSection
        sourcil="Impact UIYA"
        titre="Des chiffres qui traduisent notre excellence"
        description="Une bibliotheque connectee a la recherche et aux etudiants."
        variante="signature"
        animer
      />
      <div className="stats">
        {statistiques.map((item) => (
          <StatItem key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}




