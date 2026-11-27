import { useState } from 'react';
import styles from './Avatar.module.css';

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'K';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function Avatar({ name, fileId, size = 40 }) {
  const [imgError, setImgError] = useState(false);

  if (fileId && !imgError) {
    return (
      <img
        src={`/files/${fileId}`}
        alt={name || 'Profil rasmi'}
        width={size}
        height={size}
        className={styles.avatar}
        style={{ width: size, height: size }}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <span
      className={styles.initials}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-label={name || 'Foydalanuvchi'}
    >
      {getInitials(name)}
    </span>
  );
}
