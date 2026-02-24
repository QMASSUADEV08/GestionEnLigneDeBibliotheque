import { Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import BarreLaterale from "../components/BarreLaterale";
import { subscribeApiPending } from "../services/api";
import "../styles/layout.css";

export default function AdminLayout({ children }) {
  const [barreReduite, setBarreReduite] = useState(false);
  const [apiPending, setApiPending] = useState(0);

  useEffect(() => {
    // Ecoute centralisee: toute requete API active affiche le loader global.
    return subscribeApiPending((count) => setApiPending(count));
  }, []);

  return (
    <>
      {apiPending > 0 ? (
        <div className="global-loading-overlay" role="status" aria-live="polite">
          <div className="global-loading-card">
            <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            <span>Traitement en cours...</span>
          </div>
        </div>
      ) : null}
      <BarreLaterale
        reduite={barreReduite}
        onToggle={() => setBarreReduite((valeur) => !valeur)}
      />
      <div className={`main-content ${barreReduite ? "collapsed" : ""}`}>
        {children ?? <Outlet />}
      </div>
    </>
  );
}
