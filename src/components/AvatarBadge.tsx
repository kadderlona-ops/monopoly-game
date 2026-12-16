import React from 'react';
import { Crown, Compass, Gem } from 'lucide-react';
import { AVATAR_OPTIONS } from '../shared/boardData';

interface AvatarBadgeProps {
  avatarId: string;
  color: string;
  nickname?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
};

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarId,
  color,
  nickname = 'Player',
  size = 'md',
  className = '',
}) => {
  const option = AVATAR_OPTIONS.find((a) => a.id === avatarId);
  const sizeCls = SIZE_CLASSES[size];

  const renderFallbackIcon = () => {
    const iconCls = size === 'xs' ? 'w-3.5 h-3.5' : size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';
    if (avatarId === 'crown') return <Crown className={iconCls} style={{ color }} />;
    if (avatarId === 'compass') return <Compass className={iconCls} style={{ color }} />;
    return <Gem className={iconCls} style={{ color }} />;
  };

  return (
    <div
      className={`relative rounded-xl overflow-hidden shrink-0 flex items-center justify-center bg-[#101828] border-2 ${sizeCls} ${className}`}
      style={{ borderColor: color }}
    >
      {option?.image ? (
        <img
          src={option.image}
          alt={nickname}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        renderFallbackIcon()
      )}
    </div>
  );
};
