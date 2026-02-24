/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("bn_api_token") || "");
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem("bn_refresh_token") || "");
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("bn_user");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [isAuth, setIsAuth] = useState(() => Boolean(localStorage.getItem("bn_api_token")));
  const [ready, setReady] = useState(() => !localStorage.getItem("bn_api_token"));

  useEffect(() => {
    if (!token) return;
    api
      .me()
      .then((res) => {
        setIsAuth(true);
        if (res?.user) {
          setUser(res.user);
          localStorage.setItem("bn_user", JSON.stringify(res.user));
        }
      })
      .catch(() => {
        localStorage.removeItem("bn_admin_auth");
        localStorage.removeItem("bn_api_token");
        localStorage.removeItem("bn_refresh_token");
        localStorage.removeItem("bn_user");
        setIsAuth(false);
        setToken("");
        setRefreshToken("");
        setUser(null);
      })
      .finally(() => {
        setReady(true);
      });
  }, [token]);

  function login(newToken, newRefreshToken, newUser) {
    localStorage.setItem("bn_admin_auth", "1");
    if (newToken) {
      localStorage.setItem("bn_api_token", newToken);
      setToken(newToken);
    }
    if (newRefreshToken) {
      localStorage.setItem("bn_refresh_token", newRefreshToken);
      setRefreshToken(newRefreshToken);
    }
    if (newUser) {
      localStorage.setItem("bn_user", JSON.stringify(newUser));
      setUser(newUser);
    }
    setIsAuth(true);
  }

  function logout() {
    api.logout().catch(() => null);
    localStorage.removeItem("bn_admin_auth");
    localStorage.removeItem("bn_api_token");
    localStorage.removeItem("bn_refresh_token");
    localStorage.removeItem("bn_user");
    setIsAuth(false);
    setToken("");
    setRefreshToken("");
    setUser(null);
  }

  const value = useMemo(
    () => ({ isAuth, token, refreshToken, user, ready, login, logout, setUser }),
    [isAuth, token, refreshToken, user, ready]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
}
