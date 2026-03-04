import '../../styles/components/livres/CarteLivre.css'
import { useState } from 'react'
import { Lien } from '../../routeur'

export const CarteLivre = ({ livre }) => {
  const [imageError, setImageError] = useState(false)
  const imageUrl =
    !imageError && typeof livre.couvertureImage === 'string' && livre.couvertureImage.trim()
      ? livre.couvertureImage
      : ''
  const fallbackCover = livre?.couverture && typeof livre.couverture === 'object' ? livre.couverture : null
  const categorieClass = `book-simple__category--${(livre.categorie || '')
    .toLowerCase()
    .replace(/&/g, 'et')
    .replace(/\s+/g, '-')}`

  return (
    <Lien to={`/livres/${livre.id}`} className="book-simple reveal">
      <div className="book-simple__cover-wrap">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`Couverture du livre ${livre.titre}`}
            className="book-simple__cover"
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <div
            className="book-simple__cover book-simple__cover--fallback"
            style={{
              background: `linear-gradient(145deg, ${fallbackCover?.de || '#1f2a44'}, ${fallbackCover?.vers || '#8b1f2f'})`
            }}
            aria-label={`Couverture du livre ${livre.titre}`}
          />
        )}
      </div>
      <div className="book-simple__body">
        <h4>{livre.titre}</h4>
        <p>{livre.auteur}</p>
        <span className={`book-simple__category ${categorieClass}`}>{livre.categorie}</span>
      </div>
    </Lien>
  )
}




