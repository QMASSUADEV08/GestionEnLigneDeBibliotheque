import { useMemo, useState } from "react";
import "../../styles/components/accueil/LivresVedettes.css";
import { livres } from "../../data/livres";
import { Lien } from "../../routeur";
import { EnteteSection } from "../commun/EnteteSection";

export const LivresVedettes = () => {
  const vedettes = useMemo(() => livres.slice(0, 5), []);
  const [actif, setActif] = useState(vedettes[0]?.id ?? null);

  const selection = vedettes.find((livre) => livre.id === actif) ?? vedettes[0];

  return (
    <section
      className="section section-top5"
      style={{
        "--section-de": selection.couverture.de,
        "--section-vers": selection.couverture.vers,
      }}
    >
      <EnteteSection
        sourcil="Tendances lecture UIYA"
        titre="Nos ouvrages les plus demandés"
        description="Les 5 titres les plus empruntes en ce moment."
        variante="signature"
        animer
      />

      <div className="vedettes-top5">
        <div className="vedettes-top5__preview reveal">
          <div
            className="vedettes-top5__cover"
            style={{
              background: `linear-gradient(140deg, ${selection.couverture.de}, ${selection.couverture.vers})`,
            }}
          >
            <span>{selection.categorie}</span>
          </div>
          <div className="vedettes-top5__info">
            <h3>{selection.titre}</h3>
            <p className="vedettes-top5__auteur">{selection.auteur}</p>
            <p className="vedettes-top5__desc">{selection.description}</p>
            <div className="vedettes-top5__actions">
              <Lien to={`/livres/${selection.id}`} className="btn btn--primary">
                Voir la fiche du livre
              </Lien>
              <button type="button" className="btn btn--ghost">
                Emprunter
              </button>
            </div>
          </div>
        </div>

        <div className="vedettes-top5__list reveal">
          {vedettes.map((livre, index) => (
            <button
              key={livre.id}
              className={`top5-item ${livre.id === selection?.id ? "is-active" : ""}`}
              onClick={() => setActif(livre.id)}
              type="button"
              style={{
                "--delai": `${index * 0.08}s`,
                "--couleur-de": livre.couverture.de,
                "--couleur-vers": livre.couverture.vers,
              }}
            >
              <span className="top5-item__index">{String(index + 1).padStart(2, "0")}</span>
              <div className="top5-item__text">
                <h4>{livre.titre}</h4>
                <p>{livre.auteur}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
