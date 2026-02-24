import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { mockAdminData } from "../services/mockData";
import "../styles/sidebar.css";
import { useAuth } from "../context/AuthContext";

export default function BarreLaterale({ reduite, onToggle }) {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const admin = user || mockAdminData.admin;
  const [failedPhotoUrl, setFailedPhotoUrl] = useState("");
  const photoUrl = (admin.photo || "").trim();
  const showPhoto = Boolean(photoUrl) && failedPhotoUrl !== photoUrl;

  function deconnexion() {
    logout();
    navigate("/connexion");
  }

  return (
    <div className={`sidebar ${reduite ? "collapsed" : ""}`}>
      <div className="sidebar-top">
        <button
          className="toggle-btn"
          type="button"
          onClick={onToggle}
          aria-label={reduite ? "Déplier la barre" : "Plier la barre"}
        >
          <i className="bi bi-list"></i>
        </button>

        <div className={`admin-profile ${reduite ? "collapsed" : ""}`}>
          {showPhoto ? (
            <img
              src={photoUrl}
              alt="admin"
              onError={() => setFailedPhotoUrl(photoUrl)}
            />
          ) : (
            <div className="admin-avatar-placeholder" aria-hidden="true">
              <i className="bi bi-person-fill" />
            </div>
          )}
          {!reduite && (
            <div className="admin-meta">
              <h6>{admin.nom || admin.name || "Admin"}</h6>
              <span>{admin.role || mockAdminData.admin.role}</span>
            </div>
          )}
        </div>
      </div>

      <div className="menu">
        {mockAdminData.menu.map((element, index) => (
          <NavLink
            to={element.path}
            key={index}
            className={({ isActive }) =>
              "menu-item " + (isActive ? "active" : "")
            }
            title={reduite ? element.name : ""}
          >
            <i className={`bi ${element.icon}`}></i>
            {!reduite && <span>{element.name}</span>}
          </NavLink>
        ))}
      </div>

      <div className="logout-section">
        <button className="logout-btn" type="button" onClick={deconnexion}>
          <i className="bi bi-box-arrow-right"></i>
          {!reduite && <span>Déconnexion</span>}
        </button>
      </div>
    </div>
  );
}
