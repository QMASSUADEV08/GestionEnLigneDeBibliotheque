// Modifier cette ligne si vous ne souhaitez pas utiliser de fichier .env.
const API_BASE =
  window?.__BN_API_BASE__ ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost/dashboard/BibliothequeNumerique/BibliothequeNumerique_Backend/public/index.php";
// Suit en temps reel le nombre de requetes reseau en cours (loader global UI).
let pendingRequests = 0;
const pendingListeners = new Set();

function notifyPending() {
  pendingListeners.forEach((fn) => {
    try {
      fn(pendingRequests);
    } catch {
      // ignore listener errors
    }
  });
}

function beginRequest() {
  pendingRequests += 1;
  notifyPending();
}

function endRequest() {
  pendingRequests = Math.max(0, pendingRequests - 1);
  notifyPending();
}

export function subscribeApiPending(listener) {
  if (typeof listener !== "function") return () => {};
  pendingListeners.add(listener);
  listener(pendingRequests);
  return () => pendingListeners.delete(listener);
}

function getToken() {
  return localStorage.getItem("bn_api_token") || "";
}

function getRefreshToken() {
  return localStorage.getItem("bn_refresh_token") || "";
}

async function request(path, options = {}) {
  beginRequest();
  try {
  const headers = options.headers || {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  });
  const text = await res.text();
  let data = null;
  try {
    let cleaned = text || "";
    cleaned = cleaned.replace(/^\uFEFF+/, "").trim();

    // Certains retours API contiennent des caracteres parasites avant le JSON (BOM/@).
    const firstObj = cleaned.indexOf("{");
    const firstArr = cleaned.indexOf("[");
    const starts = [firstObj, firstArr].filter((i) => i >= 0);
    if (starts.length) {
      const start = Math.min(...starts);
      cleaned = cleaned.slice(start);
    }

    if (cleaned) {
      try {
        data = JSON.parse(cleaned);
      } catch {
        const lastObj = cleaned.lastIndexOf("}");
        const lastArr = cleaned.lastIndexOf("]");
        const end = Math.max(lastObj, lastArr);
        if (end >= 0) {
          data = JSON.parse(cleaned.slice(0, end + 1));
        } else {
          throw new Error("Invalid JSON");
        }
      }
    } else {
      data = null;
    }
  } catch {
    data = null;
  }
  if (!res.ok) {
    let msg = data?.error || data?.mail_error || data?.message || "Erreur serveur";
    if (data?.errors) {
      const firstKey = Object.keys(data.errors)[0];
      if (firstKey) {
        const val = data.errors[firstKey];
        msg = Array.isArray(val) ? val[0] : String(val);
      }
    }
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  if (data === null) {
    const err = new Error("Réponse serveur invalide");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
  } finally {
    endRequest();
  }
}

async function requestWithRefresh(path, options = {}) {
  try {
    return await request(path, options);
  } catch (err) {
    if (err?.status !== 401 || path.startsWith("/api/auth/")) throw err;
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw err;
    const refreshed = await request("/api/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken })
    });
    if (refreshed?.token) localStorage.setItem("bn_api_token", refreshed.token);
    if (refreshed?.refresh_token) {
      localStorage.setItem("bn_refresh_token", refreshed.refresh_token);
    }
    return request(path, options);
  }
}

