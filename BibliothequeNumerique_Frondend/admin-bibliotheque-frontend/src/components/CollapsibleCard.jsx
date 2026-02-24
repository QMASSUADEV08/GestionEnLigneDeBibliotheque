import "../styles/collapsible.css";

export default function CollapsibleCard({
  title,
  subtitle,
  open,
  onToggle,
  actionOpenLabel = "Ouvrir",
  actionCloseLabel = "Fermer",
  className = "",
  buttonClassName = "",
  children
}) {
  return (
    <div className={`collapsible-card ${open ? "open" : ""} ${className}`}>
      <div className="collapsible-header">
        <div className="collapsible-title-zone">
          <div className="collapsible-title">{title}</div>
          {subtitle ? <div className="collapsible-subtitle">{subtitle}</div> : null}
        </div>
        <button
          type="button"
          className={`collapsible-toggle ${buttonClassName}`}
          onClick={onToggle}
        >
          {open ? actionCloseLabel : actionOpenLabel}
        </button>
      </div>
      <div className="collapsible-body">
        {children}
      </div>
    </div>
  );
}
