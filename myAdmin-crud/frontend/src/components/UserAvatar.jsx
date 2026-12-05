import { initials } from '../utils/format.js';

export default function UserAvatar({ name, avatarUrl, tone = 'brand', className = '' }) {
  if (avatarUrl) {
    return (
      <img
        className={`avatar avatar-image ${className}`}
        src={avatarUrl}
        alt={name || 'User avatar'}
      />
    );
  }

  return (
    <div className={`avatar avatar-${tone} ${className}`}>
      {initials(name)}
    </div>
  );
}
