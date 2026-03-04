import { HashRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import AdminLayout from "./layout/AdminLayout";

import TableauDeBord from "./pages/TableauDeBord";
import Livres from "./pages/Livres";
import LivreDetails from "./pages/LivreDetails";
import Utilisateurs from "./pages/Utilisateurs";
import UtilisateurDetails from "./pages/UtilisateurDetails";
import InventaireDashboard from "./pages/InventaireDashboard";
import InventaireNouveau from "./pages/InventaireNouveau";
import Categories from "./pages/Categories";
import Reservations from "./pages/Reservations";
import ReservationsGestion from "./pages/ReservationsGestion";
import Emprunts from "./pages/Emprunts";
import EmpruntsGestion from "./pages/EmpruntsGestion";
import Parametres from "./pages/Parametres";
import Connexion from "./pages/Connexion";
import NotFound from "./pages/NotFound";
import { useAuth } from "./context/AuthContext";
import { useDataStore } from "./context/DataContext";

function RequireAuth({ children }) {
  const location = useLocation();
  const { isAuth, ready } = useAuth();
  const { demoMode } = useDataStore();
  if (!ready) return <div style={{ padding: "2rem" }}>Chargement...</div>;
  if (demoMode) return children;
  if (!isAuth) {
    return <Navigate to="/connexion" state={{ from: location }} replace />;
  }
  return children;
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/connexion" element={<Connexion />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          }
        >
          <Route index element={<TableauDeBord />} />
          <Route path="livres" element={<Livres />} />
          <Route path="livres/:id" element={<LivreDetails />} />
          <Route path="utilisateurs" element={<Utilisateurs />} />
          <Route path="utilisateurs/:id" element={<UtilisateurDetails />} />
          <Route path="inventaire" element={<InventaireDashboard />} />
          <Route path="inventaire/nouveau" element={<InventaireNouveau />} />
          <Route path="categories" element={<Categories />} />
          <Route path="reservations" element={<Reservations />} />
          <Route path="reservations/gestion" element={<ReservationsGestion />} />
          <Route path="emprunts" element={<Emprunts />} />
          <Route path="emprunts/gestion" element={<EmpruntsGestion />} />
          <Route path="parametres" element={<Parametres />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
