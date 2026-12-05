import { Bell, CheckCheck, X } from 'lucide-react';
import { formatDate } from '../utils/format.js';

export default function NotificationPanel({ open, notifications, onClose, onMarkAllRead }) {
  if (!open) return null;

  return (
    <div className="notification-panel" role="dialog" aria-label="Notifications" onClick={(event) => event.stopPropagation()}>
      <div className="notification-panel-header">
        <div>
          <strong>Notifications</strong>
          <span>{notifications.filter((item) => !item.read).length} unread</span>
        </div>
        <div className="notification-panel-actions">
          <button type="button" className="icon-button" aria-label="Mark all as read" onClick={onMarkAllRead}>
            <CheckCheck size={16} />
          </button>
          <button type="button" className="icon-button" aria-label="Close notifications" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="notification-list">
        {notifications.length ? (
          notifications.map((item) => (
            <article key={item.id} className={`notification-item ${item.read ? '' : 'unread'}`}>
              <span className="notification-icon">
                <Bell size={14} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
                <time>{formatDate(item.createdAt)}</time>
              </div>
            </article>
          ))
        ) : (
          <div className="notification-empty">You're all caught up.</div>
        )}
      </div>
    </div>
  );
}
