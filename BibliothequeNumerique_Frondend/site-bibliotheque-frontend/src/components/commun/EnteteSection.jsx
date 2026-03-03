import '../../styles/components/commun/EnteteSection.css'

export const EnteteSection = ({
  sourcil,
  titre,
  description,
  align = 'left',
  variante,
  animer = false
}) => {
  const classes = [
    'section-header',
    `section-header--${align}`,
    variante ? `section-header--${variante}` : '',
    animer ? 'reveal' : ''
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      {sourcil && <span className="section-header__eyebrow">{sourcil}</span>}
      <h2>{titre}</h2>
      {description && <p>{description}</p>}
    </div>
  )
}




