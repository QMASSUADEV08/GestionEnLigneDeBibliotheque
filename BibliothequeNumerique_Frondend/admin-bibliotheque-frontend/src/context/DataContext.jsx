/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useDataSource } from "../services/useDataSource";
import {
  mockLivres,
  mockUtilisateurs,
  mockEmprunts,
  mockReservations,
  mockInventaireNouveau,
  mockInventaires,
  mockParametres,
  mockNotifications
} from "../services/mockData";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";

const DataContext = createContext(null);
const DEMO_KEY = "bn_demo_mode";
const DEMO_USER_SET_KEY = "bn_demo_mode_user_set";
const EMPTY_SETTINGS = {
  systeme: {},
  notifications: {},
  mail: {},
  apparence: {}
};

export function DataProvider({ children }) {
  const [demoMode, setDemoModeState] = useState(() => {
    if (typeof window === "undefined") return false;
    const userSet = window.localStorage.getItem(DEMO_USER_SET_KEY) === "true";
    if (!userSet) return false;
    const saved = window.localStorage.getItem(DEMO_KEY);
    if (saved === null) return false;
    return saved === "true";
  });

  const livres = useDataSource("livres", demoMode ? (mockLivres.livres ?? []) : []);
  const utilisateurs = useDataSource("utilisateurs", demoMode ? (mockUtilisateurs.utilisateurs ?? []) : []);
  const emprunts = useDataSource("emprunts", demoMode ? (mockEmprunts.listeEmprunts ?? []) : []);
  const reservations = useDataSource("reservations", demoMode ? (mockReservations.listeReservations ?? []) : []);
  const notifications = useDataSource("notifications", demoMode ? (mockNotifications.notifications ?? []) : []);
  const categories = useDataSource("categories", demoMode ? (mockInventaireNouveau.categories ?? []) : []);
  const inventaires = useDataSource("inventaires", demoMode ? (mockInventaires.listeInventaires ?? []) : []);
  const settings = useDataSource(
    "settings",
    demoMode
      ? {
        systeme: mockParametres.systeme,
        notifications: mockParametres.notifications,
        mail: mockParametres.mail || {},
        apparence: mockParametres.apparence
      }
      : EMPTY_SETTINGS
  );
  const { token } = useAuth();

  function clearAllStores() {
    // Utilise uniquement quand on perd la session (token absent).
    livres.setData([]);
    utilisateurs.setData([]);
    emprunts.setData([]);
    reservations.setData([]);
    notifications.setData([]);
    categories.setData([]);
    inventaires.setData([]);
    settings.setData(EMPTY_SETTINGS);
  }

  async function withRetry(fetcher, setter, retries = 1) {
    // Petit retry pour eviter les ecrans vides sur un echec reseau ponctuel.
    for (let i = 0; i <= retries; i += 1) {
      try {
        const data = await fetcher();
        setter(data);
        return;
      } catch {
        if (i === retries) return;
      }
    }
  }

  const loadAllFromApi = useCallback(async () => {
    // Chargement parallele de toutes les sources de donnees de l'admin.
    await Promise.all([
      withRetry(() => api.getLivres(), livres.setData, 1),
      withRetry(() => api.getUtilisateurs(), utilisateurs.setData, 1),
      withRetry(() => api.getEmprunts(), emprunts.setData, 1),
      withRetry(() => api.getReservations(), reservations.setData, 1),
      withRetry(() => api.getNotifications({ limit: 200 }), notifications.setData, 1),
      withRetry(() => api.getCategories(), categories.setData, 1),
      withRetry(() => api.getInventaires(), inventaires.setData, 1),
      withRetry(() => api.getSettings(), settings.setData, 1)
    ]);
  }, [livres.setData, utilisateurs.setData, emprunts.setData, reservations.setData, notifications.setData, categories.setData, inventaires.setData, settings.setData]);

  useEffect(() => {
    if (!token || demoMode) return;
    loadAllFromApi();
  }, [token, demoMode, loadAllFromApi]);

  useEffect(() => {
    if (!token || demoMode) return undefined;

    const sync = () => {
      loadAllFromApi();
    };
    const onFocus = () => sync();
    const onVisibility = () => {
      if (typeof document !== "undefined" && !document.hidden) sync();
    };

    const intervalId = setInterval(sync, 15000);
    if (typeof window !== "undefined") window.addEventListener("focus", onFocus);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(intervalId);
      if (typeof window !== "undefined") window.removeEventListener("focus", onFocus);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [token, demoMode, loadAllFromApi]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (demoMode) {
      livres.setData(mockLivres.livres ?? []);
      utilisateurs.setData(mockUtilisateurs.utilisateurs ?? []);
      emprunts.setData(mockEmprunts.listeEmprunts ?? []);
      reservations.setData(mockReservations.listeReservations ?? []);
      notifications.setData(mockNotifications.notifications ?? []);
      categories.setData(mockInventaireNouveau.categories ?? []);
      inventaires.setData(mockInventaires.listeInventaires ?? []);
      settings.setData({
        systeme: mockParametres.systeme,
        notifications: mockParametres.notifications,
        mail: mockParametres.mail || {},
        apparence: mockParametres.apparence
      });
      return;
    }
    if (!token) {
      clearAllStores();
      return;
    }
    // On conserve les donnees courantes pendant le refresh pour eviter le "0 partout".
    loadAllFromApi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode, token, loadAllFromApi]);

  function setDemoMode(next) {
    setDemoModeState((prev) => {
      const resolved = typeof next === "function" ? next(prev) : next;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(DEMO_USER_SET_KEY, "true");
        window.localStorage.setItem(DEMO_KEY, resolved ? "true" : "false");
      }
      return resolved;
    });
  }

  const value = useMemo(() => ({
    livres,
    utilisateurs,
    emprunts,
    reservations,
    notifications,
    categories,
    inventaires,
    settings,
    demoMode,
    setDemoMode,
    refreshAll: () => {
      if (demoMode) return;
      loadAllFromApi();
    }
  }), [livres, utilisateurs, emprunts, reservations, notifications, categories, inventaires, settings, demoMode, loadAllFromApi]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useDataStore() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useDataStore doit être utilisé dans DataProvider");
  return ctx;
}
