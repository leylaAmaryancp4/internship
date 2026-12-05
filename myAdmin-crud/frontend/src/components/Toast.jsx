import { Check, X } from 'lucide-react';

export default function Toast({ notice, onDismiss }) {
  if (!notice) return null;

  return (
    <div
      className={`toast ${notice.type === 'error' ? 'toast-error' : ''}`}
      role="status"
    >
      {notice.type === 'error' ? <X size={17} /> : <Check size={17} />}
      {notice.message}
      <button aria-label="Dismiss notification" onClick={onDismiss}>
        <X size={15} />
      </button>
    </div>
  );
}
