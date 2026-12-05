import { useEffect, useState } from 'react';
import { Camera, LoaderCircle, UserRound, X } from 'lucide-react';
import { readImageAsDataUrl } from '../utils/avatar.js';
import UserAvatar from './UserAvatar.jsx';

export default function ProfileModal({ admin, busy, onClose, onSubmit }) {
  const [name, setName] = useState(admin?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(admin?.avatarUrl || '');
  const [avatarError, setAvatarError] = useState('');

  useEffect(() => {
    setName(admin?.name || '');
    setAvatarUrl(admin?.avatarUrl || '');
    setAvatarError('');
  }, [admin]);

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
    onSubmit({
      name: name.trim(),
      avatarUrl: avatarUrl || null,
    });
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}
    >
      <section className="user-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <div className="modal-heading">
          <div>
            <div className="modal-icon">
              <UserRound size={18} />
            </div>
            <h2 id="profile-title">Your profile</h2>
            <p>Update your name and profile photo.</p>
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
              name={name || admin?.name}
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

          <label className="field-label" htmlFor="profile-name">Full name</label>
          <input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            required
          />

          <label className="field-label" htmlFor="profile-email">Email address</label>
          <input id="profile-email" value={admin?.email || ''} disabled readOnly />

          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={busy || !name.trim()}>
              {busy && <LoaderCircle className="animate-spin" size={16} />}
              Save profile
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
