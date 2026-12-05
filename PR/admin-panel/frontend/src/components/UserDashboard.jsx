import { Camera, LogOut, Sparkles } from 'lucide-react';
import UserAvatar from './UserAvatar.jsx';
import ProfileModal from './ProfileModal.jsx';
import Toast from './Toast.jsx';

export default function UserDashboard({
  user,
  profileOpen,
  notice,
  busy,
  onLogout,
  onOpenProfile,
  onCloseProfile,
  onSaveProfile,
  onDismissNotice,
}) {
  return (
    <div className="user-shell">
      <header className="user-topbar">
        <div className="user-brand">
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <div>
            <strong>Adminly</strong>
            <span>Member workspace</span>
          </div>
        </div>
        <div className="user-topbar-actions">
          <button type="button" className="topbar-profile" onClick={onOpenProfile} aria-label="Open profile">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} className="topbar-avatar" />
          </button>
          <button type="button" className="secondary-button" onClick={onLogout}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </header>

      <main className="user-main">
        <section className="user-hero">
          <div className="user-hero-card">
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              className="user-hero-avatar"
            />
            <div className="user-hero-copy">
              <span className="eyebrow">YOUR PROFILE</span>
              <h1>{user.name}</h1>
              <p>{user.email}</p>
              <div className="user-hero-actions">
                <button type="button" className="primary-button" onClick={onOpenProfile}>
                  <Camera size={15} /> Edit profile
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="user-details-grid">
          <article className="panel-card user-detail-card">
            <div className="panel-card-heading">
              <h2>Profile</h2>
              <p>Your name and photo as they appear in the workspace.</p>
            </div>
            <div className="user-detail-body">
              <div className="user-detail-row">
                <span>Full name</span>
                <strong>{user.name}</strong>
              </div>
              <div className="user-detail-row">
                <span>Email</span>
                <strong>{user.email}</strong>
              </div>
              <div className="user-detail-row">
                <span>Status</span>
                <strong className={user.isActive ? 'status-ok' : ''}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </strong>
              </div>
              <div className="user-detail-row">
                <span>Photo</span>
                <strong>{user.avatarUrl ? 'Uploaded' : 'Not set yet'}</strong>
              </div>
            </div>
          </article>

          <article className="panel-card user-detail-card">
            <div className="panel-card-heading">
              <h2>Welcome</h2>
              <p>Your account was created by an administrator.</p>
            </div>
            <div className="user-welcome-copy">
              <p>
                Sign in anytime with the email and password you were given.
                You can update your display name and profile photo here.
              </p>
              <button type="button" className="secondary-button" onClick={onOpenProfile}>
                Update profile
              </button>
            </div>
          </article>
        </section>
      </main>

      {profileOpen && (
        <ProfileModal
          admin={user}
          busy={busy}
          onClose={onCloseProfile}
          onSubmit={onSaveProfile}
        />
      )}
      <Toast notice={notice} onDismiss={onDismissNotice} />
    </div>
  );
}
