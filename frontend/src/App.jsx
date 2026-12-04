import { useCallback, useEffect, useMemo, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import * as api from './api/client.js';
import LoginScreen from './components/LoginScreen.jsx';
import Dashboard from './components/Dashboard.jsx';
import UserDashboard from './components/UserDashboard.jsx';

const PAGE_SIZE = 6;

function buildNotifications(users) {
  return users.slice(0, 5).map((user, index) => ({
    id: `${user.id}-${index}`,
    title: index === 0 ? 'User ready for review' : 'Workspace update',
    body: `${user.name} (${user.email}) is ${user.isActive ? 'active' : 'inactive'}.`,
    createdAt: user.updatedAt || user.createdAt,
    read: index > 1,
  }));
}

export default function App() {
  const [token, setToken] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [booting, setBooting] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All users');
  const [sortOrder, setSortOrder] = useState('newest');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [activeSection, setActiveSection] = useState('users');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const notify = useCallback((message, type = 'success') => {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 3600);
  }, []);

  const loadUsers = useCallback(async (accessToken) => {
    setLoadingUsers(true);
    try {
      const result = await api.listUsers(accessToken);
      setUsers(result.data);
      setNotifications(buildNotifications(result.data));
    } catch (error) {
      if (error.message.toLowerCase().includes('token')) {
        setToken('');
        setCurrentUser(null);
      }
      notify(error.message, 'error');
    } finally {
      setLoadingUsers(false);
    }
  }, [notify]);

  const signInWithToken = useCallback(async (accessToken, user) => {
    setToken(accessToken);
    setCurrentUser(user);
    sessionStorage.setItem('accessToken', accessToken);

    if (user.isAdmin) {
      window.history.replaceState(null, '', '/admin/dashboard');
      await loadUsers(accessToken);
      return;
    }

    setUsers([]);
    setNotifications([]);
    window.history.replaceState(null, '', '/dashboard');
  }, [loadUsers]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const savedToken = sessionStorage.getItem('accessToken');
        if (savedToken) {
          try {
            const result = await api.fetchMe(savedToken);
            if (active) {
              await signInWithToken(savedToken, result.data);
              return;
            }
          } catch {
            sessionStorage.removeItem('accessToken');
          }
        }

        const result = await api.refreshSession();
        if (active) await signInWithToken(result.data.accessToken, result.data.user);
      } catch {
        sessionStorage.removeItem('accessToken');
      } finally {
        if (active) setBooting(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [signInWithToken]);

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...users]
      .filter((user) => {
        const matchesQuery = !needle
          || user.name.toLowerCase().includes(needle)
          || user.email.toLowerCase().includes(needle);
        const matchesStatus = statusFilter === 'All users'
          || (statusFilter === 'Active' ? user.isActive : !user.isActive);
        return matchesQuery && matchesStatus;
      })
      .sort((a, b) => (sortOrder === 'newest'
        ? new Date(b.createdAt) - new Date(a.createdAt)
        : new Date(a.createdAt) - new Date(b.createdAt)));
  }, [users, query, statusFilter, sortOrder]);

  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const pageUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => setPage(1), [query, statusFilter]);

  async function handleLogin(event) {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await api.login(form.get('email'), form.get('password'));
      await signInWithToken(result.data.accessToken, result.data.user);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await api.logout(token);
    } catch {
      // Clear local session anyway.
    }
    sessionStorage.removeItem('accessToken');
    setToken('');
    setCurrentUser(null);
    setUsers([]);
    setNotifications([]);
    setProfileOpen(false);
    setNotificationsOpen(false);
    window.history.replaceState(null, '', '/login');
  }

  async function saveUser(event, { avatarUrl } = {}) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      name: formData.get('name').trim(),
      email: formData.get('email').trim(),
      isActive: formData.get('isActive') === 'on',
      avatarUrl: avatarUrl ?? null,
    };
    const password = formData.get('password');
    if (password) payload.password = password;

    if (!modal.user && !password) {
      notify('A password is required for new users.', 'error');
      return;
    }

    setBusy(true);
    try {
      const editing = Boolean(modal.user);
      const result = editing
        ? await api.replaceUser(token, modal.user.id, payload)
        : await api.createUser(token, payload);

      setUsers((current) => {
        const next = editing
          ? current.map((user) => (user.id === result.data.id ? result.data : user))
          : [result.data, ...current];
        setNotifications(buildNotifications(next));
        return next;
      });
      setModal(null);
      notify(editing ? 'User updated successfully.' : 'User created successfully.');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(user) {
    try {
      const result = await api.patchUser(token, user.id, { isActive: !user.isActive });
      setUsers((current) => {
        const next = current.map((entry) => (
          entry.id === user.id ? result.data : entry
        ));
        setNotifications(buildNotifications(next));
        return next;
      });
      notify(`${user.name} is now ${result.data.isActive ? 'active' : 'inactive'}.`);
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.deleteUser(token, deleteTarget.id);
      setUsers((current) => {
        const next = current.filter((entry) => entry.id !== deleteTarget.id);
        setNotifications(buildNotifications(next));
        return next;
      });
      setDeleteTarget(null);
      notify('User deleted successfully.');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile({ name, avatarUrl }) {
    setBusy(true);
    try {
      const result = await api.updateProfile(token, { name, avatarUrl });
      setCurrentUser(result.data);
      setProfileOpen(false);
      notify('Profile updated successfully.');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (booting) {
    return (
      <div className="boot-screen">
        <LoaderCircle className="animate-spin" size={28} />
        <span>Getting your workspace ready</span>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginScreen busy={busy} onSubmit={handleLogin} />
        {notice && (
          <div className={`toast ${notice.type === 'error' ? 'toast-error' : ''}`} role="status">
            {notice.message}
          </div>
        )}
      </>
    );
  }

  if (!currentUser.isAdmin) {
    return (
      <UserDashboard
        user={currentUser}
        profileOpen={profileOpen}
        notice={notice}
        busy={busy}
        onLogout={handleLogout}
        onOpenProfile={() => setProfileOpen(true)}
        onCloseProfile={() => !busy && setProfileOpen(false)}
        onSaveProfile={saveProfile}
        onDismissNotice={() => setNotice(null)}
      />
    );
  }

  return (
    <Dashboard
      admin={currentUser}
      users={users}
      filteredUsers={filteredUsers}
      pageUsers={pageUsers}
      loadingUsers={loadingUsers}
      query={query}
      statusFilter={statusFilter}
      sortOrder={sortOrder}
      page={page}
      pageCount={pageCount}
      pageSize={PAGE_SIZE}
      activeSection={activeSection}
      modal={modal}
      deleteTarget={deleteTarget}
      profileOpen={profileOpen}
      notificationsOpen={notificationsOpen}
      notifications={notifications}
      notice={notice}
      busy={busy}
      onNavigate={setActiveSection}
      onLogout={handleLogout}
      onQueryChange={setQuery}
      onClearQuery={() => setQuery('')}
      onToggleFilter={() => setStatusFilter((current) => (
        current === 'All users' ? 'Active' : current === 'Active' ? 'Inactive' : 'All users'
      ))}
      onToggleSort={() => setSortOrder((current) => (
        current === 'newest' ? 'oldest' : 'newest'
      ))}
      onPageChange={setPage}
      onOpenCreate={() => {
        setActiveSection('users');
        setModal({ user: null });
      }}
      onOpenEdit={(user) => {
        setActiveSection('users');
        setModal({ user });
      }}
      onCloseModal={() => !busy && setModal(null)}
      onSaveUser={saveUser}
      onToggleActive={toggleActive}
      onAskDelete={setDeleteTarget}
      onCloseDelete={() => !busy && setDeleteTarget(null)}
      onConfirmDelete={confirmDelete}
      onOpenProfile={() => setProfileOpen(true)}
      onCloseProfile={() => !busy && setProfileOpen(false)}
      onSaveProfile={saveProfile}
      onToggleNotifications={() => setNotificationsOpen((open) => !open)}
      onCloseNotifications={() => setNotificationsOpen(false)}
      onMarkNotificationsRead={() => setNotifications((current) => (
        current.map((item) => ({ ...item, read: true }))
      ))}
      onDismissNotice={() => setNotice(null)}
    />
  );
}
