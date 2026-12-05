import {
  Activity,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Users,
} from 'lucide-react';
import UserAvatar from './UserAvatar.jsx';

export default function Sidebar({
  admin,
  userCount,
  activeSection,
  onNavigate,
  onOpenProfile,
  onLogout,
}) {
  return (
    <aside className="sidebar">
      <button type="button" className="brand" onClick={() => onNavigate('users')} aria-label="Adminly home">
        <span className="brand-mark">
          <Sparkles size={18} />
        </span>
        <span>Adminly</span>
      </button>

      <button type="button" className="workspace-switcher" onClick={() => onNavigate('overview')}>
        <div className="workspace-avatar">W</div>
        <div className="workspace-info">
          <strong>Workspace</strong>
          <span>Admin console</span>
        </div>
        <ChevronDown size={15} className="switch-chevron" />
      </button>

      <span className="nav-section-label">MENU</span>
      <nav className="sidebar-nav">
        <button
          type="button"
          className={`nav-item ${activeSection === 'overview' ? 'selected' : ''}`}
          onClick={() => onNavigate('overview')}
        >
          <LayoutDashboard size={18} />
          <span className="nav-label">Overview</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeSection === 'users' ? 'selected' : ''}`}
          onClick={() => onNavigate('users')}
        >
          <Users size={18} />
          <span className="nav-label">Users</span>
          <span className="nav-count">{userCount}</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeSection === 'activity' ? 'selected' : ''}`}
          onClick={() => onNavigate('activity')}
        >
          <Activity size={18} />
          <span className="nav-label">Activity</span>
        </button>
      </nav>

      <div className="sidebar-bottom">
        <div className="profile-row">
          <button type="button" className="profile-button" onClick={onOpenProfile}>
            <UserAvatar name={admin.name} avatarUrl={admin.avatarUrl} />
            <span className="profile-copy">
              <strong>{admin.name}</strong>
              <span>Edit profile</span>
            </span>
          </button>
          <button
            type="button"
            className="icon-button logout-button"
            aria-label="Log out"
            onClick={onLogout}
            title="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
