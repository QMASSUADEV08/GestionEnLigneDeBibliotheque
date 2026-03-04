import '../../styles/components/accueil/Banniere.css'
import { Lien } from '../../routeur'
import { useEffect, useState } from 'react'
import { utiliserAuth } from '../../context/ContexteAuth'
import heroBg from '../../assets/hero-bg.jpg'
import booksShelfBg from '../../assets/hero-books-shelf.jpg'
import booksStackBg from '../../assets/hero-books-stack.jpg'

export const Banniere = () => {
  const { utilisateur } = utiliserAuth()
  const slides = [
    {
      image: heroBg,
      titreAvant: 'Explorez un univers de savoirs avec une experience ',
      titreAccent: 'premium.',
      description:
        'Accedez a des milliers de ressources, reservez vos ouvrages et gerez vos emprunts en toute fluidite.',
      style: 'classic',
      stats: [
        { valeur: '12 800+', label: 'Livres references' },
        { valeur: '98%', label: 'Taux de satisfaction' },
        { valeur: '24/7', label: 'Acces numerique' }
      ]
    },
    {
      image: booksShelfBg,
      titreAvant: 'Decouvrez des collections actualisees pour une ',
      titreAccent: 'lecture active.',
      description:
        'Parcourez des ouvrages recents, des references academiques et des suggestions adaptees a votre filiere.',
      style: 'shelf',
      stats: [
        { valeur: '45+', label: 'Domaines academiques' },
        { valeur: '1 clic', label: 'Reservation rapide' },
        { valeur: '100%', label: 'Suivi transparent' }
      ]
    },
    {
      image: booksStackBg,
      titreAvant: 'Organisez vos emprunts et avancez avec plus de ',
      titreAccent: 'clarte.',
      description:
        'Suivez vos lectures, anticipez vos retours et accedez a un tableau de bord personnalise en continu.',
      style: 'stack',
      stats: [
        { valeur: '2 min', label: 'Creation de compte' },
        { valeur: '300+', label: 'Nouveautes annuelles' },
        { valeur: 'UIYA', label: 'Support dedie' }
      ]
    }
  ]
  const [indexSlide, setIndexSlide] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIndexSlide((precedent) => (precedent + 1) % slides.length)
    }, 4800)
    return () => clearInterval(timer)
  }, [slides.length])

  const slideActive = slides[indexSlide]
  const { titreAvant, titreAccent, description } = slideActive

  return (
    <section className={`hero hero--${slides[indexSlide].style}`}>
      <div className="hero__background" aria-hidden="true">
        {slides.map((slide, index) => (
          <div
            key={slide.titreAvant}
            className={`hero__bg-slide hero__bg-slide--${slide.style} ${index === indexSlide ? 'is-active' : ''}`}
            style={{ backgroundImage: `url(${slide.image})` }}
          />
        ))}
      </div>
      <div className="hero__content reveal">
        <div
          key={`hero-text-${indexSlide}`}
          className={`hero__text-switch hero__text-switch--${slideActive.style}`}
        >
          <span className="pill hero__animate hero__animate--1">Bibliotheque UIYA</span>
          <h1 className="hero__title hero__animate hero__animate--2" aria-label={`${titreAvant}${titreAccent}`}>
            {titreAvant.split('').map((lettre, index) => (
              <span
                key={`avant-${index}`}
                className="hero__char hero__accent--noir"
                style={{ animationDelay: `${0.16 + index * 0.03}s` }}
              >
                {lettre === ' ' ? '\u00A0' : lettre}
              </span>
            ))}
            {titreAccent.split('').map((lettre, index) => (
              <span
                key={`accent-${index}`}
                className="hero__char hero__accent"
                style={{ animationDelay: `${0.16 + (titreAvant.length + index) * 0.03}s` }}
              >
                {lettre === ' ' ? '\u00A0' : lettre}
              </span>
            ))}
          </h1>
          <p className="hero__lead hero__animate hero__animate--3" aria-label={description}>
            {description.split(' ').map((mot, index) => (
              <span
                key={`mot-${index}`}
                className="hero__word"
                style={{ animationDelay: `${0.44 + index * 0.06}s` }}
              >
                {mot}&nbsp;
              </span>
            ))}
          </p>
        </div>
        <div className="hero__actions hero__animate hero__animate--4">
          <Lien to="/livres" className="btn btn--primary">
            Explorer le catalogue
          </Lien>
          {!utilisateur && (
            <Lien to="/inscription" className="btn btn--ghost">
              Creer un compte
            </Lien>
          )}
        </div>
        <div className="hero__stats hero__animate hero__animate--5">
          <div>
            <span className="hero__stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path
                  d="M5 4.5C5 3.12 6.12 2 7.5 2H20v18h-9.5C8.12 20 7 21.12 7 22.5V23H5v-1.5C5 20.12 6.12 19 7.5 19H18V4H7.5C6.67 4 6 4.67 6 5.5V17H5V4.5Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <strong>{slideActive.stats[0].valeur}</strong>
            <span>{slideActive.stats[0].label}</span>
          </div>
          <div>
            <span className="hero__stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path
                  d="m12 3 2.47 5.01 5.53.8-4 3.9.95 5.52L12 15.9 7.05 18.23 8 12.71 4 8.81l5.53-.8L12 3Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <strong>{slideActive.stats[1].valeur}</strong>
            <span>{slideActive.stats[1].label}</span>
          </div>
          <div>
            <span className="hero__stat-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path
                  d="M9 2h6v2H9V2Zm3 4a8 8 0 1 1-8 8 8 8 0 0 1 8-8Zm0 2a6 6 0 1 0 6 6 6 6 0 0 0-6-6Zm.5 2h-1.5v4.25l3.5 2.1.75-1.23-2.75-1.62V10Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <strong>{slideActive.stats[2].valeur}</strong>
            <span>{slideActive.stats[2].label}</span>
          </div>
        </div>
      </div>
      <div className="hero__dots hero__dots--floating" aria-label="Selection image">
        {slides.map((slide, index) => (
          <button
            key={slide.titreAvant}
            type="button"
            className={`hero__dot ${index === indexSlide ? 'is-active' : ''}`}
            aria-label={`Image ${index + 1}`}
            onClick={() => setIndexSlide(index)}
          />
        ))}
      </div>
    </section>
  )
}




