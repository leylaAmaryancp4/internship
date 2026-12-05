import { LoaderCircle, Trash2, X } from 'lucide-react';

export default function ConfirmDeleteModal({ user, busy, onClose, onConfirm }) {
  if (!user) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}
    >
      <section className="user-modal confirm-modal" role="dialog" aria-modal="true">
        <div className="modal-heading">
          <div>
            <div className="modal-icon danger">
              <Trash2 size={18} />
            </div>
            <h2>Delete user</h2>
            <p>
              Remove <strong>{user.name}</strong> from the workspace? This cannot be undone.
            </p>
          </div>
          <button className="icon-button close-modal" aria-label="Close dialog" onClick={onClose} disabled={busy}>
            <X size={19} />
          </button>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="danger-button" onClick={onConfirm} disabled={busy}>
            {busy && <LoaderCircle className="animate-spin" size={16} />}
            Delete user
          </button>
        </div>
      </section>
    </div>
  );
}