export const api = {
  login: (payload) => request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) => request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/api/auth/me"),
  logout: () =>
    request("/api/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: getRefreshToken() })
    }),
  refresh: () =>
    request("/api/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: getRefreshToken() })
    }),
  requestPasswordReset: (payload) =>
    request("/api/auth/password/request", { method: "POST", body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    request("/api/auth/password/reset", { method: "POST", body: JSON.stringify(payload) }),
  updateProfile: (payload) =>
    requestWithRefresh("/api/auth/profile", { method: "PUT", body: JSON.stringify(payload) }),
  changePassword: (payload) =>
    requestWithRefresh("/api/auth/password/change", { method: "POST", body: JSON.stringify(payload) }),

  getCategories: () => requestWithRefresh("/api/categories"),
  createCategorie: (payload) =>
    requestWithRefresh("/api/categories", { method: "POST", body: JSON.stringify(payload) }),
  updateCategorie: (id, payload) =>
    requestWithRefresh(`/api/categories/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteCategorie: (id) =>
    requestWithRefresh(`/api/categories/${id}`, { method: "DELETE" }),

  getInventaires: () => requestWithRefresh("/api/inventaires"),
  createInventaire: (payload) =>
    requestWithRefresh("/api/inventaires", { method: "POST", body: JSON.stringify(payload) }),
  applyInventaire: (payload) =>
    requestWithRefresh("/api/inventaires/apply", { method: "POST", body: JSON.stringify(payload) }),

  getLivres: () => requestWithRefresh("/api/livres"),
  createLivre: (payload) =>
    requestWithRefresh("/api/livres", { method: "POST", body: JSON.stringify(payload) }),
  updateLivre: (id, payload) =>
    requestWithRefresh(`/api/livres/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteLivre: (id) => requestWithRefresh(`/api/livres/${id}`, { method: "DELETE" }),

  getUtilisateurs: () => requestWithRefresh("/api/utilisateurs"),
  createUtilisateur: (payload) =>
    requestWithRefresh("/api/utilisateurs", { method: "POST", body: JSON.stringify(payload) }),
  updateUtilisateur: (id, payload) =>
    requestWithRefresh(`/api/utilisateurs/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteUtilisateur: (id) => requestWithRefresh(`/api/utilisateurs/${id}`, { method: "DELETE" }),

  getEmprunts: () => requestWithRefresh("/api/emprunts"),
  createEmprunt: (payload) =>
    requestWithRefresh("/api/emprunts", { method: "POST", body: JSON.stringify(payload) }),
  updateEmpruntStatut: (id, payload) =>
    requestWithRefresh(`/api/emprunts/${id}/statut`, { method: "PUT", body: JSON.stringify(payload) }),
  validateEmpruntCode: (payload) =>
    requestWithRefresh("/api/emprunts/valider", { method: "POST", body: JSON.stringify(payload) }),

  getReservations: () => requestWithRefresh("/api/reservations"),
  createReservation: (payload) =>
    requestWithRefresh("/api/reservations", { method: "POST", body: JSON.stringify(payload) }),
  updateReservationStatut: (id, payload) =>
    requestWithRefresh(`/api/reservations/${id}/statut`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteReservation: (id) => requestWithRefresh(`/api/reservations/${id}`, { method: "DELETE" }),

  resetAll: () => requestWithRefresh("/api/admin/reset", { method: "POST" }),
  testAdminMail: (payload) =>
    requestWithRefresh("/api/admin/mail/test", { method: "POST", body: JSON.stringify(payload) }),
  runNotificationReminders: () =>
    requestWithRefresh("/api/notifications/reminders", { method: "POST" }),
  dispatchNotifications: () =>
    requestWithRefresh("/api/notifications/dispatch", { method: "POST" }),
  getNotifications: (params = {}) => {
    const query = new URLSearchParams();
    if (params.limit) query.set("limit", String(params.limit));
    if (params.offset) query.set("offset", String(params.offset));
    const q = query.toString();
    return requestWithRefresh(`/api/notifications${q ? `?${q}` : ""}`);
  },
  resendNotification: (id) =>
    requestWithRefresh(`/api/notifications/${id}/resend`, { method: "POST" }),
  getSettings: () => requestWithRefresh("/api/settings"),
  updateSettings: (payload) =>
    requestWithRefresh("/api/settings", { method: "PUT", body: JSON.stringify(payload) }),

  getPublicLivres: () => request("/api/public/livres"),
  getMyEmprunts: () => requestWithRefresh("/api/site/emprunts"),
  createMyEmprunt: (payload) =>
    requestWithRefresh("/api/site/emprunts", { method: "POST", body: JSON.stringify(payload) }),
  getMyReservations: () => requestWithRefresh("/api/site/reservations"),
  createMyReservation: (payload) =>
    requestWithRefresh("/api/site/reservations", { method: "POST", body: JSON.stringify(payload) }),
  updateMyReservationStatus: (id, payload) =>
    requestWithRefresh(`/api/site/reservations/${id}/statut`, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  getMyNotifications: (params = {}) => {
    const query = new URLSearchParams();
    if (params.limit) query.set("limit", String(params.limit));
    if (params.offset) query.set("offset", String(params.offset));
    const q = query.toString();
    return requestWithRefresh(`/api/site/notifications${q ? `?${q}` : ""}`);
  }
};


