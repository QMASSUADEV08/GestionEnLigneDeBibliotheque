import { Link } from "react-router-dom";
import "../styles/notFound.css";

export default function NotFound() {
  return (
    <div className="notfound">
      <div className="notfound-card">
        <div className="notfound-icon">
          <i className="bi bi-search" />
        </div>
        <h2>Page introuvable</h2>
        <p>La page demandée n'existe pas ou a été déplacée.</p>
        <Link to="/" className="notfound-btn">Retour au tableau de bord</Link>
      </div>
    </div>
  );
}
