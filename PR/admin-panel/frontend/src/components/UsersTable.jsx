import {
  ArrowDown,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  Search,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatDate } from '../utils/format.js';
import UserAvatar from './UserAvatar.jsx';

export default function UsersTable({
  pageUsers,
  filteredCount,
  totalCount,
  loading,
  query,
  statusFilter,
  sortOrder,
  page,
  pageCount,
  pageSize,
  onQueryChange,
  onClearQuery,
  onToggleFilter,
  onToggleSort,
  onPageChange,
  onOpenCreate,
  onOpenEdit,
  onToggleActive,
  onAskDelete,
}) {
  return (
    <section className="users-card">
      <div className="table-card-heading">
        <div>
          <div className="card-title-row">
            <h2>All users</h2>
            <span className="count-pill">{totalCount}</span>
          </div>
          <p>Create, edit, activate, and delete workspace users.</p>
        </div>
        <button type="button" className="secondary-button filter-button" onClick={onToggleFilter}>
          <Filter size={15} /> Filter
          <span className="filter-current">
            {statusFilter === 'All users' ? '' : `· ${statusFilter}`}
          </span>
        </button>
      </div>

      <div className="table-toolbar">
        <label className="search-box">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search users..."
            aria-label="Search users"
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={onClearQuery}>
              <X size={14} />
            </button>
          )}
          <kbd>⌘ K</kbd>
        </label>
        <button type="button" className="secondary-button sort-button" onClick={onToggleSort}>
          <SlidersHorizontal size={15} />
          Sort: {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
          <ArrowUpDown size={13} />
        </button>
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>
                <label className="select-all">
                  <input type="checkbox" aria-label="Select all users" disabled />
                  <span />
                </label>
              </th>
              <th>
                <button className="table-sort-label" type="button">
                  USER <ArrowDown size={12} />
                </button>
              </th>
              <th>STATUS</th>
              <th>DATE ADDED</th>
              <th>ROLE</th>
              <th className="actions-heading">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6">
                  <div className="table-message">
                    <LoaderCircle className="animate-spin" size={20} /> Loading users...
                  </div>
                </td>
              </tr>
            ) : pageUsers.length ? (
              pageUsers.map((user, index) => (
                <tr key={user.id}>
                  <td>
                    <label className="row-checkbox">
                      <input type="checkbox" aria-label={`Select ${user.name}`} />
                      <span />
                    </label>
                  </td>
                  <td>
                    <div className="user-cell">
                      <UserAvatar
                        name={user.name}
                        avatarUrl={user.avatarUrl}
                        tone={String(index % 5)}
                      />
                      <div className="user-name-email">
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`status-pill ${user.isActive ? 'status-active' : 'status-inactive'}`}
                    >
                      <span />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="date-cell">{formatDate(user.createdAt)}</td>
                  <td>
                    <span className="role-pill">User</span>
                  </td>
                  <td className="actions-cell">
                    <div className="row-actions">
                      <button
                        type="button"
                        className="action-button"
                        onClick={() => onOpenEdit(user)}
                        title="Edit user"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="action-button"
                        onClick={() => onToggleActive(user)}
                        title={user.isActive ? 'Deactivate user' : 'Activate user'}
                      >
                        <Power size={14} />
                        {user.isActive ? 'Off' : 'On'}
                      </button>
                      <button
                        type="button"
                        className="action-button danger"
                        onClick={() => onAskDelete(user)}
                        title="Delete user"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6">
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Users size={20} />
                    </div>
                    <strong>
                      {query || statusFilter !== 'All users'
                        ? 'No matching users'
                        : 'No users yet'}
                    </strong>
                    <span>
                      {query || statusFilter !== 'All users'
                        ? 'Try adjusting your search or filters.'
                        : 'Add your first user to get started.'}
                    </span>
                    {!query && statusFilter === 'All users' && (
                      <button type="button" className="text-button" onClick={onOpenCreate}>
                        <Plus size={15} /> Add a user
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <span>
          Showing{' '}
          <strong>
            {filteredCount ? (page - 1) * pageSize + 1 : 0}–
            {Math.min(page * pageSize, filteredCount)}
          </strong>{' '}
          of <strong>{filteredCount}</strong> users
        </span>
        <div className="pagination">
          <button
            type="button"
            className="pagination-button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            Page <strong>{page}</strong> of <strong>{pageCount}</strong>
          </span>
          <button
            type="button"
            className="pagination-button"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
