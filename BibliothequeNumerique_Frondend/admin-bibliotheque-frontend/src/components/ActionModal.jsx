import "../styles/action-modal.css";

export default function ActionModal({
  open,
  title = "Information",
  message = "",
  tone = "warn",
  onClose
}) {
  if (!open) return null;
  return (
    <div className="am-backdrop" role="dialog" aria-modal="true" aria-live="assertive">
      <div className={`am-card am-${tone}`}>
        <div className="am-title">{title}</div>
        <div className="am-message">{message}</div>
        <div className="am-actions">
          <button type="button" className="am-ok" onClick={onClose}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
