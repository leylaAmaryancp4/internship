import {
  Activity,
  Bell,
  ChevronRight,
  Clock3,
  Plus,
  Users,
} from 'lucide-react';
import Sidebar from './Sidebar.jsx';
import StatCard from './StatCard.jsx';
import UsersTable from './UsersTable.jsx';
import UserModal from './UserModal.jsx';
import ConfirmDeleteModal from './ConfirmDeleteModal.jsx';
import ProfileModal from './ProfileModal.jsx';
import NotificationPanel from './NotificationPanel.jsx';
import Toast from './Toast.jsx';
import UserAvatar from './UserAvatar.jsx';
import { formatDate } from '../utils/format.js';

export default function Dashboard({
  admin,
  users,
  filteredUsers,
  pageUsers,
  loadingUsers,
  query,
  statusFilter,
  sortOrder,
  page,
  pageCount,
  pageSize,
  activeSection,
  modal,
  deleteTarget,
  profileOpen,
  notificationsOpen,
  notifications,
  notice,
  busy,
  onNavigate,
  onLogout,
  onQueryChange,
  onClearQuery,
  onToggleFilter,
  onToggleSort,
  onPageChange,
  onOpenCreate,
  onOpenEdit,
  onCloseModal,
  onSaveUser,
  onToggleActive,
  onAskDelete,
  onCloseDelete,
  onConfirmDelete,
  onOpenProfile,
  onCloseProfile,
  onSaveProfile,
  onToggleNotifications,
  onCloseNotifications,
  onMarkNotificationsRead,
  onDismissNotice,
}) {
  const activeCount = users.filter((user) => user.isActive).length;
  const inactiveCount = users.length - activeCount;
  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div className="app-shell" onClick={onCloseNotifications}>
      <Sidebar
        admin={admin}
        userCount={users.length}
        activeSection={activeSection}
        onNavigate={onNavigate}
        onOpenProfile={onOpenProfile}
        onLogout={onLogout}
      />

      <main className="main-content" id={activeSection}>
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>
              {activeSection === 'users'
                ? 'Users'
                : activeSection === 'activity'
                  ? 'Activity'
                  : 'Overview'}
            </strong>
          </div>
          <div className="topbar-actions">
            <div className="system-status">
              <span /> All systems operational
            </div>
            <div className="notification-wrap">
              <button
                type="button"
                className="icon-button notification-button"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleNotifications();
                }}
              >
                <Bell size={18} />
                {unreadCount > 0 && <i />}
              </button>
              <NotificationPanel
                open={notificationsOpen}
                notifications={notifications}
                onClose={onCloseNotifications}
                onMarkAllRead={onMarkNotificationsRead}
              />
            </div>
            <button
              type="button"
              className="topbar-profile"
              onClick={onOpenProfile}
              aria-label="Open profile"
            >
              <UserAvatar
                name={admin.name}
                avatarUrl={admin.avatarUrl}
                className="topbar-avatar"
              />
            </button>
          </div>
        </header>

        <div className="page-content">
          {activeSection === 'overview' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="heading-kicker">
                    <span className="heading-dot" /> WORKSPACE
                  </div>
                  <h1>Overview</h1>
                  <p>A quick look at your people and recent account activity.</p>
                </div>
                <button type="button" className="primary-button add-user-button" onClick={onOpenCreate}>
                  <Plus size={17} /> Add user
                </button>
              </div>

              <section className="stats-grid" aria-label="Workspace summary">
                <StatCard
                  label="Total users"
                  value={users.length}
                  icon={<Users size={17} />}
                  detail="Across your workspace"
                  tone="blue"
                />
                <StatCard
                  label="Active users"
                  value={activeCount}
                  icon={<Activity size={17} />}
                  detail={`${users.length ? Math.round((activeCount / users.length) * 100) : 0}% of all users`}
                  tone="green"
                />
                <StatCard
                  label="Inactive users"
                  value={inactiveCount}
                  icon={<Clock3 size={17} />}
                  detail="Not currently active"
                  tone="amber"
                />
              </section>

              <section className="panel-card">
                <div className="panel-card-heading">
                  <h2>Quick actions</h2>
                  <p>Jump straight into the most common admin tasks.</p>
                </div>
                <div className="quick-actions">
                  <button type="button" className="secondary-button" onClick={() => onNavigate('users')}>
                    <Users size={15} /> Manage users
                  </button>
                  <button type="button" className="secondary-button" onClick={onOpenCreate}>
                    <Plus size={15} /> Create user
                  </button>
                  <button type="button" className="secondary-button" onClick={onOpenProfile}>
                    Edit your profile
                  </button>
                </div>
              </section>
            </>
          )}

          {activeSection === 'users' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="heading-kicker">
                    <span className="heading-dot" /> PEOPLE & ACCESS
                  </div>
                  <h1>Your users</h1>
                  <p>Manage your team with create, edit, activate, and delete.</p>
                </div>
                <button type="button" className="primary-button add-user-button" onClick={onOpenCreate}>
                  <Plus size={17} /> Add user
                </button>
              </div>

              <section className="stats-grid" aria-label="User summary">
                <StatCard
                  label="Total users"
                  value={users.length}
                  icon={<Users size={17} />}
                  detail="Across your workspace"
                  tone="blue"
                />
                <StatCard
                  label="Active users"
                  value={activeCount}
                  icon={<Activity size={17} />}
                  detail={`${users.length ? Math.round((activeCount / users.length) * 100) : 0}% of all users`}
                  tone="green"
                />
                <StatCard
                  label="Inactive users"
                  value={inactiveCount}
                  icon={<Clock3 size={17} />}
                  detail="Not currently active"
                  tone="amber"
                />
              </section>

              <UsersTable
                pageUsers={pageUsers}
                filteredCount={filteredUsers.length}
                totalCount={users.length}
                loading={loadingUsers}
                query={query}
                statusFilter={statusFilter}
                sortOrder={sortOrder}
                page={page}
                pageCount={pageCount}
                pageSize={pageSize}
                onQueryChange={onQueryChange}
                onClearQuery={onClearQuery}
                onToggleFilter={onToggleFilter}
                onToggleSort={onToggleSort}
                onPageChange={onPageChange}
                onOpenCreate={onOpenCreate}
                onOpenEdit={onOpenEdit}
                onToggleActive={onToggleActive}
                onAskDelete={onAskDelete}
              />
            </>
          )}

          {activeSection === 'activity' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="heading-kicker">
                    <span className="heading-dot" /> TIMELINE
                  </div>
                  <h1>Activity</h1>
                  <p>Recent user changes across your workspace.</p>
                </div>
              </div>

              <section className="panel-card">
                <div className="activity-list">
                  {users.length ? (
                    [...users]
                      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
                      .slice(0, 12)
                      .map((user) => (
                        <article key={user.id} className="activity-item">
                          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} tone="brand" />
                          <div>
                            <strong>{user.name}</strong>
                            <p>
                              {user.isActive ? 'Active account' : 'Inactive account'} · {user.email}
                            </p>
                            <time>Updated {formatDate(user.updatedAt)}</time>
                          </div>
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => onOpenEdit(user)}
                          >
                            Edit
                          </button>
                        </article>
                      ))
                  ) : (
                    <div className="empty-state compact">
                      <strong>No activity yet</strong>
                      <span>Create a user to see activity here.</span>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          <footer className="page-footer">
            <span>© 2025 Adminly, Inc.</span>
            <span>
              Made for teams that care about people <span className="footer-heart">♥</span>
            </span>
          </footer>
        </div>
      </main>

      {modal && (
        <UserModal
          user={modal.user}
          busy={busy}
          onClose={onCloseModal}
          onSubmit={onSaveUser}
        />
      )}
      {profileOpen && (
        <ProfileModal
          admin={admin}
          busy={busy}
          onClose={onCloseProfile}
          onSubmit={onSaveProfile}
        />
      )}
      <ConfirmDeleteModal
        user={deleteTarget}
        busy={busy}
        onClose={onCloseDelete}
        onConfirm={onConfirmDelete}
      />
      <Toast notice={notice} onDismiss={onDismissNotice} />
    </div>
  );
}
