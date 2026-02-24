// src/pages/InventaireNouveau.jsx
import { useEffect, useMemo, useState } from "react";
import "../styles/inventaire.css";
import { useLocation, Link } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { useDataStore } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { DEFAULT_BOOK_COVER_ICON, coverSrc } from "../utils/bookCover";

function dateISO(dateObj = new Date()) {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
  const dd = String(dateObj.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function InventaireNouveau() {
  const draftKey = "bn_inventaire_draft";
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const categorieNomParam = params.get("categorie");

  const { categories: categoriesStore, livres: livresStore, inventaires: inventairesStore } = useDataStore();
  const { user } = useAuth();
  const { data: categoriesData, setData: setCategories } = categoriesStore;
  const { data: livresData } = livresStore;
  const { setData: setInventaires } = inventairesStore;

  const [statut, setStatut] = useState("Brouillon");
  const [categorieId, setCategorieId] = useState(null);
  const [lignes, setLignes] = useState([]);
  const [adminInfo, setAdminInfo] = useState({ id: user?.id || null, nom: user?.nom || "Admin" });
  const [draftLoaded, setDraftLoaded] = useState(false);
  const { push } = useToast();

  useEffect(() => {
    api.me().then((res) => {
      if (res?.user) {
        setAdminInfo({ id: res.user.id, nom: res.user.nom || "Admin" });
      }
    }).catch(() => {
      if (user?.id) {
        setAdminInfo({ id: user.id, nom: user.nom || "Admin" });
      } else {
        setAdminInfo((prev) => ({ ...prev, id: null }));
      }
    });
  }, [user]);

  useEffect(() => {
    const brut = localStorage.getItem(draftKey);
    if (!brut) {
      setDraftLoaded(true);
      return;
    }
    try {
      const sauvegarde = JSON.parse(brut);
      if (sauvegarde.statut) setStatut(sauvegarde.statut);
      if (sauvegarde.categorieId) setCategorieId(sauvegarde.categorieId);
      if (Array.isArray(sauvegarde.lignes)) setLignes(sauvegarde.lignes);
    } catch {
      // ignore
    } finally {
      setDraftLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    localStorage.setItem(draftKey, JSON.stringify({ statut, categorieId, lignes }));
  }, [statut, categorieId, lignes, draftLoaded]);

  const categoriesListe = useMemo(() => {
    if (Array.isArray(categoriesData) && categoriesData.length > 0) return categoriesData;
    const noms = Array.from(new Set((livresData || []).map((l) => l.categorie).filter(Boolean)));
    return noms.map((nom, idx) => ({ id: idx + 1, nom }));
  }, [categoriesData, livresData]);

  useEffect(() => {
    if (!categoriesListe.length) return;
    if (categorieNomParam) {
      const match = categoriesListe.find((c) => (c.nom || "").toLowerCase() === categorieNomParam.toLowerCase());
      if (match) {
        setCategorieId(Number(match.id));
        return;
      }
    }
    if (!categorieId) setCategorieId(Number(categoriesListe[0].id));
  }, [categoriesListe, categorieNomParam, categorieId]);

  useEffect(() => {
    if (!draftLoaded) return;
    if (lignes.length > 0) return;
    const catByName = new Map(categoriesListe.map((c) => [c.nom, Number(c.id)]));
    const lignesBuild = (livresData || []).map((l) => ({
      idLivre: l.id,
      titre: l.titre,
      auteur: l.auteur,
      photo: coverSrc(l.couverture),
      stockSysteme: l.stockTotal ?? l.stock_total ?? 0,
      stockPhysique: l.stockTotal ?? l.stock_total ?? 0,
      note: "",
      categorieId: catByName.get(l.categorie) || 0,
      valide: false
    }));
    setLignes(lignesBuild);
  }, [draftLoaded, lignes.length, livresData, categoriesListe]);

  const categorieSelectionnee = useMemo(() => {
    const cat = categoriesListe.find((c) => Number(c.id) === Number(categorieId));
    if (categorieNomParam) return categorieNomParam;
    return cat ? cat.nom : "—";
  }, [categorieId, categorieNomParam, categoriesListe]);

  const lignesCategorie = useMemo(
    () => lignes.filter((l) => Number(l.categorieId) === Number(categorieId)),
    [lignes, categorieId]
  );
  const statutNormalise = useMemo(
    () =>
      String(statut || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase(),
    [statut]
  );

  const resume = useMemo(() => {
    let livresComptes = lignesCategorie.length;
    let livresModifies = 0;
    let totalPlus = 0;
    let totalMoins = 0;

    for (const l of lignesCategorie) {
      const ecart = Number(l.stockPhysique) - Number(l.stockSysteme);
      if (ecart !== 0) livresModifies += 1;
      if (ecart > 0) totalPlus += ecart;
      if (ecart < 0) totalMoins += Math.abs(ecart);
    }

    return { livresComptes, livresModifies, totalPlus, totalMoins };
  }, [lignesCategorie]);

  const toutesValidees =
    lignesCategorie.length > 0 && lignesCategorie.every((l) => l.valide === true);
  const isValidated = statutNormalise === "valide";
  const isApplied = statutNormalise === "applique";
  const validerDisabled = isApplied || !toutesValidees;
  const appliquerDisabled = isApplied || !isValidated || lignesCategorie.length === 0;

  function modifierStockPhysique(idLivre, nouvelleValeur) {
    setLignes((avant) =>
      avant.map((l) =>
        l.idLivre === idLivre
          ? { ...l, stockPhysique: nouvelleValeur, valide: false }
          : l
      )
    );
  }

  function validerLigne(idLivre) {
    setLignes((avant) =>
      avant.map((l) => (l.idLivre === idLivre ? { ...l, valide: true } : l))
    );
    push("Ligne validée.", "info");
  }

  function modifierLigne(idLivre) {
    setLignes((avant) =>
      avant.map((l) => (l.idLivre === idLivre ? { ...l, valide: false } : l))
    );
  }

  function validerInventaire() {
    if (validerDisabled) return;
    setStatut("Validé");
    push("Inventaire validé.", "success");
  }

  function enregistrerBrouillon() {
    setStatut("Brouillon");
    push("Brouillon enregistré.", "info");
  }

  async function appliquer() {
    if (appliquerDisabled) return;
    if (!categorieId) {
      push("Choisissez une catégorie.", "warn");
      return;
    }
    if (!isValidated) {
      push("Validez d'abord l'inventaire.", "warn");
      return;
    }
    if (!adminInfo.id) {
      push("Admin introuvable. Reconnectez-vous.", "error");
      return;
    }

    const categorieNom = String(categorieSelectionnee || "").trim();
    let categorieFinaleId = null;
    const catByName = (categoriesData || []).find(
      (c) => (c.nom || "").trim().toLowerCase() === categorieNom.toLowerCase()
    );
    if (catByName) {
      categorieFinaleId = Number(catByName.id);
    } else if (categorieNom && categorieNom !== "—") {
      try {
        const res = await api.createCategorie({ nom: categorieNom });
        const nouvelle = { id: Number(res.id), nom: categorieNom };
        setCategories((prev) => [nouvelle, ...(prev || [])]);
        categorieFinaleId = Number(res.id);
      } catch (err) {
        if (err?.status === 409) {
          try {
            const freshCategories = await api.getCategories();
            setCategories(freshCategories || []);
            const existing = (freshCategories || []).find(
              (c) => (c.nom || "").trim().toLowerCase() === categorieNom.toLowerCase()
            );
            if (existing) {
              categorieFinaleId = Number(existing.id);
            }
          } catch {
            // handled below
          }
        } else {
          push(err.message || "Erreur création catégorie.", "error");
          return;
        }
      }
    }
    if (!categorieFinaleId) {
      push("Catégorie introuvable pour l'inventaire.", "error");
      return;
    }

    try {
      const lignesPayload = lignesCategorie.map((l) => ({
        livre_id: l.idLivre,
        stock_systeme: Number(l.stockSysteme) || 0,
        stock_physique: Number(l.stockPhysique) || 0,
        note: l.note || ""
      }));
      if (lignesPayload.length === 0) {
        push("Aucune ligne à appliquer.", "warn");
        return;
      }
      await api.applyInventaire({
        categorie_id: categorieFinaleId,
        statut: "Appliqué",
        admin_id: adminInfo.id,
        date_inventaire: dateISO(),
        lignes: lignesPayload
      });
      const fresh = await api.getInventaires();
      setInventaires(fresh);
      setStatut("Appliqué");
      localStorage.removeItem(draftKey);
      push("Inventaire appliqué.", "success");
    } catch (err) {
      push(err.message || "Erreur d'application.", "error");
    }
  }

  return (
    <div className="inv">
      {/* Entête */}
      <div className="inv-entete">
        <div>
          <h2 className="inv-titre">Nouvel inventaire</h2>
          <div className="inv-sous-titre">
            Comptage physique par catégorie (livres existants uniquement)
          </div>
        </div>

        <div className="inv-actions">
          <button type="button" className="inv-btn inv-btn-secondaire" onClick={enregistrerBrouillon}>
            <i className="bi bi-save2" />
            <span>Enregistrer brouillon</span>
          </button>

          <button
            type="button"
            className={`inv-btn inv-btn-principal ${validerDisabled ? "inv-btn-desactive" : ""}`}
            onClick={validerInventaire}
            disabled={validerDisabled}
            title={validerDisabled ? "Valide chaque ligne d'abord" : "Valider l'inventaire"}
          >
            <i className="bi bi-check2-circle" />
            <span>Valider</span>
          </button>

          <button
            type="button"
            className={`inv-btn inv-btn-danger ${appliquerDisabled ? "inv-btn-desactive" : ""}`}
            onClick={appliquer}
            disabled={appliquerDisabled}
            title={appliquerDisabled ? "Valide d'abord l'inventaire" : "Appliquer les changements"}
          >
            <i className="bi bi-shield-exclamation" />
            <span>Appliquer</span>
          </button>
        </div>
      </div>

      {/* Sélection */}
      <div className="inv-bloc">
        <div className="inv-bloc-entete">
          <div className="inv-bloc-titre">Sélection</div>
          <span className={`inv-statut inv-statut-${statut === "Appliqué" ? "applique" : statut === "Validé" ? "valide" : "brouillon"}`}>
            {statut}
          </span>
        </div>

        <div className="inv-selection">
          <div className="inv-champ">
            <label>Catégorie</label>
            <select
              value={categorieId ?? ""}
              onChange={(e) => setCategorieId(Number(e.target.value))}
              className="inv-input"
              disabled={Boolean(categorieNomParam) || categoriesListe.length === 0}
            >
              {categoriesListe.length === 0 ? (
                <option value="">Aucune catégorie</option>
              ) : (
                categoriesListe.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="inv-champ">
            <label>Date</label>
            <input className="inv-input" value={dateISO()} readOnly />
          </div>

          <div className="inv-champ">
            <label>Admin</label>
            <input className="inv-input" value={adminInfo.nom} readOnly />
          </div>

          <div className="inv-info">
            <i className="bi bi-info-circle" />
            <span>
              Nouveau livre ? Crée-le d'abord dans <strong>Livres</strong> (et la catégorie dans <strong>Catégories</strong> si besoin).
            </span>
            <Link to="/livres" className="inv-lien">
              Aller à Livres <i className="bi bi-arrow-right" />
            </Link>
          </div>
        </div>
      </div>

      {/* Tableau comptage */}
      <div className="inv-bloc">
        <div className="inv-bloc-entete">
          <div className="inv-bloc-titre">Comptage physique — {categorieSelectionnee}</div>
          <div className="inv-muted">{resume.livresComptes} livres</div>
        </div>

        <div className="inv-table-zone">
          <table className="inv-table inv-table-comptage">
            <thead>
              <tr>
                <th>Livre</th>
                <th>Stock système</th>
                <th>Stock physique</th>
                <th>Écart</th>
                <th>Statut</th>
                <th>Validation</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {lignesCategorie.map((l) => {
                const ecart = Number(l.stockPhysique) - Number(l.stockSysteme);
                const statutEcart = ecart === 0 ? "ok" : ecart > 0 ? "plus" : "moins";
                return (
                  <tr key={l.idLivre} className={`inv-ligne-${statutEcart}`}>
                    <td>
                      <div className="inv-livre">
                        <img
                          className="inv-livre-photo"
                          src={coverSrc(l.photo)}
                          alt={l.titre}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_BOOK_COVER_ICON;
                          }}
                        />
                        <div>
                          <div className="inv-livre-titre">{l.titre}</div>
                          <div className="inv-muted">{l.auteur}</div>
                        </div>
                      </div>
                    </td>
                    <td>{l.stockSysteme}</td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        className="inv-input inv-input-mini"
                        value={l.stockPhysique}
                        onChange={(e) => modifierStockPhysique(l.idLivre, Number(e.target.value))}
                        disabled={statut === "Appliqué" || l.valide}
                      />
                    </td>
                    <td>
                      <span className={`inv-ecart ${statutEcart}`}>
                        {ecart > 0 ? `+${ecart}` : `${ecart}`}
                      </span>
                    </td>
                    <td>
                      <span className={`inv-badge inv-badge-${statutEcart === "ok" ? "neutre" : statutEcart === "plus" ? "info" : "warning"}`}>
                        {statutEcart === "ok" ? "OK" : statutEcart === "plus" ? "Augmentation" : "Diminution"}
                      </span>
                    </td>
                    <td>
                      {l.valide ? (
                        <div className="inv-ligne-actions">
                          <span className="inv-ligne-statut ok">Validé</span>
                          <button
                            type="button"
                            className="inv-btn-mini"
                            onClick={() => modifierLigne(l.idLivre)}
                            disabled={statut === "Appliqué"}
                          >
                            Modifier
                          </button>
                        </div>
                      ) : (
                        <div className="inv-ligne-actions">
                          <span className="inv-ligne-statut attente">À valider</span>
                          <button
                            type="button"
                            className="inv-btn-mini inv-btn-mini-principal"
                            onClick={() => validerLigne(l.idLivre)}
                            disabled={statut === "Appliqué"}
                          >
                            Valider
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="inv-muted">{l.note || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Résumé */}
      <div className="inv-resume">
        <div className="inv-resume-carte inv-resume-neutre">
          <div className="inv-resume-titre">Livres comptés</div>
          <div className="inv-resume-valeur">{resume.livresComptes}</div>
        </div>

        <div className="inv-resume-carte inv-resume-info">
          <div className="inv-resume-titre">Total augmentations</div>
          <div className="inv-resume-valeur">+{resume.totalPlus}</div>
        </div>

        <div className="inv-resume-carte inv-resume-warning">
          <div className="inv-resume-titre">Total diminutions</div>
          <div className="inv-resume-valeur">-{resume.totalMoins}</div>
        </div>

        <div className="inv-resume-carte inv-resume-neutre">
          <div className="inv-resume-titre">Livres modifiés</div>
          <div className="inv-resume-valeur">{resume.livresModifies}</div>
        </div>
      </div>
    </div>
  );
}

