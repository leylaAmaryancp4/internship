import { useEffect, useState } from 'react';
import { Camera, LoaderCircle, Users, X } from 'lucide-react';
import { readImageAsDataUrl } from '../utils/avatar.js';
import UserAvatar from './UserAvatar.jsx';

export default function UserModal({ user, busy, onClose, onSubmit }) {
  const editing = Boolean(user);
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [avatarError, setAvatarError] = useState('');

  useEffect(() => {
    setAvatarUrl(user?.avatarUrl || '');
    setAvatarError('');
  }, [user]);

  async function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const dataUrl = await readImageAsDataUrl(file);
      setAvatarUrl(dataUrl);
      setAvatarError('');
    } catch (error) {
      setAvatarError(error.message);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(event, { avatarUrl: avatarUrl || null });
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}
    >
      <section
        className="user-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-heading">
          <div>
            <div className="modal-icon">
              <Users size={18} />
            </div>
            <h2 id="modal-title">{editing ? 'Edit user' : 'Add a user'}</h2>
            <p>
              {editing
                ? 'Update this user’s details, photo, and access.'
                : 'Add someone new to your workspace.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-button close-modal"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={busy}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="avatar-uploader">
            <UserAvatar
              name={user?.name || 'New user'}
              avatarUrl={avatarUrl}
              className="avatar-uploader-preview"
            />
            <div className="avatar-uploader-copy">
              <strong>Profile photo</strong>
              <span>JPG or PNG, up to 650KB.</span>
              <div className="avatar-uploader-actions">
                <label className="secondary-button avatar-upload-label">
                  <Camera size={14} />
                  {avatarUrl ? 'Change photo' : 'Add photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    disabled={busy}
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setAvatarUrl('')}
                    disabled={busy}
                  >
                    Remove
                  </button>
                )}
              </div>
              {avatarError && <p className="field-error">{avatarError}</p>}
            </div>
          </div>

          <label className="field-label" htmlFor="user-name">Full name</label>
          <input
            id="user-name"
            name="name"
            defaultValue={user?.name || ''}
            placeholder="e.g. Alex Morgan"
            autoFocus
            required
          />

          <label className="field-label" htmlFor="user-email">Email address</label>
          <input
            id="user-email"
            name="email"
            type="email"
            defaultValue={user?.email || ''}
            placeholder="alex@company.com"
            required
          />

          <label className="field-label" htmlFor="user-password">
            {editing ? 'New password' : 'Password'}
            {editing && <span className="optional-label">OPTIONAL</span>}
          </label>
          <input
            id="user-password"
            name="password"
            type="password"
            minLength="8"
            autoComplete="new-password"
            placeholder={editing ? 'Leave blank to keep current password' : 'At least 8 characters'}
            required={!editing}
          />

          <label className="active-toggle">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={user ? user.isActive : true}
            />
            <span className="toggle-track">
              <i />
            </span>
            <span>
              <strong>Active account</strong>
              <small>Allow this user to access the workspace</small>
            </span>
          </label>

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={busy}>
              {busy && <LoaderCircle className="animate-spin" size={16} />}
              {editing ? 'Save changes' : 'Create user'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
