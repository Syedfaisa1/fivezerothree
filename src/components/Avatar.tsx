import React from 'react';
import { Member } from '../types';

interface AvatarProps {
  member?: Member;
  name?: string;
  size?: number;
  ring?: boolean;
}

export const Avatar: React.FC<AvatarProps> = ({ member, name, size = 32, ring = false }) => {
  const display = member?.name || name || '?';
  const initial = member?.initial || display.charAt(0).toUpperCase();
  const bg = member?.color || '#0F766E';
  const fg = member?.badgeTextColor || '#FFFFFF';

  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '9999px',
        backgroundColor: bg,
        color: fg,
        fontSize: Math.max(11, Math.round(size * 0.42)),
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: ring ? '0 0 0 2px var(--surface)' : undefined,
      }}
      aria-label={display}
    >
      {initial}
    </span>
  );
};
